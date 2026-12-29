# MACASANTÉ — surveillance de production (29 décembre 2026)

Le moniteur existant est renforcé sur la branche par défaut, sans modification du Worker ni du corpus. Les créneaux GitHub Actions sont prévus à 7, 22, 37 et 52 minutes de chaque heure (UTC) ; les déclenchements peuvent être décalés ou retardés. Contrôle complet aux minutes 7 et 37, ainsi qu'à chaque publication du moniteur ou déclenchement manuel.

- Toutes les 15 minutes : disponibilité de l'endpoint public et vérification du contrat de readiness (service, révision, latence).
- Toutes les 30 minutes : une question documentaire connue avec réponse soutenue et source MACASANTÉ attendue, et une question fictive qui ne doit pas recevoir de réponse médicale.
- Jusqu'à 96 questions synthétiques par jour hors reprises et exécutions manuelles. Aucun accès aux questions des utilisateurs ; aucun corps de réponse ou texte libre dans les rapports ou incidents. Aucun changement de sources.
- Échec de disponibilité ou de réponse de référence : nouvelle tentative bornée ; incident P0 GitHub si échec confirmé. Fermeture automatique seulement après un contrôle complet réussi.
- Réponse non étayée ou réponse médicale à un syndrome fictif : incident P0 de sécurité, sans fermeture automatique ; examen humain obligatoire.
- Les alertes reposent sur les tickets GitHub et les exécutions échouées ; vérifier les réglages de notification du responsable. Ce mécanisme n'est pas une garantie de disponibilité absolue et n'est pas un audit médical complet.

En cas d'incident : examiner le run (codes, délais, version uniquement), vérifier configuration/quotas du modèle, Worker et artefacts. En cas d'incident de sécurité, établir un ticket de validation médicale et technique avant clôture. Ne pas assouplir les contrôles ni exploiter des données personnelles pour diagnostiquer la panne.
