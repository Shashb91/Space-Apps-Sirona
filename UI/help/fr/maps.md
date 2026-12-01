# Sirona Maps

Planifiez le trajet d'un rover entre deux points sans pentes plus raides que celles qu'il peut gravir.

## Choisir les deux points

- Saisissez le **départ (A)** et l'**arrivée (B)**, ou cliquez sur la Lune : chaque clic place le suivant. Cliquez de nouveau sur A ou B pour le retirer.
- **Pente maximale que le rover peut gravir** : l'itinéraire ne monte ni ne descend jamais une pente plus raide.
- **Préférer** : le **chemin le plus court**, le **chemin le plus plat**, ou un **équilibre** des deux.
- **Zone de recherche** : jusqu'où l'itinéraire peut s'écarter des deux points, en degrés. Une zone plus grande trouve des détours mais prend plus de temps.

Cliquez ensuite sur **Trouver l'itinéraire**.

## L'itinéraire

- Il est tracé sur la Lune, coloré selon la proximité de chaque tronçon avec la limite de pente du rover, de facile à la limite.
- Les résultats donnent sa longueur et sa pente maximale.
- Si aucun itinéraire n'existe dans la zone de recherche, essayez une zone plus grande ou un rover qui gravit des pentes plus raides.
- **Afficher la carte des pentes** peint les pentes alentour, pour voir pourquoi l'itinéraire s'infléchit.

## Bon à savoir

Les itinéraires sont trouvés par le serveur Python de l'équipe, sur une carte des pentes de toute la Lune (LOLA). Sans le serveur, ce mode le signale.

## Les panneaux

- Glissez le titre d'un panneau pour le placer à gauche, à droite ou en bas ; un bloc doré montre où il ira (Échap annule). En bas, il devient une longue bande, et la Lune recule pour tenir au-dessus.
- Glissez ses bords libres pour le redimensionner, et cliquez sur **–** pour le réduire en une petite barre ; **Rouvrir** le ramène.
