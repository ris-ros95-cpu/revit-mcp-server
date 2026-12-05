# Alignement

Le plan est en mètres. Repère le pose par une rotation autour de la verticale et un déplacement. Il ne change pas l'échelle : un écart entre la distance des deux coins sur le plan et la distance des deux coins sur le chantier est affiché, il n'est pas « corrigé » en étirant le modèle.

## Repère

Y est la hauteur. X et Z sont le sol. L'origine du modèle démo est le coin intérieur sud-ouest, au sol fini (le point nommé **Point zéro**).

## Deux points

Soient A et B deux points du modèle (repère local) et A′ et B′ les mêmes coins dans la pièce (repère du chantier).

1. Angle du vecteur horizontal B − A, puis de B′ − A′. Le lacet (yaw) est la différence.
2. La translation place A sur A′ après cette rotation.
3. La hauteur est celle de A′. B peut être plus haut : on ne bascule pas le plan (pas de tangage). Les deux coins doivent donc être à peu près à la même hauteur, typiquement deux angles au sol.

Le calcul est dans `src/align.js` (`alignYaw`, `composeAlignment`). Les corrections manuelles tournent et glissent autour du premier coin, toujours à l'échelle 1.

En dessous de 20 cm entre les deux coins, le calage est refusé : l'angle serait instable.

**Inverser le sens** ajoute 180° autour du premier coin. Le premier coin ne bouge pas, le plan passe de l'autre côté.

**Recaler** garde les deux coins du plan et redemande seulement les deux coins réels. C'est la correction de dérive : tu ne rechoisis pas le modèle, tu reposes les coins au sol.

## Caméra

Sans ARKit, la tablette ne mesure pas le déplacement des pieds. La caméra reste à la position du calage (hauteur des yeux réglable, 1,60 m par défaut) et seule la rotation suit le gyroscope. Les touches sur l'écran lancent un rayon jusqu'au sol y = 0.

Le mode WebXR (`AR suivi du déplacement`) utilise la détection de plan du téléphone. Le viseur jaune est le point touché au sol. Il faut avoir choisi les deux coins du plan avant d'entrer dans ce mode.

Le QR `repere:zero:v1` déplace l'origine du modèle (ou le coin bas de la boîte englobante si le fichier n'a pas d'origine déclarée) sur le point de sol vu au centre du QR. Le lacet n'est pas modifié.

## Fichiers IFC

web-ifc fournit une géométrie déjà en Y vers le haut. Les familles sont classées par le type IFC, puis par le nom (une prise nommée ainsi reste une prise même si le type est un proxy). Les jeux de propriétés sont lus quand ils sont portés par `IfcRelDefinesByProperties` : circuit, hauteur, local, et le reste de la fiche.

Un solide d'espace (`IfcSpace`) est rangé dans **Limites de pièce** et peut être masqué : il remplit la pièce et cache le reste s'il reste opaque.
