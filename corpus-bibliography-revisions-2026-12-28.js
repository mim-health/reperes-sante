/* Corrections bibliographiques validées par le Dr Romain BEDDOK le 28/12/2026. Aucune modification du texte clinique; dossiers V2 ouverts. */
(function(){
"use strict";
const plan=[
  {
    "id": "paracetamol",
    "old": "https://ansm.sante.fr/dossiers-thematiques/paracetamol",
    "new": [
      {
        "label": "Assurance Maladie — Bien utiliser les médicaments antalgiques",
        "url": "https://www.ameli.fr/assure/sante/medicaments/utiliser-recycler-medicaments/utiliser-antalgiques"
      },
      {
        "label": "Assurance Maladie — Paracétamol : sécurisation de la dispensation",
        "url": "https://www.ameli.fr/pharmacien/sante-prevention/paracetamol-securisation-de-la-dispensation"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "contraception-urgence",
    "old": "https://cngof.fr/app/pdf/RPC/RPC%20DU%20CNGOF/Obst%C3%A9trique/Contraception%20et%20Sant%C3%A9%20Reproductive/Contraception%202018_RPC.pdf?x63559=",
    "new": [
      {
        "label": "CNGOF — Recommandations pour la pratique clinique : contraception (2018)",
        "url": "https://cngof.fr/app/uploads/2025/11/Contraception202018_RPC-1.pdf"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "cancer-remission-guerison",
    "old": "https://pediatrie.e-cancer.fr/parent/parcours/quand-parle-t-on-de-guerison/remission-et-guerison",
    "new": [
      {
        "label": "Institut national du cancer — Le suivi et la surveillance médicale",
        "url": "https://en-www.cancer.fr/personnes-malades/l-apres-cancer/suivi-et-surveillance-medicale"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "composition-corporelle-menopause-45-50",
    "old": "https://pubmed.ncbi.nlm.nih.gov/31185044/",
    "new": [
      {
        "label": "Greendale et al. — Changes in body composition and weight during the menopause transition, JCI Insight, 2019",
        "url": "https://insight.jci.org/articles/view/124865"
      }
    ],
    "note": "",
    "priorClassification": "REFERENCE INCOHERENTE - PMID hors sujet"
  },
  {
    "id": "diversification-alimentaire-bebe",
    "old": "https://sante.gouv.fr/IMG/pdf/carnet_de_sante_2024_interieur_specimen.pdf",
    "new": [
      {
        "label": "Ministère de la Santé — Carnet de santé de l’enfant 2025 (Ameli)",
        "url": "https://www.ameli.fr/sites/default/files/Documents/carnet-sante-2025-specimen.pdf"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "ecrans-petit",
    "old": "https://sante.gouv.fr/IMG/pdf/conseils_aux_parents_issus_carnet_de_sante_2025.pdf",
    "new": [
      {
        "label": "Ministère de la Santé — Conseils aux parents issus du carnet de santé 2025",
        "url": "https://www.sante.gouv.fr/sites/sante-gouv/files/files-spip/pdf/conseils_aux_parents_issus_carnet_de_sante_2025.pdf"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "bebe-tete-moins",
    "old": "https://www.ameli.fr/assure/sante/themes/allaitement",
    "new": [
      {
        "label": "Assurance Maladie — Les 4 premiers mois de votre bébé : du lait uniquement",
        "url": "https://www.ameli.fr/assure/sante/themes/alimentation/alimentation-0-3-ans/premiers-mois-lait-uniquement"
      },
      {
        "label": "Assurance Maladie — Déshydratation",
        "url": "https://www.ameli.fr/assure/sante/urgence/pathologies/deshydratation"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "rash-enfant",
    "old": "https://www.ameli.fr/assure/sante/themes/eruption-cutanee",
    "new": [
      {
        "label": "Assurance Maladie — Méningite : symptômes, diagnostic et évolution (signes d’alerte)",
        "url": "https://www.ameli.fr/assure/sante/themes/meningite-aigue/symptomes-diagnostic-evolution"
      },
      {
        "label": "Assurance Maladie — Votre enfant a de la fièvre : que faire et quand consulter ?",
        "url": "https://www.ameli.fr/assure/sante/themes/fievre-enfant/bons-reflexes-cas-faut-consulter"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "cancer-alimentation-pendant-traitements",
    "old": "https://www.cancer.fr/professionnels-de-sante/prevention-et-depistages/prevention/alimentation/alimentation-pendant-et-apres-le-cancer",
    "new": [
      {
        "label": "Institut national du cancer — Alimentation pendant et après le cancer",
        "url": "https://www.cancer.fr/professionnels-de-sante/parcours-de-soins-des-patients/qualite-de-vie-accompagnement-du-patient/alimentation-pendant-et-apres-le-cancer"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "cancer-traitements-sexualite",
    "old": "https://www.cancer.net/navigating-cancer-care/dating-sex-and-reproduction/sexual-health",
    "new": [
      {
        "label": "Institut national du cancer — Vie intime et sexualité",
        "url": "https://en-www.cancer.fr/personnes-malades/vivre-avec-un-cancer/sexualite-et-fertilite/vie-intime-et-sexualite"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "antibiotiques",
    "old": "https://www.santepubliquefrance.fr/les-antibiotiques-des-medicaments-essentiels-a-preserver",
    "new": [
      {
        "label": "Assurance Maladie — Rhinopharyngite de l’adulte : quel traitement ?",
        "url": "https://www.ameli.fr/assure/sante/themes/rhinopharyngite-adulte/traitement-medical"
      },
      {
        "label": "Santé publique France — La France encore trop consommatrice d’antibiotiques",
        "url": "https://www.santepubliquefrance.fr/presse/la-france-encore-trop-consommatrice-dantibiotiques"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "sepsis-reconnaitre-urgence",
    "old": "https://www.sccm.org/clinical-resources/surviving-sepsis-campaign-guidelines-2021",
    "new": [
      {
        "label": "Surviving Sepsis Campaign — Guidelines 2021",
        "url": "https://sccm.org/clinical-resources/guidelines/guidelines/surviving-sepsis-guidelines-2021"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "diversification-alimentaire-bebe",
    "old": "https://www.sfpediatrie.com/sites/www.sfpediatrie.com/files/medias/documents/cnsfp-editorial-diversification-alimentaire-archpediatr-2015-2.pdf",
    "new": [
      {
        "label": "Société française de pédiatrie — Diversification alimentaire (2015)",
        "url": "https://www.sfpediatrie.com/file-archive/medias/documents/cnsfp-editorial-diversification-alimentaire-archpediatr-2015-2.pdf"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "asthme-controle-quotidien",
    "old": "https://ginasthma.org/2025-gina-strategy-report/",
    "new": [
      {
        "label": "GINA — Global Strategy for Asthma Management and Prevention (2025, version archivée)",
        "url": "https://ginasthma.org/wp-content/uploads/2025/05/GINA-2025_tracked-for-archive-WMSA.pdf"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "apres-infarctus-traitements-readaptation-prevention",
    "old": "https://www.ameli.fr/assure/sante/themes/infarctus-myocarde/suivi-medical-vie-quotidienne",
    "new": [
      {
        "label": "Assurance Maladie — Vivre après un infarctus du myocarde",
        "url": "https://www.ameli.fr/assure/sante/themes/infarctus-myocarde/vivre-infarctus"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "maca-tique-conduite",
    "old": "https://www.ameli.fr/assure/sante/themes/maladie-lyme",
    "new": [
      {
        "label": "Assurance Maladie — Morsure de tique et prévention de la maladie de Lyme",
        "url": "https://www.ameli.fr/assure/sante/urgence/morsures-griffures-piqures/morsure-tique-maladie-de-lyme-que-faire"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "tique",
    "old": "https://www.ameli.fr/assure/sante/themes/maladie-lyme",
    "new": [
      {
        "label": "Assurance Maladie — Morsure de tique et prévention de la maladie de Lyme",
        "url": "https://www.ameli.fr/assure/sante/urgence/morsures-griffures-piqures/morsure-tique-maladie-de-lyme-que-faire"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "palpitations-adulte",
    "old": "https://www.ameli.fr/assure/sante/themes/palpitations-cardiaques/definition-causes",
    "new": [
      {
        "label": "Assurance Maladie — Palpitations cardiaques : définition et causes",
        "url": "https://www.ameli.fr/assure/sante/themes/palpitations-cardiaques/definition"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "toux-prolongee-adulte",
    "old": "https://www.ameli.fr/assure/sante/themes/toux/comprendre-toux",
    "new": [
      {
        "label": "Assurance Maladie — Toux : mécanisme de survenue et causes",
        "url": "https://www.ameli.fr/assure/sante/themes/toux/comprendre-mecanisme-toux"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "morsure-chien-chat-que-faire",
    "old": "https://www.ameli.fr/assure/sante/urgence/morsures-griffures-piqures/morsures-griffures-animaux",
    "new": [
      {
        "label": "Assurance Maladie — Morsure de chien ou de chat",
        "url": "https://www.ameli.fr/assure/sante/urgence/morsures-griffures-piqures/morsure-chien-chat"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "piqure-guepe-abeille-que-faire",
    "old": "https://www.ameli.fr/assure/sante/urgence/morsures-griffures-piqures/piqures-insectes-que-faire",
    "new": [
      {
        "label": "Assurance Maladie — Piqûres de guêpes, abeilles, frelons et bourdons",
        "url": "https://www.ameli.fr/assure/sante/urgence/morsures-griffures-piqures/piqures-guepes-abeilles-frelons-bourdons"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "glaucome-depistage-apres-40",
    "old": "https://www.eugs.org/eng/guidelines.asp",
    "new": [
      {
        "label": "European Glaucoma Society — Guidelines",
        "url": "https://www.eugs.org/guidelines"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "chirurgie-myopie-laser-lunettes",
    "old": "https://www.fda.gov/medical-devices/lasik",
    "new": [
      {
        "label": "FDA — LASIK",
        "url": "https://www.fda.gov/medical-devices/surgery-devices/lasik"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "virus-west-nile-symptomes-prevention",
    "old": "https://www.pasteur.fr/fr/centre-medical/fiches-maladies/virus-west-nile",
    "new": [
      {
        "label": "Institut Pasteur — West Nile : symptômes, traitement, prévention",
        "url": "https://www.pasteur.fr/fr/votre-sante/comprendre-les-maladies/les-maladies-de-z/west-nile"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "ado-premiere-fois-douleur-saignement",
    "old": "https://www.rcog.org.uk/media/qlxh3wro/rcog-virginity-testing-hymenoplasty-position-statement-august-2021.pdf",
    "new": [
      {
        "label": "OMS, ONU Femmes, HCDH — Eliminating virginity testing: an interagency statement (2018)",
        "url": "https://www.who.int/publications/i/item/WHO-RHR-18.15"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "hta",
    "old": "https://www.santepubliquefrance.fr/hypertension-arterielle",
    "new": [
      {
        "label": "Santé publique France — Hypertension artérielle",
        "url": "https://www.santepubliquefrance.fr/maladies-cardiovasculaires-et-accident-vasculaire-cerebral/hypertension-arterielle"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "virus-west-nile-symptomes-prevention",
    "old": "https://www.santepubliquefrance.fr/maladies-et-traumatismes/maladies-a-transmission-vectorielle/virus-west-nile",
    "new": [
      {
        "label": "Santé publique France — West Nile virus",
        "url": "https://www.santepubliquefrance.fr/maladies-a-transmission-vectorielle/west-nile-virus"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  },
  {
    "id": "50-ans-coloscopie-depistage-colorectal",
    "old": "https://www.snfge.org/grand-public/maladies-digestives/cancer-colorectal",
    "new": [
      {
        "label": "SNFGE — Cancer du côlon (cancer colorectal)",
        "url": "https://www.snfge.org/grand-public/maladies-digestives/cancer-du-colon-cancer-colorectal"
      }
    ],
    "note": "",
    "priorClassification": "404 - NON TROUVE"
  }
];
function patch(card,r){
 let hits=0;
 if(card.url===r.old){
  card.url=r.new[0].url;
  card.source=r.new[0].label;
  hits++;
 }
 const prev=Array.isArray(card.sources)?card.sources:[];
 const matched=prev.some(s=>s&&s.url===r.old);
 if(matched){
  card.sources=prev.flatMap(s=>s&&s.url===r.old?r.new.map(n=>({...n})): [s]);hits++;
 }else if(hits){
  card.sources=[...prev,...r.new.map(n=>({...n}))];
 }
 if(hits&&card.sources){
  const seen=new Set();card.sources=card.sources.filter(s=>{if(!s?.url||!seen.has(s.url)){if(s?.url)seen.add(s.url);return true;}return false;});
 }
 return hits;
}
for(const key of ["healthQuestions","extraAuditedQuestions"])if(Array.isArray(window[key]))window[key]=window[key].map(c=>{const rules=plan.filter(r=>r.id===c.id);if(!rules.length)return c;const copy={...c};let hits=0;for(const r of rules)hits+=patch(copy,r);return hits?copy:c;});
})();
