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
 vm.runInContext(code,ctx);vm.runInContext(worker,ctx);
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
 assert(requests.every(x=>x===root+'manifest.json'||x===root+'dataset.json'));
 // Tampering test on an independent cold context.
 bad=true;const c2=vm.createContext({crypto:webcrypto,TextDecoder,URL,Response,AbortSignal,AbortController,setTimeout,clearTimeout,fetch:mock,Date,Map,Set});vm.runInContext(code,c2);assert.equal(await c2.MACA_BDPM.load(mock),null);
 console.log(JSON.stringify({ok:true,snapshot:m.sha256,records:m.count,exactMatch:true,ambiguousAbstention:true,clinicalAbstention:true,expiry:true,integrityReject:true,workerEndToEnd:true,noQuestionNetwork:true}));
})().catch(e=>{console.error(e);process.exitCode=1;});
