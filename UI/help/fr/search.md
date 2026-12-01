# Parametric Search

Trouvez tous les endroits de la Lune qui remplissent vos critères.

## Critères

Ajoutez-en autant qu'il vous faut avec **+ Ajouter un critère**, puis choisissez comment ils se combinent :

- **Tous doivent être vrais** : un lieu correspond seulement s'il remplit tous les critères.
- **Un seul suffit** : les lieux remplissant le plus de critères passent en premier.

Ce que vous pouvez tester :

- **Le Soleil** : la part de son disque visible, sa hauteur, la puissance qui arrive au sol, la température de la surface et la nuit la plus longue.
- **La Terre** : sa hauteur, la possibilité d'une liaison radio (Terre à plus de 5° de hauteur) et la plus longue coupure de liaison.
- **Le sol** : l'eau dans le sol, la pente, l'altitude, la géologie (l'âge de la surface) et le terrain (la facilité d'atterrissage).

## Quand

- **À un moment de la période**, **Vrai pendant toute la période** ou **En moyenne sur la période**, à partir de la date de début, sur la période et avec le pas de temps que vous réglez.
- **À la date de début, à 00:00 UTC** : un seul instant. La nuit la plus longue et la plus longue coupure de liaison regardent toujours toute la période.

Le **Détail de la carte** règle l'espacement des lieux testés : 2°, 1° ou 0,5°. Plus fin est plus lent.

## Résultats

- Avec **Tous doivent être vrais**, les lieux correspondants sont peints en bleu. Un bleu plus foncé signifie que c'est vrai plus souvent.
- Avec **Un seul suffit**, les meilleures zones sont peintes en rouge, vert, rose et cyan, avec une flèche sur le point le plus sûr de chacune (le plus éloigné de son bord). Leurs panneaux à droite listent ce qui compte pour un atterrissage, avec ✓ et ✗ pour chaque critère.
- Cliquez sur **deux panneaux** pour les comparer ligne par ligne : ▲ plus haut, ▼ plus bas, = pareil. Cliquez de nouveau sur un panneau pour le retirer. Vous pouvez renommer une zone en cliquant sur son nom.
- Cliquez sur un point de la Lune pour voir quels critères y sont vrais, et ouvrez-le dans **Custom Point**.

## Exporter les zones (CSV)

**Exporter les zones (CSV)** enregistre les zones trouvées dans un tableur, une ligne par zone. Les lignes sont classées par nombre de critères remplis, puis par taille.

Une petite fenêtre demande d'abord **combien de zones** enregistrer : saisissez un nombre, ou choisissez un raccourci (celles affichées, les 10 premières, celles remplissant tous les critères, ou toutes). Le fichier contient les premières de la liste. **Annuler** l'arrête, même pendant la mesure des valeurs du Soleil et de la Terre.

Ses colonnes (le fichier reste en anglais) :

1. Rang, nom, nombre de critères remplis et nombre de critères.
2. L'emplacement du point le plus sûr de la zone : latitude (°N) et longitude (°E).
3. La surface de la zone, en km².
4. Pour chaque critère : si la zone le remplit, et sa valeur au point le plus sûr. Pour le Soleil et la Terre, la valeur est celle que la recherche a comparée : la plus haute, la plus basse ou la moyenne sur la période.

## Bon à savoir

- Les critères du Soleil et de la Terre ont besoin du serveur Python de l'équipe. Les critères du sol sont lus sur les cartes du site et fonctionnent sans lui.
- Les collines et les parois des cratères sont prises en compte quand le serveur a la carte du relief. Les résultats disent si c'était le cas.

## Les panneaux

- Glissez le titre d'un panneau pour le placer à gauche, à droite ou en bas ; un bloc doré montre où il ira (Échap annule). En bas, il devient une longue bande, et la Lune recule pour tenir au-dessus.
- Glissez ses bords libres pour le redimensionner, et cliquez sur **–** pour le réduire en une petite barre ; **Rouvrir** le ramène.
