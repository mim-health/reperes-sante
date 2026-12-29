'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync('assistant-v2/cloudflare-worker-public.js','utf8').replace(/^import .*;\n/gm,'').replace('export default {','globalThis.worker = {');
const index=fs.readFileSync('assistant-v2/ministry-index.js','utf8');
const fixture='Cette phrase de test est destinée à vérifier que la réponse documentaire est citée fidèlement et que le connecteur ne transmet aucune donnée utilisateur au site institutionnel.';
const shortList='<p>Tranches d’âge de test :</p><ul><li>18-25 ans</li><li>45-50 ans</li><li>60-65 ans</li><li>70-75 ans</li></ul>';
const filler='Ce document fictif sert uniquement au contrôle technique du connecteur, de son extraction de contenu et des vérifications avant publication.';
function context(fetcher){
 const ctx=vm.createContext({console,Date,Map,Set,URL,Request,Response,Headers,TextDecoder,TextEncoder,AbortController,setTimeout,clearTimeout,fetch:fetcher});
 vm.runInContext(index,ctx);vm.runInContext(code,ctx);return ctx;
}
function html(doc){return new Response('<main><h1>'+doc.title+'</h1><p>Publié le 01/01/2026 Mis à jour le 29/12/2026</p><p>'+fixture+'</p><p>'+filler+'</p>'+shortList+'</main>',{headers:{'content-type':'text/html'}});}
(async()=>{
 let calls=[],ctx;let behavior='ok';
 ctx=context(async(url,opts)=>{
  calls.push(url);assert.equal(opts.redirect,'manual');assert.equal(new URL(url).search,'');assert(!url.includes('Dupont')&&!url.includes('Pierre'));assert(['www.sante.gouv.fr','sante.gouv.fr'].includes(new URL(url).hostname));
  const d=ctx.MACA_MINISTRY_INDEX.find(x=>x.path===new URL(url).pathname);assert(d);
  if(behavior==='redirect')return new Response('',{status:302,headers:{location:'https://evil.test/article'}});
  if(behavior==='challenge')return new Response('<main><h1>Vérification de sécurité</h1><p>Please enable JavaScript.</p></main>',{headers:{'content-type':'text/html'}});
  return html(d);
 });
 const docs=ctx.MACA_MINISTRY_INDEX;
 assert.equal(docs.length,8);assert.equal(new Set(docs.map(x=>x.path)).size,docs.length);
 assert(ctx.ministryUrl('https://www.sante.gouv.fr'+docs[0].path));
 for(const u of ['https://sante.gouv.fr.evil.test'+docs[0].path,'https://www.sante.gouv.fr'+docs[0].path+'?q=patient','https://www.sante.gouv.fr'+docs[0].path+'#x','https://www.sante.gouv.fr:444'+docs[0].path,'https://www.sante.gouv.fr/unknown','http://www.sante.gouv.fr'+docs[0].path])assert.equal(ctx.ministryUrl(u),null,u);
 assert.equal(ctx.ministryTopic('Sujet fictif Zeflorium').length,0);
 assert.equal(ctx.ministryTopic('Pierre Dupont HPV vaccination')[0].id,'hpv');
 let topic=ctx.ministryTopic('Pierre Dupont : Mon Bilan Prévention');
 let cards=await ctx.getMinistryCards(topic,Date.now()+40000);assert.equal(cards.length,1);assert.equal(cards[0].metadata.cached,false);assert.equal(cards[0].metadata.publishedAt,'2026-12-29');assert(cards[0].content.answer.includes(fixture));for(const age of ['18-25 ans','45-50 ans','60-65 ans','70-75 ans'])assert(cards[0].content.answer.includes(age),'Short list lost: '+age);assert.equal(calls.length,1);
 cards=await ctx.getMinistryCards(topic,Date.now()+40000);assert.equal(cards[0].metadata.cached,true);assert.equal(calls.length,1);
 behavior='redirect';assert.equal((await ctx.getMinistryCards(ctx.ministryTopic('endométriose'),Date.now()+40000)).length,0);assert.equal(calls.length,2);
 behavior='challenge';assert.equal((await ctx.getMinistryCards(ctx.ministryTopic('grand froid'),Date.now()+40000)).length,0);assert.equal(calls.length,3);
 behavior='ok';let before=calls.length;assert.equal((await ctx.getMinistryCards(ctx.ministryTopic('hpv'),Date.now()+1000)).length,0);assert.equal(calls.length,before);
 ctx.fixture=fixture;
 vm.runInContext(`
 requestKey=async()=> 'synthetic';enforceRateLimit=async()=>({ok:true});
 getData=async()=>({corpus:{cardCount:1,cards:[]},embeddings:{vectors:globalThis.testMode==='miss'?[]:[{id:'maca-test',vector:[1]}]},cardById:new Map([['maca-test',{id:'maca-test',title:'Test corpus',url:'https://macasante.fr/test',metadata:{sourceType:'fiche'}}]])});
 openai=async()=>({data:[{embedding:[1]}]});
 getArsCards=async()=>[];getInstitutionCards=async()=>[];getHasCards=()=>[];
 synthesize=async(_env,q,cards,repair,institution)=>({institution,cards});
 validate=(raw)=>({ok:true,result:{status:'answer',coverage:raw.institution?'sufficient':globalThis.testMode==='partial'?'partial':'sufficient',answer:raw.institution?fixture:'Réponse MACASANTÉ vérifiée.',cards_used:[raw.cards[0].id],blocks:[],category:null}});
 grounding=async(_env,result)=>({ok:globalThis.testMode!=='reject'||result.cards_used[0].startsWith('ministry-'),verdicts:[]});
 `,ctx);
 async function ask(q,mode){ctx.testMode=mode;const r=await ctx.worker.fetch(new Request('https://worker.example/',{method:'POST',headers:{Origin:'https://macasante.fr','Content-Type':'application/json'},body:JSON.stringify({question:q})}),{OPENAI_API_KEY:'synthetic'});assert.equal(r.status,200);return r.json();}
 const q='Pierre Dupont : à quels âges Mon Bilan Prévention est-il proposé ?';
 for(const mode of ['miss','partial','reject']){const d=await ask(q,mode);assert.equal(d.meta.source,'ministry',mode);assert(d.cards_used[0].retrieved_at);}
 const preferred=await ask(q,'sufficient');assert.equal(preferred.cards_used[0].source_type,'fiche');
 assert.equal((await ask('Selon le ministère de la Santé, '+q,'sufficient')).meta.source,'ministry');
 assert.equal((await ask('Selon sante.gouv.fr, sujet fictif Zeflorium','miss')).status,'abstain');
 console.log('Ministry local: index only, precise URL allowlist, privacy, cache, deadlines, redirect and challenge rejection, automatic fallback and MACA priority: OK');
 if(process.argv.includes('--live')){
  const actual=context(fetch);
  const documents=actual.MACA_MINISTRY_INDEX;let n=0,failed=[],bilan;
  for(let i=0;i<documents.length;i+=2){
    const cards=await actual.getMinistryCards(documents.slice(i,i+2),Date.now()+40000);
    for(const d of documents.slice(i,i+2)){
      const c=cards.find(x=>x.id==='ministry-'+d.id);
      if(!c){failed.push(d.id);console.log('Live source unavailable or invalid: '+d.id);}
      else{n++;if(d.id==='bilan')bilan=c;console.log(JSON.stringify({id:c.id,url:c.url,date:c.metadata.publishedAt,characters:c.content.answer.length}));}
    }
  }
  assert.equal(failed.length,0,'Live source contract failed: '+failed.join(', '));
  assert(bilan,'Bilan source unavailable');
  for(const [a,b] of [[18,25],[45,50],[60,65],[70,75]])assert(new RegExp('\\b'+a+'\\s*[-–—à]\\s*'+b+'\\b').test(bilan.content.answer),'Bilan age pair missing: '+a+'-'+b);
  console.log('Ministry live: '+n+'/'+documents.length+' official dated pages extracted, four short age ranges preserved.');
  if(process.argv.includes('--model')){
   assert(process.env.OPENAI_API_KEY,'Real model API key required');
   actual.MACA_GROUNDING_CONTRACT=require('../assistant-v2/grounding-contract');
   const result=await actual.institutionalFallback({OPENAI_API_KEY:process.env.OPENAI_API_KEY,requestDeadline:Date.now()+40000},'Selon le ministère de la Santé, à quels âges Mon Bilan Prévention est-il proposé ?','ministry');
   assert(result&&result.status==='answer','Real model did not return a fully grounded ministry answer');
   assert(result.cards_used.every(c=>c.source_type==='ministry'&&c.retrieved_at&&c.date));
   for(const [a,b] of [[18,25],[45,50],[60,65],[70,75]])assert(new RegExp('\\b'+a+'\\s*[-–—à]\\s*'+b+'\\b').test(result.answer),'Missing age range: '+a+'-'+b);
   console.log('Real model: Bilan list answer grounded in the live official source, all four age ranges preserved.');
  }
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
