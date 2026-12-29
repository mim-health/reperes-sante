'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({Date,fetch:()=>{throw Error('Network forbidden');}});
vm.runInContext(fs.readFileSync('assistant-v2/beh-library.js','utf8'),ctx);
const beh=ctx.MACA_BEH, now=new Date('2026-12-29T12:00:00Z');
const queries=['Évolution de la consommation d’antibiotiques en France entre 2015 et 2025 ?', 'Évolution de la mortalité en France en 2024 ?', 'Combien de tests Mon test IST entre 2024 et 2025 ?'];
for(const q of queries){const a=beh.answer(q,now);assert(a&&a.status==='answer',q);assert(a.cards_used[0].url.startsWith('https://beh.santepubliquefrance.fr/beh/'));assert(a.cards_used[0].license.includes('CC BY 4.0'));assert(a.cards_used[0].data_period);assert(a.scope_note.includes('non recommandation clinique'));assert.equal(beh.answer(q,new Date('2027-01-30')),null);}
assert(beh.explicit('Selon le BEH'));
assert(beh.answer('Comment a évolué la consommation d’antibiotiques en France ?',now).answer.includes('2015 et 2025'));
assert(beh.answer('Selon le BEH, '+queries[0],now).answer.includes('23,2 %'));
assert(beh.answer(queries[2],now).answer.includes('8 008 925'));
for(const q of ['Quel antibiotique dois-je prendre ?', 'Quelle est la mortalité actuellement ?', 'Évolution de la mortalité en 2022 et 2024 ?', 'Évolution de la consommation d’antibiotiques en 2015 et 2025, puis-je prendre de l’amoxicilline ?', 'BEH syndrome fictif', 'Évolution de la consommation d’antibiotiques en 2020 ?', 'Évolution de la mortalité 2024 et évolution de la consommation d’antibiotiques 2015-2025'])assert.equal(beh.answer(q,now),null,q);
const w=fs.readFileSync('assistant-v2/cloudflare-worker-public.js','utf8');assert(w.includes("import './beh-library.js'"));assert(w.includes("result.coverage==='partial'"));assert(w.includes("const localBeh=behReply"));
console.log('BEH: 3 documents, citations, historical dates, expiry, no network, exclusions: OK');

(async()=>{
 const clock=class extends Date{constructor(...a){super(...(a.length?a:['2026-12-29T12:00:00Z']));}static now(){return new Date('2026-12-29T12:00:00Z').getTime();}};
 const runtime=vm.createContext({Date:clock,Request,Response,Headers,URL,console,fetch:()=>{throw Error('Network forbidden');}});
 vm.runInContext(fs.readFileSync('assistant-v2/beh-library.js','utf8'),runtime);
 vm.runInContext(w.replace(/^import .*;\s*$/gm,'').replace('export default {','globalThis.worker = {'),runtime);
 vm.runInContext(`
 requestKey=async()=> 'synthetic';enforceRateLimit=async()=>({ok:true});
 getData=async()=>({corpus:{cardCount:1,cards:[]},embeddings:{vectors:globalThis.testMode==='empty'?[]:[{id:'maca-test',vector:[1]}]},cardById:new Map([['maca-test',{id:'maca-test',title:'Test corpus',url:'https://macasante.fr/test',metadata:{sourceType:'fiche'}}]])});
 openai=async()=>({data:[{embedding:[1]}]});
 synthesize=async()=>({});
 validate=()=>({ok:true,result:{status:'answer',coverage:globalThis.testMode==='partial'?'partial':'sufficient',answer:'Réponse MACASANTÉ vérifiée.',cards_used:['maca-test'],blocks:[],category:null}});
 grounding=async()=>({ok:globalThis.testMode!=='reject',verdicts:[]});
 institutionalFallback=async()=>null;
 `,runtime);
 async function ask(q,mode){
  runtime.testMode=mode;
  const r=await runtime.worker.fetch(new Request('https://worker.example/',{method:'POST',headers:{Origin:'https://macasante.fr','Content-Type':'application/json'},body:JSON.stringify({question:q})}),{OPENAI_API_KEY:'synthetic'});
  assert.equal(r.status,200);return r.json();
 }
 for(const mode of ['empty','partial','reject']){const d=await ask(queries[0],mode);assert.equal(d.meta.source,'beh',mode);assert(d.answer.includes('23,2 %'));}
 const preferred=await ask(queries[0],'sufficient');assert.equal(preferred.cards_used[0].source_type,'fiche');assert.equal(preferred.answer,'Réponse MACASANTÉ vérifiée.');
 assert.equal((await ask('Selon le BEH, '+queries[0],'sufficient')).meta.source,'beh');
 assert.equal((await ask('Selon le BEH, puis-je prendre un antibiotique ?','empty')).status,'abstain');
 console.log('Worker integration: automatic fallback, partial, rejected, MACA priority, explicit, no network: OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
