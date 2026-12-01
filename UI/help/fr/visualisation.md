# Visualisation

Explorez la Lune et ce que l'on sait de sa surface. Cochez les couches à gauche pour les afficher sur le globe.

## Se déplacer

- **Glisser avec le bouton gauche** fait tourner la Lune, **glisser avec le bouton droit** la déplace, la **molette** zoome. Sur un écran tactile : glisser, pincer et glisser à deux doigts.
- **Cliquez** n'importe où sur la Lune pour lire sa latitude, sa longitude et son altitude dans le panneau en bas à gauche.

## Les couches

- **Missions spatiales** : chaque atterrissage et chaque impact, coloré par pays. La liste à droite les filtre par pays et par atterrissage ou écrasement. Cliquez sur une mission pour la rejoindre et lire sa description.
- **Lieux remarquables** : cratères, mers, pôles et autres lieux à voir, listés à droite de la même façon.
- **Régularité du terrain** : la facilité d'atterrissage de chaque unité géologique (lisse, moyenne ou accidentée), une note de l'équipe.
- **Géologie** : l'âge de la surface, d'après la *carte géologique unifiée de la Lune* de l'USGS.
- **Altitude** : la hauteur au-dessus d'une sphère de 1 737,4 km, en couleurs avec des courbes de niveau.
- **Pente** : l'inclinaison du sol, moyennée sur environ 2 km.
- **Eau (H₂O)** : l'eau contenue dans le sol, en parties par million. Les endroits sans couleur n'ont pas de données.
- **Température** : la température de la surface à la date et à l'heure réglées sous sa barre de couleurs (UTC), d'après le modèle thermique de l'équipe sur une Lune lisse.

## Ajouter une catégorie

**+ Ajouter une catégorie** affiche sur le globe une carte de votre cru. Elle doit couvrir toute la Lune en longitude et latitude : deux fois plus large que haute, le nord en haut, en PNG ou en TIFF.

- Le panneau vérifie le fichier avant l'ajout : son format, sa forme, son géoréférencement et ses valeurs.
- **Longitude de son bord gauche** : 180° O pour une carte disposée comme la carte en couleurs de la Lune, ou 0° pour une carte de 0 à 360°. Quand un GeoTIFF indique où il se trouve, sa propre valeur est choisie, et vous pouvez encore la changer. Le petit aperçu montre où la carte se place.
- Jusqu'à 4 catégories. Chacune a sa case à cocher, et **×** la retire.

## Le panneau en bas à gauche

- **Exagération du relief** : agrandit les collines et les cratères, de 1× (réel) à 5×.
- **Musique** : le bouton rond à droite lance ou arrête la musique.
- **Langue** : le drapeau rond sous le haut-parleur passe toute l'interface en français (drapeau français) ou la remet en anglais (drapeau britannique).
- **Grille de coordonnées** : les lignes de latitude et de longitude.
- **Flèches de direction** : la flèche jaune pointe vers le Soleil, la verte vers la Terre, à l'heure indiquée à côté.
- **Ensoleillement** : éclaire la Lune depuis la direction du vrai Soleil au lieu de la caméra.
- **Haute résolution** : une carte en couleurs 4 fois plus nette sur la zone où vous zoomez. Zoomez pour la voir.

Certaines parties ont besoin du serveur Python de l'équipe (les flèches, l'Ensoleillement et la Température). Sans lui, elles le signalent.

## Les panneaux

- Glissez le titre d'un panneau pour le placer à gauche, à droite ou en bas ; un bloc doré montre où il ira (Échap annule). En bas, il devient une longue bande, et la Lune recule pour tenir au-dessus.
- Glissez ses bords libres pour le redimensionner, et cliquez sur **–** pour le réduire en une petite barre ; **Rouvrir** le ramène.
