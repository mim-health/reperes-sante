/* BDPM local verified snapshot. No question is sent to any external service by this module. */
(function(root){
'use strict';
const ROOT='https://raw.githubusercontent.com/mim-health/reperes-sante/data/bdpm/bdpm/';
const OFFICIAL='https://base-donnees-publique.medicaments.gouv.fr';
const names=['CIS_bdpm.txt','CIS_COMPO_bdpm.txt','CIS_CPD_bdpm.txt'];
const DAY=86400000, TTL=300000, MAX=12000000;
let active=null, lastCheck=0, pending=null, diagnostic='not_loaded';
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
const explicit=q=>/\bBDPM\b|base de donn[ée]es publique des m[ée]dicaments/i.test(q);
function intent(q){
 let n=norm(q).replace(/^(?:selon (?:la )?)?(?:bdpm|base de donnees publique des medicaments)\s*/,'').replace(/\s+(?:s il vous plait|s il te plait|svp|stp|merci)$/,'').trim();
 // Only documentary requests; complete match of the remaining product is mandatory.
 const patterns=[
  ['composition',/^(?:(?:quelle est la|quel est le|quelles sont les|quels sont les|donnez moi la|donne moi la) )?(?:composition|substances? actives?|principes? actifs?)(?: de la| du| de l| d| de)? (.+)$/],
  ['composition',/^(?:que contient|qu est ce que contient|qu y a t il dans|de quoi est composee?|de quoi se compose) (?:le |la |l )?(.+)$/],
  ['composition',/^(.+) (?:contient quoi|contient quelle substance active|contient quel principe actif|est compose de quoi)$/],
  ['prescription',/^(?:(?:quelles sont les|quelle est la) )?(?:conditions? de prescription(?: et de delivrance)?|conditions? de delivrance)(?: de la| du| de l| d| de)? (.+)$/],
  ['prescription',/^(?:faut il une ordonnance pour|une ordonnance est elle necessaire pour) (?:le |la |l )?(.+)$/],
  ['prescription',/^(.+) (?:est il|est elle)(?: delivre| delivree| disponible)? (?:sur ordonnance|sans ordonnance)$/],
  ['identity',/^(?:(?:quelle est la|quel est le|quelles sont les|quels sont les) )?(?:fiche bdpm|fiche|identification|denomination|forme pharmaceutique|voies? d administration|statut amm|statut de l amm)(?: de la| du| de l| d| de)? (.+)$/]
 ];
 for(const [field,re] of patterns){const m=n.match(re);if(m&&m[1].length<=150)return {field,query:m[1].replace(/^(?:le|la|l) /,'')};}
 return null;
}
function fresh(d,now){
 const t=Date.parse(d?.checkedAt);
 return Number.isFinite(t)&&t<=now+60000&&now-t<=2*DAY;
}
function validSource(s,name,now){
 const d=Date.parse(s?.date+'T00:00:00Z');
 return s?.url===OFFICIAL+'/download/file/'+name&&/^[a-f0-9]{64}$/.test(s.sha256)&&Number.isInteger(s.rows)&&s.rows>=1000&&Number.isFinite(d)&&d<=now&&now-d<=63*DAY;
}
async function hash(raw){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),b=>b.toString(16).padStart(2,'0')).join('');}
function validSnapshot(d,m,now){
 if(d?.schema!==1||m?.schema!==1||!fresh(d,now)||d.checkedAt!==m.checkedAt||!d.records||!names.every(n=>validSource(d.sources?.[n],n,now)))return false;
 const entries=Object.entries(d.records);if(entries.length!==m.count||entries.length<10000||entries.length>50000||d.sources[names[0]].rows!==entries.length)return false;
 let c=0,p=0;
 for(const [id,r] of entries){
  if(!/^\d{8}$/.test(id)||!Array.isArray(r.identity)||r.identity.length!==12||r.identity[0]!==id||typeof r.identity[1]!=='string'||!r.identity[1]||!Array.isArray(r.composition)||!Array.isArray(r.prescription))return false;
  if(r.identity.some(v=>typeof v!=='string'))return false;
  if(r.composition.some(a=>!Array.isArray(a)||a.length!==8||a[0]!==id||a.some(v=>typeof v!=='string')))return false;
  if(r.prescription.some(a=>!Array.isArray(a)||a.length!==2||a[0]!==id||a.some(v=>typeof v!=='string')))return false;
  c+=r.composition.length;p+=r.prescription.length;
 }
 return c===d.sources[names[1]].rows&&p===d.sources[names[2]].rows;
}
async function load(fetcher=fetch,now=Date.now()){
 if(active&&fresh(active.data,now)&&now-lastCheck<TTL)return active;
 if(pending)return pending;
 pending=(async()=>{
  let timer;
  try{
   diagnostic='manifest_fetch';
   const controller=new AbortController();timer=setTimeout(()=>controller.abort(),15000);
   const opts={redirect:'manual',headers:{'Cache-Control':'no-cache'},signal:controller.signal};
   const mr=await fetcher(ROOT+'manifest.json',opts);
   if(!mr.ok){diagnostic='manifest_http_'+mr.status;throw Error('manifest');}diagnostic='manifest_validation';
   const m=await mr.json();
   if(!fresh(m,now)||m.schema!==1||!/^[a-f0-9]{64}$/.test(m.sha256)||!Number.isInteger(m.bytes)||m.bytes<1000||m.bytes>MAX)throw Error('invalid manifest');
   if(active?.sha===m.sha256&&fresh(active.data,now)){lastCheck=now;diagnostic='ready';return active;}diagnostic='dataset_fetch';
   const res=await fetcher(ROOT+'dataset.json',opts);
   if(!res.ok){diagnostic='dataset_http_'+res.status;throw Error('dataset');}diagnostic='dataset_integrity';
   const raw=await res.arrayBuffer();
   if(raw.byteLength!==m.bytes||await hash(raw)!==m.sha256)throw Error('integrity');
   diagnostic='dataset_schema';const d=JSON.parse(new TextDecoder().decode(raw));
   if(!validSnapshot(d,m,now))throw Error('schema');
   const index=new Map();
   for(const [id,r] of Object.entries(d.records)){
    const k=norm(r.identity[1]);const list=index.get(k)||[];list.push(id);index.set(k,list);
   }
   active={sha:m.sha256,data:d,index};lastCheck=now;diagnostic='ready';return active;
  }catch{active=null;lastCheck=0;return null;}
  finally{if(timer)clearTimeout(timer);pending=null;}
 })();
 return pending;
}
function render(snapshot,request,now=Date.now()){
 if(!snapshot||!fresh(snapshot.data,now)||!request)return null;
 const query=request.query.replace(/^code cis /,'').replace(/^cis /,'');
 const ids=/^\d{8}$/.test(query)?[query]:(snapshot.index.get(query)||[]);
 if(ids.length!==1)return null;
 const id=ids[0], row=snapshot.data.records[id];if(!row)return null;
 const identity=row.identity;
 let lines, file;
 if(request.field==='identity'){
  file=names[0];
  lines=[['Dénomination',identity[1]],['Forme pharmaceutique',identity[2]],['Voie(s) d’administration',identity[3]],['Statut administratif de l’AMM',identity[4]]].filter(x=>x[1]).map(x=>x.join(' : '));
 }else if(request.field==='composition'){
  file=names[1];if(row.composition.some(a=>!a[3]||!['SA','ST'].includes(a[6])))return null;const sa=row.composition.filter(a=>a[6]==='SA');
  if(!sa.length||sa.some(a=>!a[3]||!a[4]||!a[5])||sa.length>10)return null;
  lines=sa.map(a=>[a[3],a[4],a[5]].join(' — '));
 }else if(request.field==='prescription'){
  file=names[2];if(!row.prescription.length||row.prescription.length>15||row.prescription.some(a=>!a[1]))return null;
  lines=row.prescription.map(a=>a[1]);
 }else return null;
 const s=snapshot.data.sources[file];
 if(!validSource(s,file,now)||!lines.length)return null;
 const answer=identity[1]+' (code CIS '+id+').\n'+(request.field==='composition'?'Composition en substance(s) active(s), dosage de la présentation (pas une posologie) :\n':request.field==='prescription'?'Conditions de prescription et de délivrance enregistrées :\n':'Identification documentaire :\n')+lines.join('\n');
 return {status:'answer',answer,category:null,cards_used:[{id:'bdpm-'+id+'-'+request.field,title:'BDPM — '+identity[1]+' — '+file,url:s.url,date:s.date,source_type:'bdpm',cached:true,retrieved_at:snapshot.data.checkedAt.slice(0,10),library_version:snapshot.sha}],scope_note:'Données brutes de la Base de données publique des médicaments, actualisées et contrôlées. Ni indication, ni posologie, ni conseil personnalisé. La composition n’inclut pas les excipients. Cette réutilisation ne constitue pas une information officielle de MACASANTÉ ni une caution de l’ANSM, HAS ou UNCAM.'};
}
function corpusCovers(request,result){
 if(!request||result?.status!=='answer'||result.coverage!=='sufficient')return false;
 const product=request.query.replace(/^code cis /,'').replace(/^cis /,'');
 return !!product&&result.blocks?.some(b=>b.evidence?.some(e=>(' '+norm(e.quote)+' ').includes(' '+product+' ')));
}
function clarification(snapshot,request,now=Date.now()){
 if(!snapshot||!fresh(snapshot.data,now)||!request)return null;
 const query=request.query.replace(/^code cis /,'').replace(/^cis /,'');
 if(query.length<3||/^\d+$/.test(query))return null;
 const exact=snapshot.index.get(query)||[];
 if(exact.length===1)return null;
 const matches=exact.length>1?exact:[...snapshot.index.entries()].filter(([name])=>name.startsWith(query+' ')).flatMap(([,ids])=>ids);
 if(!matches.length)return null;
 const examples=matches.slice(0,4).map(id=>snapshot.data.records[id].identity[1]+' (CIS '+id+')');
 return {status:'abstain',answer:'',category:null,cards_used:[],scope_note:'Pour identifier le médicament sans ambiguïté, préciser sa dénomination complète, son dosage et sa forme ou son code CIS. '+(matches.length>4?'Exemples de spécialités recensées : ':'Spécialité(s) recensée(s) : ')+examples.join(' ; ')+'. Aucune composition ni condition de prescription n’est déduite d’un nom incomplet.'};
}
async function answer(q){const req=intent(q);if(!req){diagnostic='unsupported_request';return null;}const snap=await load();if(!snap)return null;const result=render(snap,req);if(result)return result;diagnostic='no_exact_raw_match';return clarification(snap,req);}
root.MACA_BDPM=Object.freeze({explicit,intent,load,render,clarification,corpusCovers,answer,validSnapshot,hash,status:()=>diagnostic});
})(globalThis);
