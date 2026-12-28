# tableau-agents

Panneau live à côté de la conversation Claude Code. Il montre les sous-agents en cours (statut, action en cours, modèle, durée), un résumé de l'activité de la session (messages, tours, outils, lectures, modifications, tâches), le coût estimé et les limites de session. Il intègre un routeur de modèles : les demandes simples partent sur Haiku, les demandes lourdes sur Opus, le reste sur Sonnet.

Commandes :
- /tableau ouvre le panneau.
- /routeur auto, /routeur haiku, /routeur sonnet, /routeur opus ou /routeur off change le mode.
- Un message qui commence par !haiku, !sonnet ou !opus force le modèle pour ce message seulement.

## Installation

Dans une session terminal Claude Code :

```bash
/plugin install tableau-agents --marketplace ris-ros95-cpu/revit-mcp-server
```

Répondez y pour ajouter la marketplace, puis choisissez la portée utilisateur. Si le dépôt est privé, la machine doit avoir un accès GitHub configuré (gh auth login puis gh auth setup-git).
