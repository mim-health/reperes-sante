/* BEH: local factual syntheses, not clinical recommendations or a full mirror. */
(function(root){'use strict';
const version='2026-12-29-v1', verifiedAt='2026-12-29', reviewDue='2027-01-29';
const license='CC BY 4.0 — https://creativecommons.org/licenses/by/4.0/';
const docs=[
 {id:'beh-antibiotiques-ville-2025',date:'2026-11-17',period:'2015–2025',years:[2015,2025,2026],population:'France, secteur de ville',citation:'Ben Hmidene G, Piednoir E, Marquet A, Opatowski M, Maugat S, Lefrançois R. Évolution de la consommation d’antibiotiques dans le secteur de ville en France de 2015 à 2025. Bull Epidémiol Hebd. 2026;(25-26):540-8.',url:'https://beh.santepubliquefrance.fr/beh/2026/25-26/2026_25-26_1.html',answer:'Entre 2015 et 2025, en France dans le secteur de ville, les doses définies journalières d’antibiotiques ont diminué de 17 % et les prescriptions de 23,2 %. En 2025, la consommation représentait 19,98 doses définies journalières pour 1 000 habitants et par jour, et 740,93 prescriptions pour 1 000 habitants sur un an. Ces données décrivent la consommation, pas les indications individuelles de traitement.'},
 {id:'beh-mortalite-2024',date:'2026-06-23',period:'2024 (comparaison 2023)',years:[2023,2024,2026],population:'Résidents décédés en France',citation:'Fouillet A, Aubineau Y, Méthy N, Costemalle V, Chaput H. Grandes causes de mortalité et principales causes associées en France en 2024. Bull Epidémiol Hebd. 2026;(15):326-52.',url:'https://beh.santepubliquefrance.fr/beh/2026/15/2026_15_1.html',answer:'En France, le taux de mortalité standardisé, toutes causes confondues, a légèrement diminué en 2024 par rapport à 2023. La baisse de la mortalité liée à la Covid-19 a contribué à cette évolution, tandis que la mortalité due aux maladies respiratoires a augmenté. L’étude repose sur les certificats de décès et ne permet pas de prédire un risque individuel.'},
 {id:'beh-mon-test-ist-2025',date:'2026-12-01',period:'septembre 2024–décembre 2025',years:[2024,2025,2026],population:'France, tests remboursés',citation:'Laporal S, Kounta CH, Brouard C, Chazelle É, Bruyand M, Cazein F, et al. Déploiement du dispositif de dépistage des IST sans ordonnance, « Mon test IST », France, septembre 2024-décembre 2025. Bull Epidémiol Hebd. 2026;(27-28):578-87.',url:'https://beh.santepubliquefrance.fr/beh/2026/27-28/2026_27-28_1.html',answer:'De septembre 2024 à décembre 2025, en France, 8 008 925 tests sans ordonnance ont été réalisés dans le cadre du dispositif Mon test IST, soit 25 % des tests remboursés pour les cinq infections étudiées : VIH, hépatite B, syphilis, chlamydia et gonorrhée. Ce sont des tests, pas des personnes distinctes. Ces données ne permettent pas de déterminer si le dispositif a augmenté la couverture globale du dépistage ou déplacé des tests entre modalités.'}
];
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/’/g,"'");
const explicit=q=>/\bbeh\b|bulletin epidemiologique hebdomadaire/.test(norm(q));
function find(q,now=new Date()){
 const t=norm(q).replace(/\bmon test ist\b/g,'dispositif test ist');
 if(!Number.isFinite(now.getTime())||now.toISOString().slice(0,10)<verifiedAt||now.toISOString().slice(0,10)>=reviewDue)return null;
 if(/\b(actuel\w*|aujourd'hui|en ce moment|cette semaine|temps reel|derniers chiffres|derniere semaine|puis-je|dois-je|mon enfant|ma fille|mon fils|mes symptomes|me traiter|posologie|prescrire|traitement|vacciner|pourquoi|pronostic|diagnostic|risque individuel|recommande\w*)\b/.test(t))return null;
 const years=[...(t.match(/\b(?:19|20)\d{2}\b/g)||[])].map(Number);
 // A clearly statistical question; explicit periods must match. Undated questions return a dated historical synthesis, never current surveillance.
 const matches=[
 /\bantibiotique\w*\b/.test(t)&&/\b(consommation|prescriptions|utilisation)\b/.test(t)&&/\b(evolution|evolue|baisse|variation|tendance|chiffres|statistiques|bilan)\b/.test(t)&&(!years.length||years.includes(2015)&&years.includes(2025)),
 /\b(mortalite|deces)\b/.test(t)&&/\b(evolution|evolue|tendance|bilan|comparaison|varie|baisse|diminue)\b/.test(t)&&(!years.length||years.includes(2024)),
 /\b(dispositif test ist|depistage des ist sans ordonnance)\b/.test(t)&&/\b(tests|chiffres|bilan|nombre|combien|volume)\b/.test(t)&&(!years.length||years.includes(2024)&&years.includes(2025))];
 if(matches.filter(Boolean).length!==1)return null;
 const d=docs[matches.indexOf(true)];
 if(years.some(y=>!d.years.includes(y)))return null;
 return d;
}
function answer(q,now=new Date()){
 const d=find(q,now);if(!d)return null;
 return {status:'answer',answer:d.answer,category:null,cards_used:[{id:d.id,title:d.citation,url:d.url,date:d.date,source_type:'beh',cached:true,retrieved_at:verifiedAt,review_due:reviewDue,library_version:version,data_period:d.period,population:d.population,license}],scope_note:'Synthèse adaptée d’une étude du BEH (Santé publique France), période : '+d.period+'. Données de population, non recommandation clinique. '+license};
}
root.MACA_BEH=Object.freeze({version,explicit,answer});
})(globalThis);
