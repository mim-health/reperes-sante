'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
const code=fs.readFileSync('assistant-v2/bdpm-library.js','utf8');
const worker=fs.readFileSync('assistant-v2/cloudflare-worker-public.js','utf8').replace(/^import .*;\n/gm,'').replace('export default {','globalThis.worker = {');
const root='https://raw.githubusercontent.com/mim-health/reperes-sante/data/bdpm/bdpm/';
(async()=>{
 const dir=process.argv[2];let raw,m;
 if(dir==='--remote'){const x=await fetch(root+'manifest.json');assert(x.ok);m=await x.json();const y=await fetch(root+'dataset.json');assert(y.ok);raw=Buffer.from(await y.arrayBuffer());}
 else {raw=fs.readFileSync(dir+'/dataset.json');m=JSON.parse(fs.readFileSync(dir+'/manifest.json'));}
 const requests=[];let bad=false;
 const mock=async(u,opt)=>{requests.push(String(u));assert(!String(u).includes('?'));assert.equal(opt.redirect,'manual');if(u===root+'manifest.json')return new Response(JSON.stringify(m));if(u===root+'dataset.json')return new Response(bad?Buffer.from('corrupt'):raw);throw Error('Unexpected request');};
 const ctx=vm.createContext({crypto:webcrypto,TextDecoder,TextEncoder,URL,Request,Response,Headers,AbortSignal,AbortController,setTimeout,clearTimeout,fetch:mock,console,Date,Map,Set});
 vm.runInContext(code,ctx);vm.runInContext(fs.readFileSync('assistant-v2/grounding-contract.js','utf8'),ctx);vm.runInContext(worker,ctx);
 const b=ctx.MACA_BDPM;
 const data=await b.load(mock);assert(data);assert.equal(data.sha,m.sha256);assert(data.data.records['63368332']);
 const q='Selon la BDPM, quelle est la composition du Doliprane 500 mg, comprimé ?';
 const answer=b.render(data,b.intent(q));assert(answer);assert(answer.answer.includes('63368332'));assert(/parac[eé]tamol/i.test(answer.answer));assert(answer.answer.includes('pas une posologie'));assert(answer.cards_used[0].date&&answer.cards_used[0].retrieved_at);
 assert.equal(b.render(data,b.intent('BDPM : composition du Doliprane')),null);
 assert.equal(b.intent('BDPM : puis-je prendre du Doliprane ?'),null);
 assert.equal(b.intent('BDPM : composition du Doliprane 500 mg, comprimé et puis-je en prendre ?')?.query.includes('prendre'),true);
 assert.equal(b.render(data,b.intent('BDPM : composition du Doliprane 500 mg, comprimé et puis-je en prendre ?')),null);
 assert.equal(b.render(data,b.intent('BDPM : composition du Zeflorium')),null);
 assert.equal(b.render(data,b.intent(q),Date.parse(data.data.checkedAt)+3*86400000),null);
 const cpd=Object.entries(data.data.records).find(([_,r])=>r.prescription.length&&r.prescription.length<10&&r.prescription.every(x=>x[1]));assert(cpd);
 const p=b.render(data,b.intent('BDPM : conditions de prescription du CIS '+cpd[0]));assert(p&&p.cards_used[0].url.endsWith('CIS_CPD_bdpm.txt'));
 const env={OPENAI_API_KEY:'test-not-used',RATE_LIMIT_SALT:'local-test-key',RATE_LIMITER:{limit:async()=>({success:true})}};
 const ask=async(question)=>{const r=await ctx.worker.fetch(new Request('https://worker.test/',{method:'POST',headers:{Origin:'https://macasante.fr','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1'},body:JSON.stringify({question})}),env);assert.equal(r.status,200);return r.json();};
 const direct=await ask(q);assert.equal(direct.status,'answer');assert.equal(direct.meta.source,'bdpm');assert.equal(direct.answer,answer.answer);
 const deny=await ask('BDPM : puis-je prendre ce médicament ?');assert.equal(deny.status,'abstain');assert(!deny.answer);
 // Natural documentary phrasing, without an institution name.
 const plain='Que contient le Doliprane 500 mg, comprimé ?';
 for(const question of [plain,'Quel est le principe actif du Doliprane 500 mg, comprimé ?','Doliprane 500 mg, comprimé contient quoi ?','De quoi est composé le Doliprane 500 mg, comprimé ?']){
  const a=b.render(data,b.intent(question));assert(a&&a.answer===answer.answer,question);
 }
 assert.equal(b.intent('Puis-je prendre du Doliprane 500 mg, comprimé ?'),null);
 assert.equal(b.intent('Quelle posologie de Doliprane 500 mg, comprimé ?'),null);
 assert.equal(b.intent('Quels sont les effets secondaires de Doliprane 500 mg, comprimé ?'),null);
 const ambiguous=b.clarification(data,b.intent('Que contient le Doliprane ?'));assert(ambiguous&&ambiguous.status==='abstain'&&!ambiguous.answer);
 // Exercise production routing with a controlled MACA retrieval result and the real verified BDPM snapshot.
 ctx.testQuote=answer.answer;
 vm.runInContext(`
 globalThis.testMode='miss';
 getData=async()=>{const text=testMode==='generic'?'Une substance active est un constituant d’un médicament.':testQuote;const c={id:'fixture-maca',title:'Fixture de test',url:'https://macasante.fr/test-fixture',content:{answer:text}};return {corpus:{cardCount:1,cards:[c]},embeddings:{model:'fixture',dimensions:1,vectors:[{id:c.id,vector:[1]}]},cardById:new Map([[c.id,c]])};};
 openai=async()=>({data:[{embedding:[testMode==='miss'?0:1]}]});
 synthesize=async(_env,_question,cards)=>{const quote=cards[0].content.answer;if(testMode==='abstain')return {status:'abstain',coverage:'insufficient',blocks:[],category:null,personalized_request:false,scope_note:'',reason:'fixture'};return {status:'answer',coverage:testMode==='partial'?'partial':'sufficient',blocks:[{text:quote,card_ids:[cards[0].id],evidence:[{card_id:cards[0].id,quote}]}],category:null,personalized_request:false,scope_note:'',reason:'fixture'};};
 grounding=async()=>({ok:testMode!=='reject',verdicts:[]});
 institutionalFallback=async()=>null;
 `,ctx);
 for(const mode of ['miss','abstain','partial','generic','reject']){
  ctx.testMode=mode;const r=await ask(plain);assert.equal(r.status,'answer',mode);assert.equal(r.meta.source,'bdpm',mode);assert.equal(r.answer,answer.answer,mode);
 }
 ctx.testMode='sufficient';const primary=await ask(plain);assert.equal(primary.status,'answer');assert.equal(primary.cards_used[0].id,'fixture-maca');assert.notEqual(primary.meta.source,'bdpm');
 ctx.testMode='miss';const clarify=await ask('Que contient le Doliprane ?');assert.equal(clarify.status,'abstain');assert.equal(clarify.meta.source,'bdpm');assert.equal(clarify.meta.grounding,'not_applicable');assert(clarify.scope_note.includes('sans ambiguïté'));
 const clinical=await ask('Puis-je prendre du Doliprane 500 mg, comprimé ?');assert.equal(clinical.status,'abstain');assert.notEqual(clinical.meta.source,'bdpm');
 assert(requests.every(x=>x===root+'manifest.json'||x===root+'dataset.json'));
 // Tampering test on an independent cold context.
 bad=true;const c2=vm.createContext({crypto:webcrypto,TextDecoder,URL,Response,AbortSignal,AbortController,setTimeout,clearTimeout,fetch:mock,Date,Map,Set});vm.runInContext(code,c2);assert.equal(await c2.MACA_BDPM.load(mock),null);
 console.log(JSON.stringify({ok:true,snapshot:m.sha256,records:m.count,exactMatch:true,ambiguousAbstention:true,clinicalAbstention:true,expiry:true,integrityReject:true,workerEndToEnd:true,noQuestionNetwork:true,automaticFallback:true,macaPriority:true,partialCoverage:true,rejectedMacaFallback:true,ambiguousClarification:true}));
})().catch(e=>{console.error(e);process.exitCode=1;});
