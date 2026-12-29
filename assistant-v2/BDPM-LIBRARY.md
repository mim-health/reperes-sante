# BDPM — bibliothèque pharmacologique documentaire

Source : https://base-donnees-publique.medicaments.gouv.fr/telechargement ; données ouvertes, sans caution officielle de MACASANTÉ. Le module utilise exclusivement les champs bruts CIS, CIS_COMPO, CIS_CPD. RCP, notices, indications cliniques, interactions, contre-indications, disponibilité et posologie ne sont pas inclus dans cette version.

L'import quotidien à 04:17 UTC s'effectue depuis le workflow de la branche par défaut, qui lit le code de production. Il valide les dates officielles, tailles, formats, liens CIS et couverture. Il calcule les empreintes des trois sources et du snapshot, puis publie les deux documents atomiquement sur la branche dédiée data/bdpm. Aucun secret médical ni question n'entre dans ce processus.

Le Worker charge uniquement deux URLs fixes de la branche documentaire, sans paramètre utilisateur, et vérifie l'empreinte, la cohérence, les dates et le schéma. Recontrôle au plus toutes les 5 minutes à l'usage; exclusion si dernière vérification de plus de 48h, date officielle de plus de 63 jours, téléchargement échoué ou données invalides. Pas de repli sur une version non vérifiée. Le code CIS ou la désignation complète normalisée doit être unique. Aucune correspondance approximative. Une absence de condition de prescription ne signifie pas absence d'obligation de prescription.

Les réponses BDPM sont déterministes, reproduisant les champs bruts de la seule spécialité identifiée; aucun modèle n'est utilisé sur les questions explicitement BDPM. Le corpus MACASANTÉ reste prioritaire hors demande explicite. Les réponses affichent la date source, la date de contrôle, le CIS, le lien officiel et la version. Les dosages de composition ne sont pas des doses à administrer. Abstention pour questions cliniques, identité ambiguë, champ absent ou bibliothèque indisponible.

Exemple : « Selon la BDPM, quelle est la composition du Doliprane 500 mg, comprimé ? ».
Tests de conformité : scripts/test-assistant-v2-bdpm.js ; tests de production : scripts/test-assistant-v2-correctives-live.js.

La branche data/bdpm ne déploie pas le site ni le Worker. En cas d'échec, consulter BDPM verified library refresh dans Actions; ne pas contourner les contrôles ni prolonger artificiellement la validité.

Les lignes de composition dont la nature ou la substance n'est pas renseignée restent dans le snapshot pour réconciliation des comptes; toute réponse de composition pour leur spécialité est bloquée.

## Routage automatique
Les formulations documentaires courantes (composition, principe actif, forme, voie, statut AMM, ordonnance) sont reconnues sans mentionner la BDPM. Une réponse MACASANTÉ suffisamment documentée et propre à la spécialité reste prioritaire. En cas de couverture insuffisante, partielle, générique ou de rejet de fidélité, le module brut peut répondre si l'identification est certaine. Les questions cliniques, les posologies et interactions non couvertes restent exclues. Une spécialité ambiguë donne une demande de précision, sans déduction de composition. Tests de routage : `scripts/test-assistant-v2-bdpm.js` et test public sans mention de la BDPM.
