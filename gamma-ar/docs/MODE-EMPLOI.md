# Mode d'emploi — sur le chantier

Repère sert à voir où seront les prises, les interrupteurs, les luminaires, les chemins de câbles et le tableau, par-dessus la pièce réelle.

## Avant de partir

1. Ouvre Repère une fois, avec du réseau (Wi-Fi du bureau).
2. Touche **Ouvrir un plan** et choisis le fichier GLB ou IFC du lot électrique.
3. Attends la fin du chargement. Le plan est alors enregistré dans la tablette.
4. Sur iPad : bouton Partager, puis **Sur l'écran d'accueil**. L'icône Repère s'ouvre ensuite comme une application.
5. Coupe le réseau pour vérifier : le plan doit toujours être là.

## Voir seulement l'électricité

Touche **Électricité seule**. Les murs deviennent un voile, les appareils restent pleins.

Le curseur **Voile des murs** règle la transparence du gros œuvre. 0 %, les murs disparaissent. Tu peux aussi décocher une famille (prises, luminaires, etc.).

Touche un nom dans la liste, ou touche l'objet dans la vue. La fiche donne le nom, le type, le circuit et la hauteur.

## Poser le plan au bon endroit

Le détail est dans [ALIGNEMENT.md](ALIGNEMENT.md). En bref :

1. **Caler en 2 points**.
2. Sur le plan, touche le premier coin (souvent l'angle de la pièce). Tu peux aussi toucher **Origine du plan**.
3. Touche un second coin, loin du premier. **Coin opposé** prend l'angle le plus éloigné de la maquette.
4. Sur le sol réel — ou sur le sol de la vue 3D si tu prépares au bureau — touche les deux mêmes coins, dans le même ordre.
5. Lis l'écart. S'il dépasse une dizaine de centimètres, les deux coins ne sont pas les bons : recommence.
6. **Inverser le sens** si le plan est retourné de l'autre côté du mur.
7. Les boutons X, Z, Haut et les flèches de rotation corrigent sans changer l'échelle. Coche **Pas fin** pour 1 cm et 1°.

## Caméra

**Caméra du chantier** demande l'accès à la caméra et à l'orientation. Sur iPad, le plan suit la rotation de la tablette : tu restes à l'endroit où tu as calé. Si tu marches, le plan ne te suit pas. Pour un suivi en marchant, utilise **AR suivi du déplacement** (surtout Android) ou **AR iPhone** (le plan se pose au sol dans l'application Photos / Quick Look, sans la liste des circuits).

## QR du point zéro

**Feuille QR du point zéro** imprime une feuille. Pose-la à plat sur le coin d'origine du plan, la flèche le long du mur (+X). Avec la caméra du chantier, viser cette feuille ramène l'origine du plan sur la feuille. Ça ne tourne pas le plan : le sens reste celui du dernier calage.

## Notes

Avec un élément sélectionné, **Noter cet élément**. Écris, ou prends une photo. Les notes restent sur la tablette.

**Exporter PDF** donne la liste. **Exporter BCF** donne un fichier `.bcfzip` avec le texte et la photo, lisible par les outils BIM qui ouvrent le BCF 2.1.

## Si ça ne s'affiche pas

- Fichier `.gltf` accompagné d'un `.bin` : exporte un seul `.glb` depuis ton logiciel.
- IFC très gros : convertis-le au bureau avec `node scripts/ifc-to-glb.mjs`, et n'emporte que l'électricité.
- La page reste blanche : reviens en Wi-Fi une fois, rouvre Repère, puis retourne sur le chantier.
