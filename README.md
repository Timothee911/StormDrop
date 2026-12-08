# StormDrop

Battle royale web complet en Three.js, jouable dans le navigateur et installable en PWA (fonctionne hors ligne après la première ouverture). Aucun CDN requis : Three.js est embarqué dans `vendor/`.

## Saison Espions (v4)

Inspirée du Chapitre 2 Saison 2 de Fortnite : cinq POI espions (L'Agence, Le Requin, Le Yacht, La Grotte, La Plateforme) patrouillés par des Ombres et cinq boss mythiques (Midas, Skye, Meowscles, Brutus, TNTina). Chaque boss et chaque Ombre possède désormais son circuit propre : 22 rondes spatialement distinctes, avec des secteurs et des vitesses différents. Les boss lâchent une arme mythique et une carte d'accès qui ouvre le coffre-fort de leur POI (ligne bleue guide sur la carte). Les cabines téléphoniques rouges donnent un déguisement d'Ombre ; tirer ou être touché le casse.

## Nature (pack 3D)

- Arbres, sapins (enneigés en toundra), arbres morts, arbres tortueux rouges, rochers, buissons, fougères, fleurs, champignons, hautes herbes et cailloux viennent du pack « Stylized Nature MegaKit ».
- `tools/nature2js.py` convertit les `.glb` (86 Mo) en `js/nature.js` et `img/nature/` (0,9 Mo) : troncs simplifiés, feuillage éclairci, version lointaine de chaque arbre.
- `js/flora.js` les dessine par instances : arbres détaillés près de la caméra, simplifiés au loin ; petites plantes autour de la caméra seulement. Le feuillage collé à la caméra se dissout pour ne pas boucher la vue.
- Les tirs et la récolte utilisent des volumes simples invisibles ; les buissons et plantes n'ont pas de collision.

## Mécaniques (`js/play.js`)

- **Déplacement** : escalade des rebords (Saut maintenu contre un mur jusqu'à environ 3 m), roulade (Alt gauche, moitié des dégâts reçus, recharge 2,4 s), glissade plus rapide en descente, élan conservé en l'air.
- **Objets à lancer** : grenade, onde de choc (projette tout le monde, sans dégâts de chute), fumigène (coupe la vue des IA). Tir maintenu = trajectoire affichée, relâcher = lancer.
- **Établis** : améliorent la rareté de l'arme en main contre des matériaux, jusqu'à Légendaire.
- **Contrats** : chasse, pilleur, tireur, bûcheron, téméraire ; récompense en butin et en XP.
- **Tyroliennes** entre les villages, **barils explosifs** (percés, ils brûlent puis explosent).
- **Événements** au hasard pendant la partie : pluie de météorites, gravité lunaire, ruée vers l'or, vent arrière. Désactivés dans un navigateur piloté (`navigator.webdriver`) pour des tests reproductibles.
- **IA** : roulades, grenades, vue coupée par la fumée.

## Image et effets

- `js/outline.js` : contours teintés, occlusion ambiante, brume lointaine, halo, rayons du soleil, étalonnage, netteté. Coupé sur téléphone en qualité basse et sur un rendu logiciel.
- `js/fx.js` : particules animées par la carte graphique (tirs, impacts, explosions, fumée, bouclier brisé, éliminations).

## Relief de la carte

- Côte découpée (baies, estuaire, falaises, plages), îlots au large, collines et massif enneigé au nord.
- Rivière du lac de montagne à la mer, avec courant, deux ponts et une cascade de 21 m. Derrière la cascade, une grotte cachée avec un coffre et une arme légendaire.
- Circuit des Dunes dans le désert : piste sinueuse d'environ 530 m avec tribune, stands, voitures et chrono au tour.
- v25 : rampe douce jusqu'au grand plateau vert du massif de la cascade, bassin devant l'Agence retiré, collisions de l'Agence revues (balustrades, chaises, mobilier du toit).
- v24 : flancs de toutes les montagnes en roche grise infranchissable (massif en falaises, montagne de La Grotte), cascade élargie qui cache l'entrée de la grotte vue de côté.
- v23 : cascade pleine et turquoise, falaises en roche grise infranchissables (on glisse), grotte réaliste (roche en relief, contraste, vasque avec gouttes et reflets).
- v22 : carte agrandie (la neige commence à plus de 160 m de l'Agence), nouvelle eau de rivière, cascade en deux nappes, grotte en roche naturelle (boyau sinueux, salle à concrétions).
- Test : `.github/scripts/qa-map-relief.cjs`.

## Maisons

- Cinq styles avec leurs matières (`js/housemat.js`) : pavillon en bardage, maison de ville en brique à pignons à redents, chalet en rondins sous la neige, cabane de plage au toit de palme, maison du désert en crépi avec terrasse. Les immeubles ont devanture, stores rayés, balcons à barreaux et corniche.
- Toits à vrais rangs de tuiles, marchables jusqu'au bout du débord ; vitres transparentes ; papier peint et parquet à l'intérieur.

## Meubles (pack 3D)

- Maisons et immeubles sont meublés avec l'« Office Pack » : bureaux équipés, canapés, fauteuils, bibliothèques, armoires, salles d'eau, cartons, plantes, distributeurs, fontaines, imprimantes, lampes. Les immeubles mélangent étages de bureaux et logements.
- `tools/meubles2js.py` remet chaque modèle à l'échelle, le simplifie et met ses couleurs dans les sommets (`js/meubles.js`, 0,5 Mo, aucune image).
- Murs intérieurs : tableaux, horloges, panneaux, étagères, cibles, calendriers, rideaux, stores, interrupteurs et prises, jamais sur une porte, une fenêtre ou la cage d'escalier. Un mur détruit emporte ce qui y est accroché.
- Les gros meubles sont solides, les petits objets sont décoratifs. Un meuble n'est dessiné qu'à proximité de la caméra.

## Feel de la pioche

- **Sons d'impact différenciés** : l'audio reste 100 % synthétisé, mais chaque matériau (bois, pierre, métal) a sa signature — pitch, filtration, résonance — et les crits montent le tout d'un cran. Chaque coup est légèrement détuné au hasard pour ne jamais sonner deux fois pareil.
- **Aspiration du loot** : les matériaux récoltés (arbres, rochers, murs, butin au sol) volent en arc depuis le point de récolte jusqu'à leur compteur HUD, qui pulse à chaque arrivée avec un petit « plip ». Le total affiché rattrape la valeur réelle au fil des arrivées ; une dépense recolle immédiatement.
- **Traînée de frappe** : un arc lumineux en éventail suit la tête de la pioche pendant le coup (ruban additif, comme l'anneau d'impact), étroit à la queue et large à la tête, lisible même à distance. Il claque au moment de la frappe puis s'éteint vite au retour.

Le script `.github/scripts/qa-loot-trail.cjs` couvre ces trois ajouts : visibilité du ruban pendant le coup, vol des icônes et rattrapage du compteur, câblage des six variantes de sons.

## Jeu d'équipe : à terre, réanimation, siphon et pings

- **À terre (Duo / Escouade)** : tomber à 0 PV alors qu'un coéquipier tient encore debout met à terre au lieu d'éliminer. On rampe lentement, sans arme ni construction, pendant que la jauge de saignement (100) fond toute seule (environ 22 s) ; les balles et la tempête l'entament aussi. Quand plus personne n'est debout dans l'équipe, tous les blessés sont éliminés d'un coup. Les ennemis visent plus bas pour achever un joueur à terre.
- **Réanimation** : <kbd>E</kbd> près d'un coéquipier à terre lance 5 s de réanimation (barre orange, le saignement est suspendu) ; tirer, construire ou s'éloigner l'interrompt. Il revient avec 30 PV. Les IA (alliées comme ennemies) vont relever leurs blessés quand leur cible ne les voit pas, et les blessés rampent vers le coéquipier le plus proche. +150 XP par réanimation, +75 XP par mise à terre.
- **Siphon** : chaque élimination rend 50 (PV d'abord, puis bouclier), ce qui récompense l'agressivité.
- **Pings** : la touche marqueur (<kbd>N</kbd>, renommée « Ping / marqueur ») signale d'abord un ennemi près du réticule (étiquette rouge qui le suit 8 s, les coéquipiers IA l'engagent), puis une arme, un coffre ou un largage (étiquette bleue, ils vont la chercher), sinon elle pose le marqueur de lieu jaune, que les coéquipiers rejoignent. Les pings apparaissent aussi sur la mini-carte.
- **QA** : `.github/scripts/qa-revive-ping.cjs` (15 contrôles) couvre la mise à terre, le saignement, la réanimation par l'IA et par le joueur, l'élimination en cascade, le siphon et les trois sortes de pings.

## La Grotte : base de l'Ombre sous la montagne

Refaite pour se rapprocher de la Grotte du Chapitre 2 Saison 2 :

- **Montagne rocheuse** : roche brun-gris nue avec de la mousse sur les replats (plus de neige ni de sapins), sommet en cratère.
- **Le puits** : une grande ouverture au fond du cratère, bordée d'un cadre noir à bandes jaunes et de feux rouges, plonge droit dans la caverne. On s'y jette depuis le sommet et on atterrit sur la cible rouge sans dégâts de chute.
- **Deux entrées** : le puits par le haut, et la bouche du crâne géant à pied sec, au bout du canyon côté océan.
- **Base de l'Ombre** : bâtiment de métal noir sur deux niveaux adossé à la paroi nord. Au rez-de-chaussée, une armurerie vitrée avec des écrans ; à l'étage, une salle de contrôle et le bureau noir et or de Brutus. Un escalier y monte, et une passerelle traverse la caverne jusqu'au tablier du mur sud.
- **Lagon intérieur** : bassin d'eau de mer alimenté par la cascade, éclairé en cyan, avec une vedette de l'Ombre amarrée et un escalier immergé pour en ressortir à la nage.
- **Coffre-fort** déplacé dans le coin sud-est de la salle.
- **QA** : la section Grotte de `qa-c2s2.cjs` vérifie plusieurs choses :
  - la voûte couvre la salle partout sauf au-dessus du puits, qui s'ouvre jusqu'au ciel ;
  - le saut dans le puits se fait sans dégâts ;
  - on peut nager dans le lagon et en ressortir ;
  - l'escalier de la base, le pont supérieur et la passerelle sont praticables ;
  - le canyon se remonte toujours à pied sec ;
  - on ne traverse jamais la roche du flanc ouest.

## Hélico de combat et nouveau sol

- **Hélico de combat** : le bus de combat est remplacé par un hélicoptère militaire kaki à bandes jaunes. Il a un cockpit vitré, des portes latérales ouvertes avec mitrailleuses, des ailerons à paniers de roquettes, un canon sous le nez et des patins. Le rotor principal et le rotor de queue tournent, l'appareil vole nez légèrement piqué, et on entend le « tchop » des pales. Le trajet, le saut et le compte à rebours de la zone ne changent pas.
- **Herbe** (`js/grass.js`) : prairie continue autour de la caméra, dessinée par la carte graphique. Les brins prennent la couleur du sol, ondulent sous les rafales et se couchent sous les pas et les roues. Pelouse plus rase dans les villages, rien sous les bâtiments, les allées et les rochers. Fleurs des champs par zones de couleur.
- **Terre** : plaques de terre battue dans les prairies et sentiers sinueux à travers l'île, avec un bord irrégulier contre l'herbe. On y voit des mottes, des cailloux, des fissures et quelques pousses. Aucune touffe d'herbe ne pousse sur la terre.

## Ciel et tenues de l'Ombre

- **Ciel procédural** : tout est calculé dans un seul shader.
  - Dégradé du zénith vers l'horizon, avec un voile clair au ras de l'eau.
  - Soleil : disque net au bord assombri et halo de diffusion.
  - Lever et coucher : la lumière chaude se concentre du côté du soleil.
  - Cirrus : voiles d'altitude qui dérivent lentement.
- **Nuit** :
  - étoiles qui scintillent, de couleurs variées, et Voie lactée ;
  - lune cratérisée avec son halo, à l'opposé du soleil ;
  - aurore discrète vers le nord.
- **Couleurs du ciel** : elles sont maintenant encodées correctement à l'écran. Avant, le bleu sortait trop saturé.
- **Nuages** : dessous ombré, teinte qui suit l'heure (blancs le jour, dorés au crépuscule, gris-bleu la nuit).
- **Reflets dans l'eau** : la mer reflète le soleil le jour et la lune la nuit.
- **Tenues de l'Ombre** : trois tenues complètes remplacent l'ancien déguisement fait de boîtes. Chaque cabine téléphonique fournit la sienne, et son nom s'affiche dans le bandeau « DÉGUISEMENT ».
  - **Agent de l'Ombre** : costume noir, revers satinés, chemise blanche, cravate, pochette, oreillette, chapeau, lunettes noires, richelieus vernis.
  - **Garde de l'Ombre** : cagoule, lunettes de vision nocturne, casque radio, gilet pare-balles et porte-chargeurs, radio, brassard rouge, holster de cuisse, rangers.
  - **Officier de l'Ombre** : manteau long croisé à boutons dorés, épaulettes à franges, écharpe rouge, ceinturon, casquette d'officier, bottes cavalières.
- **Animations** : la tenue suit toutes les animations du joueur (articulations recopiées à chaque image), et l'arme reste en main.
- **Hommes de main** : ils portent les trois mêmes tenues.

## Eau et neige refaites

- **Flottaison** : plus de hauteur fixe. On flotte grâce à une poussée d'Archimède amortie qui suit la houle de la mer (même formule que le shader de l'eau). Le nageur monte et descend avec les vagues.
- **Plongeon et plongée** : un saut de haut dans l'eau profonde ne blesse pas. On s'enfonce de plusieurs mètres puis on remonte en douceur. La touche s'accroupir fait plonger jusqu'au fond, en relâchant ou avec SAUT on remonte. Dans l'eau, l'élan se garde : on accélère et on freine plus lentement.
- **Pataugeage** : en eau peu profonde on marche au fond, ralenti selon la hauteur d'eau, et on saute moins haut. Chaque pas fait une gerbe et un anneau.
- **Animations de nage** :
  - sur place : jambes en batteur à œufs et mains qui godillent ;
  - crawl : roulis du corps, la tête tourne pour respirer, écume aux mains, sillage ;
  - plongée : brasse sous l'eau avec ciseau des jambes, le corps s'incline selon qu'on descend ou remonte, bulles d'air ;
  - en eau peu profonde : genoux levés ;
  - en sortant de l'eau : gouttes qui tombent du corps.
- **Lagon de la Grotte** : eau calme, sans houle. Un nageur peut se hisser sur un rebord qui affleure (quai, marche immergée).
- **Neige** : le sol enneigé est dessiné par le shader. On y voit :
  - un bord irrégulier où l'herbe d'altitude perce ;
  - des congères, des rides de vent et des ombres bleues dans les pentes ;
  - des plaques de glace et des paillettes qui scintillent au soleil.
- **Sapins enneigés** : chaque étage porte une calotte de neige au bord irrégulier.
- **Flocons et traces** : des flocons tombent au-dessus du massif enneigé, pas ailleurs. Chaque pas laisse une empreinte qui s'efface et une bouffée de poudreuse.
- **QA** : `.github/scripts/qa-water-snow.cjs` contient 10 contrôles :
  - flottaison sur la houle ;
  - plongeon de 20 m sans dégâts ;
  - plongée puis remontée ;
  - passage nage, pataugeage, terre ferme ;
  - flocons et empreintes dans la neige.

## Construire dans les maisons

- Toutes les maisons et tous les immeubles sont calés sur la grille de construction : murs extérieurs sur les lignes de 4 m, dimensions multiples de 4 m, étages de 4 m. Le sol des villages est à une hauteur de construction.
- Un mur, un sol ou un escalier construit dans une maison tombe pile entre ses murs, du plancher au plafond. Une pièce qui rentrerait dans un mur, une dalle ou un escalier du bâtiment est refusée (fantôme rouge).
- Les escaliers intérieurs des maisons à étage et des immeubles occupent exactement une case.
- Dans les bâtiments hors grille (bunkers de La Grotte), la hauteur de construction se cale sur leur sol.
- Un meuble sur le passage d'une construction est brisé.
- Test : `qa-house-build.cjs`.

## Physique des objets et réinitialisation d'édition

- **Débris solides** : tout ce qui se casse éclate en morceaux qui volent, tournent, rebondissent sur le sol et contre les murs, glissent, se posent puis s'effacent au bout de quelques secondes. Ça vaut pour les murs, les portes, les constructions, les meubles, les arbres (bûches et branchages), les rochers et les voitures détruites (tôles arrachées). Ils partent dans le sens du choc : devant la lame du chasse-neige, ou dans le souffle d'une explosion. Tous les débris sont dessinés en un seul appel de rendu.
- **Effondrement** : après chaque destruction, les pièces voisines vérifient qu'elles tiennent encore au sol par une chaîne de pièces (sol, socle, pilier ou appui indestructible). Ce qui ne tient plus s'écroule en débris, du bas vers le haut : sol suspendu, étage d'une maison défoncée, tour de construction dont on casse la base.
- **Butin physique** : les objets au sol rebondissent, glissent et freinent, dévalent les pentes raides et butent sur les murs au lieu de les traverser.
- **Souffle et chocs** : les explosions projettent butin et débris. Une voiture pousse devant elle ce qui traîne au sol.
- **Touche « Réinitialiser une pièce éditée »** (<kbd>Y</kbd> par défaut, modifiable dans les réglages) : la pièce construite visée, ou celle en cours d'édition, retrouve sa forme pleine d'un coup. Sur mobile, c'est le bouton RÉINIT. en mode édition.
- **Test dédié** (`qa-physics`) : sol qui tient sur un mur puis s'écroule, débris posés et jamais sous le terrain, butin qui ne traverse pas un mur, souffle d'explosion, réinitialisation d'une pièce éditée.

## Voitures chasse-neige et collisions à la vraie forme

- **Chasse-neige** : chaque voiture porte une lame jaune à l'avant (trois pans recourbés, bandes de danger, bras de poussée, gyrophare). Lancée à plus de 4 m/s, elle rase d'un seul coup tout ce qui se détruit : murs de maisons, portes, constructions des joueurs, meubles (lit compris), arbres et cactus. Elle continue sa route en ralentissant un peu à chaque choc. Les rochers, les coffres-forts, les socles et les murs indestructibles l'arrêtent toujours.
- **La voiture monte sur les rebords bas** (socle de maison, perron, dalle jusqu'à 75 cm) au lieu d'y buter, et roule au niveau du plancher dans une maison défoncée.
- **Véhicules en boîte orientée** : une voiture garée en biais n'a plus de bord invisible autour d'elle. On se colle à la carrosserie, les écrasements suivent sa vraie forme, et ses chocs contre le décor sont testés par axes séparateurs.
- **Troncs, cactus et rochers ronds** : les arbres et cactus bloquent par un cercle à la taille du tronc, et non plus par un carré. Les rochers sont des ellipses bombées : on enjambe un petit rocher, un gros nous arrête sur sa pente raide.
- **Test dédié** (`qa-plow-collisions`) : mur rasé d'un coup et voiture qui passe, mur indestructible qui arrête, voiture en diagonale sans mur invisible, écart au tronc, petit et gros rocher, et aucun personnage enfoncé dans un mur après 20 s de partie.

## Prise en main des armes et des pioches

- **Deux mains sur l'arme** : chaque arme à feu a une poignée et un garde-main repérés. Le bras droit se plie pour poser la paume sur la poignée, puis le bras gauche va chercher le garde-main ou la pompe du fusil à pompe (cinématique inverse à deux segments).
- **Posture de tir** : crosse calée sous l'aisselle, épaule gauche en avant et tête droite vers la cible. En visée, l'arme monte à l'épaule. Elle suit la visée verticale en pivotant autour de l'épaule, et la pose reste juste quand on est accroupi ou penché.
- **Gestes de l'arme** : au dégainé, l'arme part de la cuisse et remonte, et la main gauche la rejoint à la fin. Au recul, elle part en arrière puis revient. À la recharge, la main gauche va du chargeur à la ceinture puis revient, l'arme penchée. En sprint, l'arme est abaissée en travers du buste.
- **Pioche** : au repos, le manche est posé sur l'épaule. En marchant, la pioche redescend devant, prête à frapper. Après un coup, elle reste un moment en garde.

## Pioches redessinées : 18 modèles refaits de zéro

- **Nouvelles silhouettes** : chaque pioche a été entièrement remodelée avec des profils tournés, des formes extrudées et biseautées, des tubes courbes et des poignées gainées. On y trouve un fer en arche pour la pioche de base, une hache à double biseau, une épée à tranchants néon, un katana au fil rose lumineux, un marteau cerclé de laiton, une faux, un trident, une ancre, une guitare, une raquette, une pelle à poignée en D, une spatule, une clé, un flambeau, une canne en sucre, une banane, un os et une pioche de glace.
- **Lisibles de dos** : la tête de chaque outil est tournée vers la caméra, pour qu'on reconnaisse la pioche d'un joueur en le suivant.
- **Métaux éclairés** : la métallicité est plafonnée, pour que l'acier ne paraisse pas noir faute de reflets d'environnement.
- **Léger pour 50 joueurs** : les pièces de chaque modèle sont fusionnées par matériau et mises en cache. Une pioche se dessine en quelques appels, même quand toute la partie en porte une.

## L'Agence vivante : un trajet par garde, des pièces meublées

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

## Missions de partie et menace progressive

- **Missions** : trois objectifs toujours visibles sous la minicarte (éliminations, coffres, dégâts, tempêtes survécues, top N, constructions, récolte, tirs à la tête). Il y a toujours une mission de combat.
  - Chaque mission monte en **paliers** (I, II, III, IV). Dès qu'un palier est rempli, le suivant, plus exigeant, prend sa place. Quand une chaîne est finie, une nouvelle la remplace.
  - Chaque réussite donne de l'XP, de plus en plus à chaque palier. Elle déclenche une bannière « MISSION RÉUSSIE », un son dédié, un anneau doré autour du joueur et un petit coup de caméra.
  - Le nombre de missions réussies s'affiche en fin de partie.
- **Menace progressive** : au fil des phases de tempête et des éliminations, les adversaires visent mieux, réagissent plus vite et frappent un peu plus fort, sur 4 niveaux. Chaque nouveau niveau est annoncé à l'écran avec un son grave. En échange, les missions rapportent plus : ×1,25, ×1,5 puis ×1,75.

## La Grotte, une vraie grotte

- **Roche naturelle** : la caverne n'est plus faite de blocs carrés. Parois, voûte, puits et cratère sont une seule roche irrégulière, sculptée par le jeu au chargement. La roche est lissée, sans facettes ni pixels, avec des strates et des zones humides.
- **Voûte arrondie** : la salle a des coins arrondis, et sa voûte s'abaisse en berceau vers les parois. Une cinquantaine de stalactites pendent du plafond, et quelques stalagmites et éboulis se dressent au pied des murs.
- **Arche d'entrée** : la façade en crâne est remplacée par une falaise rocheuse avec des contreforts, percée d'une grande arche naturelle au bout du canyon. Le tunnel est voûté, éclairé d'une lueur chaude, avec des éboulis moussus au pied.
- **Puits et cratère** : le puits est taillé dans la roche jusqu'au ciel. Le cratère au sommet est couvert de mousse et de blocs éboulés.
- Le jeu ne change pas : mêmes entrées (arche et puits), même sol plat, même lagon, même base de l'Ombre avec Brutus, mêmes coffres.

## Herbe et arbres sans scintillement

- **Brins d'herbe stables** : au loin, chaque brin garde au moins un demi-pixel de large à l'écran. Il ne passe plus sous le pixel, donc il ne clignote plus quand le vent le fait bouger. Le vent bouge aussi moins l'herbe lointaine.
- **Feuillage net** : le bord des feuilles est lissé sur un pixel au lieu d'être coupé net, et le frémissement des feuilles s'arrête sur les arbres lointains. Les arbres ne grésillent plus au loin.
- **Moins d'accentuation sur la végétation** : le filtre de netteté ne renforce plus l'herbe et les feuilles. Il les faisait scintiller.
- Mesure sur deux images consécutives : 30 à 55 % de pixels qui changent en moins dans les zones vertes, sur PC comme sur téléphone.

## Maisons et portes sans pixels

- **Façades nettes** : les motifs des murs et des toits (briques, lames, tuiles, bardeaux, parquet, béton) ont des joints plus larges et lissés. Dès qu'un joint deviendrait plus fin qu'un pixel, il se fond en aplat propre au lieu de crénelage. Plus de pointillés ni d'escaliers de pixels sur les maisons, même sur téléphone.
- **Nouvelles portes** :
  - vantail mouluré avec deux panneaux en relief ;
  - vitrage à croisillons, avec reflet ;
  - bouton rond doré sur rosace ;
  - plaque de propreté en laiton.

  Ce sont de grands volumes simples et contrastés, lisibles en basse résolution.
- **Image plus nette sur téléphone** : la résolution de rendu passe de 1,25× à 1,5× sur les écrans haute densité.

## Nouveau soleil et nouvelle eau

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

## Nouveaux nuages et carte de vie / bouclier

- **Nuages entièrement redessinés** : de vrais cumulus en relief, en forme de chou-fleur (cœur de grosses boules et bourrelets en dôme). Ils ont une base plate et un éclairage en aplats doux : sommet éclatant, flancs bleutés, ventre plus sombre. Un liseré argenté apparaît à contre-jour, et les nuages lointains se fondent dans l'horizon.
- **Trois formes** : grands cumulus, petits nuages ronds et nappes étirées. Ils dérivent toujours au vent.
- **Couleurs selon l'heure** : blancs le jour, dorés et rosés au coucher du soleil, bleu nuit éclairés par la lune.
- **Carte vie / bouclier** :
  - badges hexagonaux, barres en biseau brillantes avec un reflet qui les balaie ;
  - bouclier en 4 cellules de cristal (halo bleu quand il est plein, badge grisé quand il est vide) ;
  - vie graduée tous les 10 PV, avec une traînée rouge pâle qui montre ce que le dernier coup a retiré ;
  - éclat lumineux quand on se soigne ou qu'on recharge son bouclier ;
  - orange sous 30 PV, rouge pulsé sous 15 PV.

## HUD refait et annonce TOP 1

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

## Son, interface et personnages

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

## Rendu et sensations de jeu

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

## Agence, voitures et eau

- **Sous-sol B1** : archives et local technique séparés, couloir vers le coffre, poteaux, conduites, éclairage, signalétique et garde-corps d'escalier. Les deux pièces, le scanner et la remontée au hall sont accessibles sans saut.
- **Vie des voitures** : 800 PV, affichés immédiatement dans une barre orange au-dessus du bouclier et de la vie. Tirs, explosions et chocs importants endommagent le véhicule ; une épave éjecte son conducteur et ne peut plus être conduite.
- **Vitrage** : six panneaux transparents par voiture, habitacle visible et vitres cassables sous les tirs du joueur comme des bots. La voiture de service GHOST de l'Agence utilise aussi le modèle conduisible.
- **Dans l'eau** : maintien vertical à l'arrêt ou pendant le tir, arme visible en visée et battements de jambes continus. Le crawl en déplacement et la plongée restent disponibles.

Les scripts `.github/scripts/qa-poi-coherence.cjs` et `.github/scripts/qa-vehicles-water-patrols.cjs` couvrent ces modifications : 49 contrôles ciblés, dont des déplacements au clavier, des tirs, des dégâts de collision et d'explosion, et l'affichage à 375 px. Ils complètent les autres suites de tests du projet.

L'Agence a été repensée : marbre clair (plus aucun noir), colonnes gris perle, intérieur lumineux, et deux coffres par étage (1er, 2e, 3e) en plus du hall. Les bots contourne­nt désormais les murs au lieu de s'y bloquer.

### Cohérence des lieux : Le Requin et L'Agence

- Le Requin : tête et falaise rocheuses facettées, passage libre entre les dents, villa avec 14 vraies baies transparentes et encadrements, balcon raccordé au plancher, garde-corps solides sur le balcon et le toit.
- Circulation : promenade dallée entre les accès, ponton accessible sans saut avec dix pieux latéraux ancrés, hélipad soutenu, coffre-fort intégré à un affleurement sans condamner sa porte.
- Ambiance : coin plage sablé, cascade avec source aménagée et bassin bordé de pierre. Les volumes restent stylisés pour s'intégrer au jeu existant.
- L'Agence : garde-corps de l'atrium fixés aux dalles jusqu'au toit, jardinières sur les podiums, stationnement de service et voiture à la même échelle que ses collisions, roues réorientées et faisceaux de projecteurs plus discrets le jour.
- QA dédiée : `node .github/scripts/qa-poi-coherence.cjs` (serveur local sur le port 8090, ou variable `QA_URL`) vérifie les accès au clavier, les collisions, les vitrages et les éléments de gameplay conservés.

La Plateforme flotte désormais EN PLEINE MER (l'îlot dessous a été retiré du terrain) : vraie plate-forme pétrolière avec quatre pieds géants ancrés sur les fonds marins, entretoisements en X, pont 32x24 avec garde-corps jaunes et lignes de sécurité peintes, tour de forage à croisillons, grue rouge, hélipad en porte-à-faux, torchère à flamme vivante, canot de sauvetage et passerelle vers la station de contrôle. La mini-carte a été refaite : pré-rendu 1024px avec relief ombré (lumière nord-ouest), forêts mouchetées, écume sur la ligne de rivage, empreintes de tous les bâtiments (dont les POI espions), icônes dédiées par POI (étoile, aileron, yacht, crâne, derrick), grille et échelle sur la grande carte, rose nord sur la mini-carte.

## Contenu

- Construction sur grille (bois / pierre / métal) à 5 matériaux, édition 3x3 (toit de la même texture que les murs), tir ADS, 6 raretés d'armes dont la mythique, tempête en phases, hélico de combat, planeur, véhicules, trampolines et cheminées d'air.
- Physique sur tous les objets : mobilier, coffres, caisses de munitions, largages, pads, cheminées d'air et décor des POI sont solides (murs fins infranchissables même à grande vitesse grâce aux sous-pas).
- La zone apparaît 1 min après le passage de l'hélico, bouge pour la première fois 2 min après son activation et se referme bien plus lentement ; dégâts 1, puis 2 à la moitié des joueurs, 5 au quart, 15 à 5 survivants.
- Chute libre tête en avant les mains vides (la pioche ne sort qu'après la réception) et mains accrochées aux poignées du parachute à l'ouverture.
- Passe de combat : 10 000 XP par niveau. Écran d'accueil avec le héros de la saison au centre, récompenses obtenues et pages terminées à gauche, niveau (barre segmentée), achat de niveau, Passe Premium et prochaine récompense à droite, et cinq catégories en bas (récompenses du passe, piste gratuite, piste premium, pass bonus, pass quête). Une récompense par niveau, en pages de 6 (2 gratuites : il suffit d'atteindre le niveau indiqué ; 4 premium : niveau + Passe Premium). Pages de catégorie : infos à gauche, personnage au centre, niveau et achats à droite, récompenses en bas avec pagination. Boutique quotidienne couvrant les cinq catégories (tenues, sacs à dos, pioches, planeurs, emotes), tenue de base : la Recrue.
- 50 / 100 joueurs, Solo / Duo / Escouade avec coéquipiers IA, lobby complet (boutique, passe de combat, défis, casier, paramètres, touches AZERTY/QWERTY).

## Lancer en local

```bash
python -m http.server 8000
```

Puis ouvrir http://localhost:8000. Voir [LISEZMOI.md](LISEZMOI.md) pour les commandes détaillées.

## Qualité

Le workflow GitHub Actions (`.github/workflows/qa.yml`) vérifie chaque push : lint du JS, chargement du lobby et du jeu dans un navigateur headless, absence d'erreur JS et de 404, boucle de rendu WebGL réellement instrumentée.
