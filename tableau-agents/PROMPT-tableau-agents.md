Je te joins tableau-agents.zip : c'est un mod Claude Code complet (plugin de hooks) nommé "tableau-agents". Il affiche un panneau live à côté de la conversation (sous-agents, routeur de modèles Haiku/Opus, activité de la session, coût et limites).

Ce que je veux :
1. Dézippe l'archive à la racine du dépôt GitHub attaché à cette session (le dépôt doit être vide, sinon dans un sous-dossier tableau-agents/ et dis-le-moi).
2. Vérifie le mod avec `claude plugin validate .` puis `claude plugin test .`. Corrige uniquement ce qui bloque, sans changer le comportement.
3. Dans .claude-plugin/marketplace.json, mets mon compte GitHub comme owner. Dans le README, remplace VOTRE_COMPTE/tableau-agents par le vrai nom du dépôt.
4. Fais un commit et pousse-le sur la branche main du dépôt.
5. Donne-moi la commande exacte pour l'installer dans toutes mes sessions :
   /plugin install tableau-agents --marketplace <compte>/<dépôt>
6. Si tu peux activer les mods dans cette session, active-le aussi ici pour que je le teste tout de suite.

Ne crée pas de dépôt toi-même. Si aucun dépôt n'est attaché ou si le push est refusé, arrête-toi et dis-moi exactement quoi faire.
