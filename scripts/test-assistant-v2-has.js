'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const {webcrypto}=require('crypto');
const {evidenceValid,verdictsValid}=require('../assistant-v2/grounding-contract');
const workerCode=fs.readFileSync('assistant-v2/cloudflare-worker-public.js','utf8').replace(/^import .*;\n/gm,'').replace('export default {','globalThis.worker = {');
const ctx={console,AbortController,setTimeout,clearTimeout,Response,Request,URL,TextEncoder,TextDecoder,crypto:webcrypto,MACA_GROUNDING_CONTRACT:{evidenceValid,verdictsValid}};
const hasUrl='https://www.has-sante.fr/jcms/c_2961499/fr/lombalgie-commune';
const quote='L’activité physique est le traitement principal permettant une évolution favorable de la lombalgie.';
const html=(subtitle='RECOMMANDATION DE BONNE PRATIQUE - Mis en ligne le 04 avr. 2019')=>'<div class="content--header"><div class="title"><h1>Lombalgie commune</h1></div><div class="sub-title">'+subtitle+'</div></div><div class="content--main"><p>'+quote+'</p><p>Le document institutionnel de référence décrit la prise en charge globale générale en tenant compte des particularités des situations cliniques et ne constitue pas un conseil individualisé.</p></div><div class="bloc-voir-aussi"><p>Texte externe non autorisé à extraire.</p></div>';
let requests=[],bad=false,mode='ok';
ctx.fetch=async (url,o={})=>{
 requests.push(url);
 assert(!url.includes('Pierre')&&!url.includes('Dupont'));
 if(url.includes('latest.json'))return Response.json({version:'a'.repeat(64)});
 if(url.endsWith('corpus.json'))return Response.json({fingerprint:'a'.repeat(64),cardCount:1,cards:[{id:'maca',title:'Maca',content:{answer:'Information MACA.'}}]});
 if(url.endsWith('embeddings.index.json'))return Response.json({corpusFingerprint:'a'.repeat(64),cardCount:1,model:'test',dimensions:2,vectors:[{id:'maca',vector:[0,1]}]});
 if(url.endsWith('/embeddings'))return Response.json({data:[{embedding:[1,0]}]});
 if(url===hasUrl){
  if(mode==='redirect')return new Response('',{status:302,headers:{location:'https://evil.test/recommendation'}});
  if(mode==='blocked')return new Response('',{status:403});
  return new Response(html(mode==='press'?'COMMUNIQUÉ DE PRESSE - Mis en ligne le 04 avr. 2019':undefined),{headers:{'content-type':'text/html'}});
 }
 if(url.endsWith('/responses')){
  const b=JSON.parse(o.body),isVerify=b.text.format.name==='maca_grounding';
  if(!isVerify){assert(b.input[0].content.includes('HAS exclusivement'));assert(b.input[1].content.includes('has-1'));assert(!b.input[1].content.includes('Texte externe non autorisé'));}
  const v=isVerify?{verdicts:[{block_index:0,supported:!bad,unsupported_claims:bad?['unsupported']:[]}]}:{status:'answer',coverage:'sufficient',category:null,personalized_request:false,scope_note:'',reason:'',blocks:[{text:quote,card_ids:['has-1'],evidence:[{card_id:'has-1',quote}]}]};
  return Response.json({output_text:JSON.stringify(v)});
 }
 throw Error('Unexpected request '+url);
};
vm.createContext(ctx);vm.runInContext(workerCode,ctx);
(async()=>{
 for(const badUrl of ['https://has-sante.fr.evil.test/jcms/c_2961499/fr/lombalgie-commune','https://has-sante.fr@evil.test/jcms/c_2961499/fr/lombalgie-commune','http://has-sante.fr/jcms/c_2961499/fr/lombalgie-commune','https://www.has-sante.fr:444/jcms/c_2961499/fr/lombalgie-commune','https://www.has-sante.fr/jcms/c_9999999/fr/not-approved','https://www.has-sante.fr/jcms/c_2961499/fr/lombalgie-commune?private=1'])assert.equal(ctx.hasUrl(badUrl),null);
 assert.equal(ctx.hasTopic('Pierre Dupont demande : selon la HAS, lombalgie ?'),hasUrl);
 assert.equal(ctx.hasTopic('syndrome fictif Zeflorium'),null);
 const env={OPENAI_API_KEY:'test',RATE_LIMIT_SALT:'test',RATE_LIMITER:{limit:async()=>({success:true})}};
 const ask=async question=>(await ctx.worker.fetch(new Request('https://worker.test/',{method:'POST',headers:{Origin:'https://macasante.fr','Content-Type':'application/json'},body:JSON.stringify({question})}),env)).json();
 const question='Pierre Dupont : selon la HAS, quelle place de l’activité physique dans la lombalgie commune ?';
 const answer=await ask(question);assert.equal(answer.status,'answer',JSON.stringify(answer));assert.equal(answer.meta.grounding,'supported');assert.equal(answer.cards_used[0].source_type,'has');assert.equal(answer.cards_used[0].url,hasUrl);assert(answer.cards_used[0].date.includes('2019'));
 bad=true;assert.equal((await ask(question)).status,'abstain');bad=false;
 for(mode of ['redirect','blocked','press'])assert.equal((await ask(question)).status,'abstain',mode);
 assert(!requests.some(url=>url.includes('evil.test')));
 requests=[];assert.equal((await ask('HAS : syndrome fictif Zeflorium ?')).status,'abstain');assert(!requests.some(url=>url.includes('has-sante.fr')));
 console.log(JSON.stringify({ok:true,strictDomains:true,privacy:true,groundingRejection:true,unsupportedAbstention:true,blockedAbstention:true,publicationType:true}));
 if(process.argv.includes('--live')){
  const attempts=[];ctx.fetch=async (url,options)=>{try{const r=await fetch(url,options);attempts.push({url,status:r.status,mime:r.headers.get('content-type')});return r;}catch(e){attempts.push({url,error:e.name});throw e;}};
  const cards=await ctx.getHasCards(hasUrl,Date.now()+25000);
  console.log(JSON.stringify({hasDirectAccess:attempts,extractedCards:cards.length}));
  assert(cards.length===1,'HAS recommendation unavailable or unrecognized; no deployment permitted');
  assert(cards[0].metadata.publishedAt&&/lombalgie/i.test(cards[0].title));
  console.log(JSON.stringify({live:'has',source:cards[0].url,date:cards[0].metadata.publishedAt}));
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
