# STORMDROP — Battle Royale (v5)

Le jeu est une appli web installable (PWA) : ouvre l'adresse en ligne, puis clique sur INSTALLER dans le lobby
(ou sur l'icône d'installation de la barre d'adresse de Chrome / Edge). Après la première ouverture il fonctionne hors ligne.

En local : `python -m http.server 8000` dans ce dossier, puis http://localhost:8000.
Three.js 0.160 est embarqué dans `vendor/`, aucun CDN n'est requis.

Contours cartoon : Paramètres > Général > Contours cartoon (activés par défaut) et Épaisseur des contours.

## Commandes par défaut (modifiables dans Paramètres > Touches)

Les touches sont définies par position physique : le jeu affiche automatiquement le nom correspondant à ton clavier.

| Action | AZERTY | QWERTY |
| --- | --- | --- |
| Déplacement | Z Q S D | W A S D |
| Sauter / Sprint / Accroupi | Espace / Maj / F | Espace / Maj / F |
| Glissade | F pendant un sprint (Espace pour un saut glissé) | F pendant un sprint |
| Roulade | Alt gauche (ou F une seconde fois pendant la glissade) | Alt gauche |
| Escalader un rebord | Espace maintenu en avançant | Espace maintenu en avançant |
| Grenade, onde de choc, fumigène | Clic maintenu pour viser, relâcher pour lancer | idem |
| Mode construction | A | Q |
| Mur / Sol / Rampe / Toit | W X C V | Z X C V |
| Changer de matériau | T ou clic droit en construction | T |
| Éditer une pièce | G (clic gauche sur les cases, G pour valider) | G |
| Viser (ADS) | clic droit avec une arme | clic droit |
| Recharger / Interagir | R / E | R / E |
| Changer d'épaule | H | H |
| Grande carte / Ping (ennemi, objet, lieu) | , / N (clic sur la carte) | M / N |
| Réanimer un coéquipier à terre | E (5 s) | E (5 s) |
| Emote | B | B |

## Contenu principal

- Construction sur grille (bois, pierre, métal avec vie et temps de renforcement différents), édition 3x3 (portes, fenêtres) des murs et des sols.
- Tir : ADS avec zoom, recul, dispersion croissante, dégâts tête x2, chiffres colorés (corps, tête, bouclier).
- Butin en 5 raretés, soins avec barre de progression, coffres lumineux, largages en parachute.
- Hélico de combat au trajet aléatoire, chute libre dirigée, planeur.
- Tempête en phases, grande carte, minicarte, marqueurs, noms de lieux, biomes forêt, désert, neige, plage.
- Voitures, bateaux, trampolines, cheminées d'air.
- 30, 50 ou 100 joueurs, modes Solo, Duo, Escouade avec coéquipiers IA.
- Lobby avec groupe, amis, boutique du jour, passe de combat, défis, casier, paramètres.

## Rampe vers le massif et collisions de l'Agence (v25)

- **Accès au massif de la cascade** : une longue rampe douce part de la plaine du circuit (12 m) au sud-est et monte jusqu'au sommet (27 m). La pente diminue en haut pour arriver en douceur. On y monte à pied, sans sauter ni atterrir dessus.
- **Grand plateau vert** au sommet du massif : les pics sont plus bas et le relief plus doux, avec une large pelouse où se promener au-dessus de la cascade. Les flancs restent des falaises grises infranchissables.
- **Bassin devant l'Agence retiré** : la pelouse est libre entre le quai et la fontaine.
- **Collisions de l'Agence revues** :
  - toutes les balustrades (podiums, quai, tours, fontaine) sont solides, on ne tombe plus au travers ;
  - collisions ajoutées sur les chaises des bureaux et de la salle de réunion, le fauteuil de Midas, les buis des podiums, les bidons de l'hélipad, les bordures du chemin, les bouches d'aération et les projecteurs du toit.

## Montagnes infranchissables et cascade élargie (v24)

- Toutes les montagnes ont des flancs en roche grise qu'on ne peut pas gravir : on glisse au pied, même en sautant. C'est le cas du massif du nord, qui se dresse maintenant en falaises au-dessus de la plaine, de la montagne de La Grotte et des reliefs montagneux. Sur une montagne, la limite tombe à ~24° de pente au-dessus de 8 à 13 m environ. Les replats des sommets restent verts, les hauts sommets gardent leur neige, et les collines basses restent praticables.
- Cascade : la nappe s'évase en tombant jusqu'à couvrir toute la façade de la grotte, et ses bords se replient contre la paroi du cirque. Vue de côté, on ne voit plus l'entrée derrière l'eau.

## Cascade pleine, falaises infranchissables et grotte réaliste (v23)

- Cascade : nappe d'eau pleine, sans trous, d'un turquoise profond et vitreux au rebord, avec des filets clairs et sombres. Elle se strie d'écume blanche en tombant et se raccorde à la rivière.
- Falaises : toute pente trop raide (plus de 50° environ) est en roche grise nue, avec des strates, des fissures et du lichen. Il n'y pousse pas d'herbe et on ne peut pas la gravir : on glisse au pied, même en sautant. La montagne de La Grotte et la fosse de l'Agence ne sont pas concernées.
- Grotte :
  - roche en relief (grain minéral, veines, calcite des concrétions) ;
  - roche mouillée sombre et brillante au sol et à l'entrée ;
  - éclairage contrasté : le fond est sombre et la lueur des cristaux domine.
- Une vraie vasque creusée dans la salle : l'eau est claire sur les bords et bleu-vert au centre. Des gouttes tombent de la voûte et font des ondes, et les reflets de l'eau dansent sur les parois. Il y a aussi des flaques dans le boyau.

## Carte agrandie, circuit sinueux, nouvelle eau et vraie grotte (v22)

- Carte agrandie d'un quart : la toundra enneigée commence maintenant à plus de 160 m de l'Agence. Il y a plus d'arbres, de rochers et de végétation, et trois ponts sur la rivière.
- Circuit des Dunes refait : une piste sinueuse d'environ 530 m avec épingles, chicanes et grandes courbes, des vibreurs dans chaque virage et des murs de pneus à l'extérieur.
- Rivière : nouvelle eau avec un courant visible, plus claire sur les bords et plus sombre au milieu, des reflets du ciel, de l'écume dans les rapides et le long des berges.
- Cascade : deux nappes d'eau qui accélèrent dans leur chute, avec des bords irréguliers, une écume qui bouillonne au pied et des rochers moussus.
- Grotte refaite en roche naturelle : entrée en arche cachée derrière la nappe d'eau, boyau sinueux qui monte doucement, puis une grande salle. La roche est du calcaire en strates, mouillé et moussu à l'entrée. Il y a des stalactites, des stalagmites, deux colonnes, des cristaux lumineux, un bassin turquoise, un coffre, des munitions et une arme légendaire.

## Nouvelle carte : relief, rivière, cascade, grotte et circuit (v21)

- Côte redessinée : baies, estuaire, falaises et plages qui alternent, six îlots au large.
- Collines sur toute l'île et un massif au nord avec trois sommets enneigés (plus de 60 m).
- Une rivière part d'un lac de montagne, tombe d'une cascade de 21 m dans un bassin, serpente vers l'ouest et se jette dans la mer. On y nage et le courant entraîne vers l'aval. Deux ponts la franchissent.
- Derrière la cascade : une petite grotte cachée (cristaux, coffre, munitions et une arme légendaire). On y entre en passant sous la nappe d'eau.
- Circuit des Dunes dans le désert : piste asphaltée, vibreurs, portique de départ à feux, tribune, stands, murs de pneus et trois voitures sur la grille. En voiture, un chrono mesure chaque tour.
- La rivière et le circuit apparaissent sur la minicarte.
- Test : `qa-map-relief.cjs`.

## Construire dans les maisons (v20)

- Toutes les maisons et tous les immeubles sont calés sur la grille de construction : murs extérieurs sur les lignes de 4 m, dimensions multiples de 4 m, étages de 4 m. Le sol des villages est à une hauteur de construction.
- Un mur, un sol ou un escalier construit dans une maison tombe pile entre ses murs, du plancher au plafond. Une pièce qui rentrerait dans un mur, une dalle ou un escalier du bâtiment est refusée (fantôme rouge).
- Les escaliers intérieurs des maisons à étage et des immeubles occupent exactement une case.
- Dans les bâtiments hors grille (bunkers de La Grotte), la hauteur de construction se cale sur leur sol.
- Un meuble sur le passage d'une construction est brisé.
- Test : `qa-house-build.cjs`.

## Physique des objets et réinitialisation d'édition (v19)

- **Débris solides** : tout ce qui se casse éclate en morceaux qui volent, tournent, rebondissent sur le sol et contre les murs, glissent, se posent puis s'effacent au bout de quelques secondes. Ça vaut pour les murs, les portes, les constructions, les meubles, les arbres (bûches et branchages), les rochers et les voitures détruites (tôles arrachées). Ils partent dans le sens du choc : devant la lame du chasse-neige, ou dans le souffle d'une explosion. Tous les débris sont dessinés en un seul appel de rendu.
- **Effondrement** : après chaque destruction, les pièces voisines vérifient qu'elles tiennent encore au sol par une chaîne de pièces (sol, socle, pilier ou appui indestructible). Ce qui ne tient plus s'écroule en débris, du bas vers le haut : sol suspendu, étage d'une maison défoncée, tour de construction dont on casse la base.
- **Butin physique** : les objets au sol rebondissent, glissent et freinent, dévalent les pentes raides et butent sur les murs au lieu de les traverser.
- **Souffle et chocs** : les explosions projettent butin et débris. Une voiture pousse devant elle ce qui traîne au sol.
- **Touche « Réinitialiser une pièce éditée »** (<kbd>Y</kbd> par défaut, modifiable dans les réglages) : la pièce construite visée, ou celle en cours d'édition, retrouve sa forme pleine d'un coup. Sur mobile, c'est le bouton RÉINIT. en mode édition.
- **Test dédié** (`qa-physics`) : sol qui tient sur un mur puis s'écroule, débris posés et jamais sous le terrain, butin qui ne traverse pas un mur, souffle d'explosion, réinitialisation d'une pièce éditée.

## Voitures chasse-neige et collisions à la vraie forme (v18)

- **Chasse-neige** : chaque voiture porte une lame jaune à l'avant (trois pans recourbés, bandes de danger, bras de poussée, gyrophare). Lancée à plus de 4 m/s, elle rase d'un seul coup tout ce qui se détruit : murs de maisons, portes, constructions des joueurs, meubles (lit compris), arbres et cactus. Elle continue sa route en ralentissant un peu à chaque choc. Les rochers, les coffres-forts, les socles et les murs indestructibles l'arrêtent toujours.
- **La voiture monte sur les rebords bas** (socle de maison, perron, dalle jusqu'à 75 cm) au lieu d'y buter, et roule au niveau du plancher dans une maison défoncée.
- **Véhicules en boîte orientée** : une voiture garée en biais n'a plus de bord invisible autour d'elle. On se colle à la carrosserie, les écrasements suivent sa vraie forme, et ses chocs contre le décor sont testés par axes séparateurs.
- **Troncs, cactus et rochers ronds** : les arbres et cactus bloquent par un cercle à la taille du tronc, et non plus par un carré. Les rochers sont des ellipses bombées : on enjambe un petit rocher, un gros nous arrête sur sa pente raide.
- **Test dédié** (`qa-plow-collisions`) : mur rasé d'un coup et voiture qui passe, mur indestructible qui arrête, voiture en diagonale sans mur invisible, écart au tronc, petit et gros rocher, et aucun personnage enfoncé dans un mur après 20 s de partie.

## Prise en main des armes et des pioches (v17)

- **Deux mains sur l'arme** : chaque arme à feu a une poignée et un garde-main repérés. Le bras droit se plie pour poser la paume sur la poignée, puis le bras gauche va chercher le garde-main ou la pompe du fusil à pompe (cinématique inverse à deux segments).
- **Posture de tir** : crosse calée sous l'aisselle, épaule gauche en avant et tête droite vers la cible. En visée, l'arme monte à l'épaule. Elle suit la visée verticale en pivotant autour de l'épaule, et la pose reste juste quand on est accroupi ou penché.
- **Gestes de l'arme** : au dégainé, l'arme part de la cuisse et remonte, et la main gauche la rejoint à la fin. Au recul, elle part en arrière puis revient. À la recharge, la main gauche va du chargeur à la ceinture puis revient, l'arme penchée. En sprint, l'arme est abaissée en travers du buste.
- **Pioche** : au repos, le manche est posé sur l'épaule. En marchant, la pioche redescend devant, prête à frapper. Après un coup, elle reste un moment en garde.

## Pioches redessinées : 18 modèles refaits de zéro (v16)

- **Nouvelles silhouettes** : chaque pioche a été entièrement remodelée avec des profils tournés, des formes extrudées et biseautées, des tubes courbes et des poignées gainées. On y trouve un fer en arche pour la pioche de base, une hache à double biseau, une épée à tranchants néon, un katana au fil rose lumineux, un marteau cerclé de laiton, une faux, un trident, une ancre, une guitare, une raquette, une pelle à poignée en D, une spatule, une clé, un flambeau, une canne en sucre, une banane, un os et une pioche de glace.
- **Lisibles de dos** : la tête de chaque outil est tournée vers la caméra, pour qu'on reconnaisse la pioche d'un joueur en le suivant.
- **Métaux éclairés** : la métallicité est plafonnée, pour que l'acier ne paraisse pas noir faute de reflets d'environnement.
- **Léger pour 50 joueurs** : les pièces de chaque modèle sont fusionnées par matériau et mises en cache. Une pioche se dessine en quelques appels, même quand toute la partie en porte une.

## L'Agence vivante : un trajet par garde, des pièces meublées (v15)

- **Un trajet par garde** : Midas fait la ronde du hall, et ses six Ombres ont chacune leur zone : l'armurerie, la salle des serveurs, le 1er étage (bureau de Midas et bureaux des agents), le 2e, le 3e et le toit. Chacune part d'un point différent de son circuit et marche à sa propre allure.
- **Pauses d'inspection** : à certains points, le garde s'arrête et balaie la pièce du regard avant de repartir. Il ralentit en approchant d'un point au lieu de s'arrêter net.
- **Plus de bots collés** : chaque PNJ garde un espace personnel et s'écarte doucement d'un voisin trop proche. En patrouille, celui qui croise un collègue de face lui laisse le passage (le boss passe en premier). Un garde bloqué contre un obstacle saute, puis vise le point suivant.
- **Autres POI corrigés** : à La Plateforme, un point de ronde était à l'intérieur de la salle de contrôle fermée, et les gardes s'y entassaient. La ronde fait maintenant le tour de la salle. Au Requin, au Yacht et à la Grotte, chaque Ombre fait sa pause au milieu de son secteur, plus au bout partagé avec sa voisine.
- **Tours de façade** : les deux tours rondes de l'entrée traversaient le mur et apparaissaient comme un mur courbe dans les angles du hall et du 1er étage, avec une collision invisible. Elles s'arrêtent maintenant au nu de la façade.
- **Pièces détaillées** :
  - **hall** : dallage de marbre jointé, salon d'attente (canapé, fauteuils, table basse, lampadaire, tapis), vitrines (lingots, gemme, mallette), grand écran de surveillance avec carte du monde, portique de sécurité, horloges des fuseaux horaires, grandes plantes ;
  - **1er étage** : tapis doré, bibliothèques, tableau et globe dans le bureau de Midas ; chaises et écran de résultats dans la salle de réunion ; classeurs, cloisons, lampes et fontaine à eau chez les agents ; chaises et hologramme en salle de briefing ;
  - **2e étage** : chaises, claviers, lampes et dossiers aux postes, photocopieuse, fontaine, tableau de liège à post-it, écran de missions ;
  - **3e étage** : bar avec tabourets et étagères de bouteilles, tapis, grand écran, bibliothèques ;
  - **partout** : plafonniers lumineux, nez de marche dorés, tableaux encadrés ;
  - **toit** : climatiseurs à grilles (désormais solides), bouches d'aération, antennes à feu rouge.

## Missions de partie et menace progressive (v14)

- **Missions** : trois objectifs toujours visibles sous la minicarte (éliminations, coffres, dégâts, tempêtes survécues, top N, constructions, récolte, tirs à la tête). Il y a toujours une mission de combat.
  - Chaque mission monte en **paliers** (I, II, III, IV). Dès qu'un palier est rempli, le suivant, plus exigeant, prend sa place. Quand une chaîne est finie, une nouvelle la remplace.
  - Chaque réussite donne de l'XP, de plus en plus à chaque palier. Elle déclenche une bannière « MISSION RÉUSSIE », un son dédié, un anneau doré autour du joueur et un petit coup de caméra.
  - Le nombre de missions réussies s'affiche en fin de partie.
- **Menace progressive** : au fil des phases de tempête et des éliminations, les adversaires visent mieux, réagissent plus vite et frappent un peu plus fort, sur 4 niveaux. Chaque nouveau niveau est annoncé à l'écran avec un son grave. En échange, les missions rapportent plus : ×1,25, ×1,5 puis ×1,75.

## La Grotte, une vraie grotte (v13)

- **Roche naturelle** : la caverne n'est plus faite de blocs carrés. Parois, voûte, puits et cratère sont une seule roche irrégulière, sculptée par le jeu au chargement. La roche est lissée, sans facettes ni pixels, avec des strates et des zones humides.
- **Voûte arrondie** : la salle a des coins arrondis, et sa voûte s'abaisse en berceau vers les parois. Une cinquantaine de stalactites pendent du plafond, et quelques stalagmites et éboulis se dressent au pied des murs.
- **Arche d'entrée** : la façade en crâne est remplacée par une falaise rocheuse avec des contreforts, percée d'une grande arche naturelle au bout du canyon. Le tunnel est voûté, éclairé d'une lueur chaude, avec des éboulis moussus au pied.
- **Puits et cratère** : le puits est taillé dans la roche jusqu'au ciel. Le cratère au sommet est couvert de mousse et de blocs éboulés.
- Le jeu ne change pas : mêmes entrées (arche et puits), même sol plat, même lagon, même base de l'Ombre avec Brutus, mêmes coffres.

## Herbe et arbres sans scintillement (v12)

- **Brins d'herbe stables** : au loin, chaque brin garde au moins un demi-pixel de large à l'écran. Il ne passe plus sous le pixel, donc il ne clignote plus quand le vent le fait bouger. Le vent bouge aussi moins l'herbe lointaine.
- **Feuillage net** : le bord des feuilles est lissé sur un pixel au lieu d'être coupé net, et le frémissement des feuilles s'arrête sur les arbres lointains. Les arbres ne grésillent plus au loin.
- **Moins d'accentuation sur la végétation** : le filtre de netteté ne renforce plus l'herbe et les feuilles. Il les faisait scintiller.
- Mesure sur deux images consécutives : 30 à 55 % de pixels qui changent en moins dans les zones vertes, sur PC comme sur téléphone.

## Maisons et portes sans pixels (v11)

- **Façades nettes** : les motifs des murs et des toits (briques, lames, tuiles, bardeaux, parquet, béton) ont des joints plus larges et lissés. Dès qu'un joint deviendrait plus fin qu'un pixel, il se fond en aplat propre au lieu de crénelage. Plus de pointillés ni d'escaliers de pixels sur les maisons, même sur téléphone.
- **Nouvelles portes** :
  - vantail mouluré avec deux panneaux en relief ;
  - vitrage à croisillons, avec reflet ;
  - bouton rond doré sur rosace ;
  - plaque de propreté en laiton.

  Ce sont de grands volumes simples et contrastés, lisibles en basse résolution.
- **Image plus nette sur téléphone** : la résolution de rendu passe de 1,25× à 1,5× sur les écrans haute densité.

## Nouveau soleil et nouvelle eau (v10)

- **Soleil** :
  - disque net au cœur blanc éclatant et au bord doré, cerclé d'une couronne lumineuse ;
  - grand halo d'atmosphère et rayons qui tournent lentement autour de lui ;
  - au coucher, il grossit et devient orange ;
  - reflets d'objectif colorés alignés vers le centre de l'écran, avec une traînée horizontale. Ils s'éteignent dès qu'un nuage, une montagne ou un mur cache le soleil.
- **Eau** :
  - couleurs par paliers selon la vraie profondeur : lagon menthe, turquoise, azur, saphir, puis bleu océan ;
  - filets de lumière animés qui ondulent dans les eaux peu profondes ;
  - reflet du ciel selon l'angle de vue ;
  - chemin du soleil (ou de la lune la nuit) avec des paillettes en forme d'étoile qui scintillent ;
  - liseré d'écume exactement à la ligne d'eau, et vagues d'écume qui viennent mourir sur le sable ;
  - moutons épars au sommet des plus hautes vagues ;
  - la mer se fond dans l'horizon au loin ;
  - correction : les rangées de pastilles blanches alignées sur la grille du maillage ont disparu.

## Nouveaux nuages et carte de vie / bouclier (v9)

- **Nuages entièrement redessinés** : de vrais cumulus en relief, en forme de chou-fleur (cœur de grosses boules et bourrelets en dôme). Ils ont une base plate et un éclairage en aplats doux : sommet éclatant, flancs bleutés, ventre plus sombre. Un liseré argenté apparaît à contre-jour, et les nuages lointains se fondent dans l'horizon.
- **Trois formes** : grands cumulus, petits nuages ronds et nappes étirées. Ils dérivent toujours au vent.
- **Couleurs selon l'heure** : blancs le jour, dorés et rosés au coucher du soleil, bleu nuit éclairés par la lune.
- **Carte vie / bouclier** :
  - badges hexagonaux, barres en biseau brillantes avec un reflet qui les balaie ;
  - bouclier en 4 cellules de cristal (halo bleu quand il est plein, badge grisé quand il est vide) ;
  - vie graduée tous les 10 PV, avec une traînée rouge pâle qui montre ce que le dernier coup a retiré ;
  - éclat lumineux quand on se soigne ou qu'on recharge son bouclier ;
  - orange sous 30 PV, rouge pulsé sous 15 PV.

## HUD refait et annonce TOP 1 (v8)

- **Nouveau HUD** (style verre sombre, badges colorés, rubans) :
  - mini-carte encadrée et une seule barre de compteurs (tempête, joueurs, éliminations) ;
  - bandeau de zone avec étiquette jaune, consigne centrale dans une pastille ;
  - carte vie + bouclier avec icônes en badges, barres brillantes, bouclier en 4 segments ;
  - objets à **rareté pleine** (gris, vert, bleu, violet, orange, or), objet tenu agrandi et lumineux ;
  - munitions en gros chiffres, matériaux en pastilles ;
  - fil d'éliminations avec icône de crâne ; élimination en **ruban rouge** (or pour un tir à la tête) ; série en ruban jaune incliné ;
  - chiffres de dégâts qui « claquent », siphon et XP en pastilles, bouclier brisé au-dessus des barres.
- **Annonce TOP 1** pendant le ralenti : flash, rayons dorés, médaille « #1 », grand « TOP 1 » et ruban « DERNIER SURVIVANT » ; les messages du centre s'effacent pour lui laisser la place.
- **Téléphone** : la disposition tactile ne change pas ; les messages du centre sont compacts et rangés pour ne jamais passer sous les boutons.

## Son, interface et personnages (v7)

- **Son** :
  - chaque tir, pas ou coup a une hauteur légèrement différente : rien ne sonne deux fois pareil ;
  - **son 3D** : les sons lointains perdent leurs aigus, ceux de derrière sont étouffés, l'écho grandit avec la distance et devient fort dans la Grotte ;
  - nouveaux sons : balle qui frôle la tête (du bon côté), bouclier brisé, battements de cœur quand la vie est basse, douilles qui tintent, grondement de la tempête qui se referme, objet épique ou légendaire ramassé, survol et clic des boutons du salon ;
  - **ambiances** : vent en chute libre, en planeur et en véhicule ; ressac de la mer près du rivage ;
  - **musiques** avec batterie et fondu enchaîné : salon, hélico, saut (énergique), fin de partie (10 survivants ou dernières zones), victoire, défaite.
- **Interface** :
  - **carte d'élimination** : nom, arme, distance, joueurs restants, +XP, marquée en or pour un tir à la tête ;
  - **séries** : DOUBLE, TRIPLE, QUADRUPLE ÉLIMINATION (moins de 7 s entre deux éliminations), avec bonus d'XP ;
  - **ramassage** : carte à la couleur de la rareté, qui brille pour l'épique et le légendaire ;
  - **bouclier brisé** : la barre clignote et un message s'affiche ;
  - **écran de victoire** : le personnage est cadré à gauche et danse son emote équipée face à la caméra ; les stats arrivent une à une sur la droite.
- **Personnages** :
  - **6 tenues** : Pilote d'Hélico, Chef Flambé, Viking des Glaces, Pêcheur du Récif, DJ Tempête, Esprit de Braise (chevelure de flammes) ;
  - **3 planeurs** : Rotor Pliant (pales qui tournent), Aile de Nuit (toile festonnée aux nervures lumineuses), Cerf-volant Arc-en-ciel ;
  - **2 pioches** : Ancre du Récif, Spatule du Chef ;
  - **3 emotes** : Hélice, La Vague, Lévitation Zen ;
  - les nouveautés sont en tête de la boutique avec un badge **NOUVEAU** ;
  - **visages vivants** : clignements, grimace quand on est touché, bouche ouverte en chute libre et pendant les emotes ;
  - **sursaut** du buste et de la tête quand on encaisse un tir.
- Nouveau test : `.github/scripts/qa-son-ui-perso.cjs`.

## Rendu et sensations de jeu (v6)

- **Post-traitement** (un seul passage plein écran, réglable dans Réglages → « Effets visuels ») :
  - **Lueur (bloom)** sur le soleil, les traçantes, les étincelles et les éclairs de bouche.
  - **Rayons de soleil** quand le soleil est devant la caméra, coupés en grotte, sous l'eau et la nuit.
  - **Étalonnage** : couleurs un peu plus vives, courbe en S douce, lumières chaudes et ombres froides.
  - **Occlusion ambiante** bon marché dans les creux, vignettage discret.
  - **Flou de vitesse** en sprint, glissade, chute libre, planeur et véhicule.
  - **Aberration chromatique** brève quand on est touché ou à l'élimination.
- **Caméra vivante** (Réglages → « Mouvements de caméra » : complets, réduits ou aucun) :
  - léger ballant de course et inclinaison dans les virages et en glissade ;
  - creux à l'atterrissage et secousse à l'arrivée du planeur ;
  - champ de vision qui « pousse » à chaque tir ;
  - petit roulis quand on est touché.
- **Impacts** : étincelles incandescentes sur la pierre et les murs, copeaux sur les arbres, terre et poussière sur le sol, gerbe d'eau dans la mer.
- **Douilles** éjectées qui rebondissent (rouges pour les fusils à pompe).
- **Poussière** à la course, à la glissade et aux réceptions ; **arrêt sur image** de 70 ms à l'élimination d'un adversaire.
- Nouveau test : `.github/scripts/qa-feel.cjs`.

## Nouveautés v5 — Fidélité Chapitre 2 Saison 2

- **L'Agence** : bâtiment central inspiré de celui de la Saison 2 du Chapitre 2, silhouette en gradins avec ailes est/ouest, statue d'Atlas chromée devant le portique et hélipad sur pilotis au nord-est. Intérieur en marbre clair, colonnes gris perle, bannières GHOST bleues, atrium ouvert avec statue dorée de Midas dans un bassin lumineux et garde-corps solides jusqu'au toit. Escaliers ouverts en volées alternées, salles de réunion, deux coffres par étage et coffre-fort au sous-sol. Façade sans enseigne, parvis avec stationnement de service, voiture GHOST, jardinières et projecteurs adaptés au cycle jour/nuit.
- **Le Requin** : villa blanche moderne construite sur une tête rocheuse, avec grotte accessible par la bouche, 14 vraies baies transparentes, salon, chambre/bureau, balcon raccordé et terrasse avec piscine. Garde-corps solides, phare rouge et blanc, hélipad soutenu, cascade avec source et bassin aménagés, coin plage sablé, promenade dallée et ponton sur dix pieux latéraux. Le coffre-fort reste accessible à l'est, intégré à un affleurement rocheux.
- **Le Yacht** : coque à bande dorée et hublots, mât radar blanc et or, hélipad poupe cerclé de jaune avec marquage H, garde-corps dorés.
- **La Grotte** : sur l'île principale, une montagne pleine et massive recouvre entièrement une vraie caverne voûtée cachée sous le plateau — plus d'ouverture côté île : la tranchée est rebouchée et la cheminée d'aération est condamnée, la paroi ouest de la caverne est murée. La seule entrée est la bouche d'un crâne géant de l'Ombre sculpté en relief dans la falaise EST, face à l'océan : un canyon sec plat descend de la mer jusqu'à la bouche du crâne, on entre à pied sec sans jamais nager. Le sol de la caverne est surélevé (3,4) : cascade qui tombe du massif sud dans un bassin turquoise, cristaux cyan, QG sur plateforme avec lampes orange, passerelle métallique le long du mur sud (escalier d'accès), conteneurs de fret et cuve, crâne aux yeux rouges lumineux au-dessus de l'entrée (comme la v12.10 de Fortnite). Deux bunkers et un hélipad occupent le plateau au sommet. Brutus et ses hommes de main patrouillent la caverne ; le coffre-fort est posé sur le sol sec près du bassin.
- **La Plateforme** : plateforme pétrolière gris-bleu à bandes jaunes de flottaison, grue rouge avec flèche et contrepoids, hélipad jaune en porte-à-faux, passerelle treillis vers la station satellite (salle de contrôle).
- **Passe de combat Top Secret** : les agents de la saison en récompenses (Brutus, TNTina, Meowscles, Skye, Homme de main, Midas au palier 100... enfin 30).
- **Skye** : silhouette distincte (bonnet rose, cheveux bruns) au lieu du clone du Lapin.

## Nouveautés v4 — Saison Espions (inspirée du Chapitre 2 Saison 2)

- **5 POI espions** : L'Agence (bâtiment clair et or au centre de l'île, statue dorée, hélipad), Le Requin (île avec mâchoires de requin à l'entrée), Le Yacht (navire blanc et or à flot), La Grotte (caverne souterraine sous une colline de l'île principale), La Plateforme (plateforme pétrolière sur pilotis avec trampolines d'accès).
- **Boss mythiques** : Midas (Mitrailleuse de Midas), Skye (AR de Skye), Meowscles (AR Lourd Peow Peow), Brutus (Minigun de Brutus) et TNTina (Arc Ka-Boom). Chaque boss patrouille son POI avec ses hommes de main, a une étiquette dorée et une réserve de points de vie et de bouclier bien supérieure. Éliminé, il lâche **son arme mythique + une carte d'accès**.
- **Hommes de main** : PNJ en costume qui patrouillent les POI espions, ripèrent quand on les attaque (tout le POI est alerté) et ne comptent pas dans les joueurs restants ni le classement.
- **Coffres-forts** : chaque POI espion abrite un coffre-fort doré verrouillé. Il faut la carte du boss pour l'ouvrir ; avec la carte en poche, une **ligne bleue pointillée** sur la minicarte et la grande carte indique le chemin. Butin garanti : 2 coffres-forts (armes rares+), potions, munitions, matériaux.
- **Déguisement** : les cabines téléphoniques rouges des POI espions donnent le costume d'homme de main. Déguisé, les hommes de main t'ignorent — mais tirer ou prendre des dégâts **casse le déguisement**.
- **Armes mythiques** : nouvelle rareté Mythique (dorée) au-delà du Légendaire, avec 6 armes de boss dont l'Arc Ka-Boom (explosion de zone) et le Grappin de Skye (câble qui t'attire vers le point d'impact — caché dans le coffre-fort du Requin).
- **Cosmétiques** : nouveaux skins Midas, Brutus, Skye, TNTina, Meowscles et Homme de main (chapeau fedora), disponibles à la boutique.

## Nouveautés v3

- Lobby avec illustration de l'île en fond, parallaxe à la souris, éclairs de tempête, panneaux translucides.
- Pause corrigée : Échap ouvre le menu, Reprendre ou Échap relance la partie.
- Maisons détaillées (fenêtres encadrées, volets, jardinières, porches, toits à deux pans, cheminées, meubles).
- Immeubles de 3 à 5 étages avec rampes intérieures jusqu'au toit, quartier Tours Tempête.
- Glissade en sprint, herbe et fleurs animées par le vent, eau animée avec reflets.
