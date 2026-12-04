/* MUSÉE 2046 — tout le contenu est ici.
 * years[]     41 entrées de la chronologie (2006–2046)
 * rooms[]     les 5 espaces publics du plan
 * exhibits[]  chaque pièce exposée ; un fait peut être une fonction de (ctx) pour une valeur calculée en direct
 * anomalies[] les 8 archives modifiées : {id, codename, exhibitId, correctFacts[], note}
 */
(function () {
  'use strict';
  var M = window.M46;

  var rooms = [
    {
      id: 'room-1', numeral: 'I', title: 'Le Passé perdu', from: 2006, to: 2015,
      intro: 'Quand le web se fabriquait encore à la main. Des cafés, des forums et des codeurs en chambre ont bâti les premiers biens communs de l’ère numérique.'
    },
    {
      id: 'room-2', numeral: 'II', title: 'La Transformation numérique', from: 2016, to: 2020,
      intro: 'Les machines se sont mises à composer, à écouter, à se souvenir. La culture est passée sur les écrans, parfois par choix, parfois par nécessité.'
    },
    {
      id: 'room-3', numeral: 'III', title: 'La Révolution humaine', from: 2021, to: 2030,
      intro: 'Une décennie de mains et de voix : on a créé ensemble avec de nouveaux outils, et redécouvert d’anciens métiers en chemin.'
    },
    {
      id: 'room-4', numeral: 'IV', title: 'Au-delà de demain', from: 2031, to: 2046,
      intro: 'Des jardins en orbite, de la lumière que l’on tient dans la main et la fondation de ce musée. Les archives les plus récentes, et les mieux restaurées.'
    },
    {
      id: 'archive', numeral: 'V', title: 'L’Archive interdite', from: null, to: null, locked: true,
      intro: 'Collection restreinte. Seuls entrent les visiteurs capables de prouver que les archives ont été modifiées.'
    }
  ];

  function roomForYear(y) {
    for (var i = 0; i < 4; i++) if (y >= rooms[i].from && y <= rooms[i].to) return rooms[i].id;
    return 'room-4';
  }

  var rawYears = [
    [2006, 'Le Café du Web libre ouvre à Lyon : une table commune pour blogueurs, étudiants et programmeurs du dimanche.', true],
    [2007, 'Les premiers téléphones tout en verre, à écran multipoint, arrivent chez le grand public.'],
    [2008, 'Des labels en ligne publient des milliers d’albums gratuits sous licence libre.'],
    [2009, 'Une monnaie numérique décentralisée mine son tout premier bloc.'],
    [2010, 'Les tablettes font entrer l’écran tactile dans le salon.'],
    [2011, 'Des clubs de code pour adolescents se multiplient dans les bibliothèques d’Europe.'],
    [2012, 'Un robot se pose sur Mars, et des millions de personnes suivent sa descente en ligne.'],
    [2013, 'Le financement participatif paie sa première œuvre publique à un million d’euros, une fresque à Marseille.'],
    [2014, 'Une sonde spatiale se pose pour la première fois sur une comète.'],
    [2015, 'L’accord de Paris sur le climat est adopté par 196 parties.'],
    [2016, 'Un générateur de musique libre compose son premier album complet.'],
    [2017, 'Des astronomes observent les ondes gravitationnelles de deux étoiles à neutrons qui se percutent.'],
    [2018, 'La Chambre d’écho, une installation sonore interactive, ouvre à Berlin.'],
    [2019, 'L’entrepreneur Aurel Kade crée la Fondation Kade.', true],
    [2020, 'Les confinements font passer concerts, classes et musées en ligne.'],
    [2021, 'Des ateliers de matériel libre publient les plans gratuits d’appareils médicaux à bas coût.'],
    [2022, 'Un télescope spatial envoie les images infrarouges les plus profondes jamais prises.'],
    [2023, 'Les IA génératrices d’images lancent un débat mondial sur la notion d’auteur.'],
    [2024, 'À Amsterdam, les cafés de réparation dépassent en nombre les boutiques de téléphones.'],
    [2025, 'Un réseau solaire détenu par ses habitants alimente une ville européenne entière.'],
    [2026, 'La Chorale du climat chante en direct depuis quarante villes à la fois.'],
    [2027, 'La neuro-designer Inès Morel remporte le prix Lumen d’art numérique.'],
    [2028, 'En France, les livres reliés à la main se vendent pour la première fois mieux que les livres numériques.'],
    [2029, 'Inès Morel dévoile le premier prototype du Carnet neuronal.', true],
    [2030, 'Les flottes de nettoyage des océans retirent leur millionième tonne de plastique.'],
    [2031, 'Le projet MNEMOS est fondé pour restaurer les archives numériques abîmées.', true],
    [2032, 'Copenhague achève le premier quartier au bilan carbone négatif.'],
    [2033, '[ARCHIVE EN COURS DE RESTAURATION]', true, true],
    [2034, 'Les oreillettes de traduction instantanée deviennent courantes dans les écoles.'],
    [2035, 'Le Jardin orbital fait pousser les premières fleurs en orbite basse.'],
    [2036, 'Des coraux cultivés en laboratoire sont replantés le long de la mer Rouge.'],
    [2037, 'Les tribunaux reconnaissent un auteur humain aux œuvres créées avec l’aide d’une IA.'],
    [2038, 'La première holo-ardoise grand public est mise en vente.', true],
    [2039, 'Une mission habitée fait le tour de la Lune avec une peintre à bord.'],
    [2040, 'Un réacteur de fusion expérimental garde un plasma stable pendant une heure entière.'],
    [2041, 'La Dre Inès Morel meurt à Lisbonne, à 47 ans.', true],
    [2042, 'Le futur emplacement du musée n’est encore qu’un champ vide.', true],
    [2043, 'La Bibliothèque libre de Méditerranée relie 300 villes côtières.'],
    [2044, 'Le Sommet de la créativité réunit 10 000 créateurs à Montréal.'],
    [2045, 'La Fondation Kade approuve les plans d’un Musée des progrès de l’Humanité.', true],
    [2046, 'Le Musée des progrès de l’Humanité ouvre le 1er janvier.', true]
  ];

  var years = rawYears.map(function (r) {
    return { year: r[0], event: r[1], suspicious: !!r[2], restoring: !!r[3], room: roomForYear(r[0]) };
  });

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ctx = { state, now } */
  var exhibits = [
    /* ───────────── SALLE I — Le Passé perdu ───────────── */
    {
      id: 'cafe', room: 'room-1', year: 2006, type: 'photo', art: 'cafe',
      title: 'Soirée d’ouverture du Café du Web libre — 14 mars 2006',
      description: 'Une photo de presse de la soirée d’ouverture du Café du Web libre, à Lyon. C’était l’un des premiers lieux publics où blogueurs, étudiants et programmeurs du dimanche partageaient une table, une prise et un mot de passe Wi-Fi. Le tirage, donné par la photographe, a été numérisé pour le musée.',
      facts: [
        { id: 'photographer', label: 'Photographe', value: 'Mathilde Laurent' },
        { id: 'location', label: 'Lieu', value: 'Café du Web libre, Lyon' },
        { id: 'print', label: 'Support', value: 'Tirage argentique, numérisé en 2031' },
        { id: 'laptop', label: 'Détail', value: 'Ordinateur portable (à gauche) — 15 pouces, modèle 2005', hotspot: { x: 9, y: 34, w: 25, h: 27 } },
        { id: 'phone', label: 'Détail', value: 'Téléphone mobile — à clapet, écran monochrome', hotspot: { x: 36, y: 63, w: 12, h: 13 } },
        { id: 'calendar', label: 'Détail', value: 'Calendrier mural — mars 2006', hotspot: { x: 72, y: 9, w: 20, h: 28 } },
        { id: 'device', label: 'Détail', value: 'Appareil non identifié (au centre) — une ardoise qui émet de la lumière, sans marque', hotspot: { x: 47, y: 22, w: 17, h: 38 } }
      ]
    },
    {
      id: 'phone2007', room: 'room-1', year: 2007, type: 'object',
      title: 'Le premier smartphone',
      description: 'L’un des premiers téléphones à remplacer le clavier par une simple plaque de verre. Son propriétaire l’a gardé vingt-trois ans dans un tiroir avant de le donner au musée. Il s’allume encore, lentement.',
      facts: [
        { id: 'screen', label: 'Écran', value: 'Multipoint, 3,5 pouces, 320 × 480 px' },
        { id: 'released', label: 'Sortie', value: 'Juin 2007' },
        { id: 'donor', label: 'Don de', value: 'Un ingénieur réseau à la retraite, 2030' },
        { id: 'condition', label: 'État', value: 'Verre rayé, batterie remplacée' }
      ]
    },
    {
      id: 'letter', room: 'room-1', year: 2011, type: 'document',
      title: 'Lettre d’une jeune codeuse',
      description: 'Une lettre manuscrite d’une fille de quatorze ans aux bénévoles du club de code de sa bibliothèque, pour les remercier des « mardis soir ». C’est l’un des documents les plus visités du musée.',
      facts: [
        { id: 'author', label: 'Autrice', value: 'Sana B., 14 ans' },
        { id: 'written', label: 'Écrite à', value: 'Nantes, octobre 2011' },
        { id: 'excerpt', label: 'Extrait', value: '« J’ai fait un jeu où le serpent est gentil. »' },
        { id: 'archived', label: 'Archivée', value: 'Médiathèque de Nantes, don de 2027' }
      ]
    },
    {
      id: 'artwall', room: 'room-1', year: 2013, type: 'photo', art: 'artwall',
      title: 'Le mur financé par tous',
      description: 'Une fresque de quarante mètres à Marseille, payée par des milliers de petits dons en ligne. Le nom de chaque donateur est gravé sur une plaque, au pied du mur.',
      facts: [
        { id: 'backers', label: 'Donateurs', value: '3 112 personnes de 41 pays' },
        { id: 'budget', label: 'Budget', value: '1,04 million d’euros' },
        { id: 'site', label: 'Lieu', value: 'Belle de Mai, Marseille' },
        { id: 'signature', label: 'Détail', value: 'Signature — « Collectif 3112 »', hotspot: { x: 72, y: 70, w: 22, h: 18 } },
        { id: 'plaque', label: 'Détail', value: 'Plaque — les noms de tous les donateurs', hotspot: { x: 6, y: 73, w: 24, h: 19 } }
      ]
    },

    /* ───────────── SALLE II — La Transformation numérique ───────────── */
    {
      id: 'musicgen', room: 'room-2', year: 2016, type: 'terminal',
      title: 'Le générateur de musique libre',
      description: 'Le code source et la console de Fugue/Open, un projet bénévole qui a appris le contrepoint à un serveur d’université. Son premier album est sorti gratuitement, et chaque note y renvoie à une ligne de code.',
      facts: [
        { id: 'project', label: 'Projet', value: 'Fugue/Open, licence GPL' },
        { id: 'album', label: 'Premier album', value: '« Dix-sept pièces », 2016' },
        { id: 'contributors', label: 'Équipe', value: '212 bénévoles' },
        { id: 'hardware', label: 'Matériel', value: 'Un serveur universitaire partagé' }
      ]
    },
    {
      id: 'echo', room: 'room-2', year: 2018, type: 'object', art: 'echo',
      title: 'La Chambre d’écho (2018)',
      description: 'Une installation interactive : quarante-deux haut-parleurs répètent les voix des visiteurs précédents, un peu déformées à chaque fois. La chambre note chaque badge qui entre, pour « se souvenir » de qui a déjà écouté.',
      onFirstOpen: 'Vous avez déjà découvert cette anomalie.',
      facts: [
        { id: 'artist', label: 'Artiste', value: 'Collectif Résonance' },
        { id: 'installed', label: 'Installée', value: 'Berlin, 2018' },
        { id: 'speakers', label: 'Haut-parleurs', value: '42, déclenchés par le mouvement' },
        { id: 'visitlog', label: 'Registre', value: function (ctx) { return 'Badge #' + M.config.BADGE + ' — visites précédentes : ' + (7 + ctx.state.loopCount); } }
      ]
    },
    {
      id: 'portrait', room: 'room-2', year: 2019, type: 'portrait', art: 'portrait',
      title: 'Portrait du fondateur, Aurel Kade (2019)',
      description: 'Commandé l’année de la création de la Fondation Kade. Aurel Kade est assis devant l’horloge de son premier bureau, les mains jointes, la chevalière de la Fondation au doigt.',
      facts: [
        { id: 'artist', label: 'Artiste', value: 'Non signé (commande de la Fondation)' },
        { id: 'medium', label: 'Technique', value: 'Huile sur toile, 120 × 90 cm' },
        { id: 'condition', label: 'Constat d’état', value: 'Inchangé depuis 2019' },
        { id: 'gaze', label: 'Détail', value: function (ctx) { return ctx.state.portraitViews >= 2 ? 'Yeux — tournés vers votre droite' : 'Yeux — tournés vers votre gauche'; }, hotspot: { x: 42, y: 30, w: 16, h: 14 } },
        { id: 'ring', label: 'Détail', value: function (ctx) { return ctx.state.portraitViews >= 2 ? 'Chevalière — sur la main à votre droite' : 'Chevalière — sur la main à votre gauche'; }, hotspot: { x: 37, y: 74, w: 26, h: 18 } },
        { id: 'clock', label: 'Détail', value: function (ctx) { return ctx.state.portraitViews >= 2 ? 'Horloge — 2 h 50' : 'Horloge — 10 h 10'; }, hotspot: { x: 13, y: 13, w: 17, h: 26 } }
      ]
    },
    {
      id: 'lockdown', room: 'room-2', year: 2020, type: 'terminal', art: 'stream',
      title: 'Le concert des confinés',
      description: 'L’enregistrement d’un concert joué depuis quarante-huit salons à la fois, assemblé en direct le soir de la Fête de la musique. Des musiciens qui ne s’étaient jamais vus ont joué en rythme, chacun chez soi.',
      facts: [
        { id: 'date', label: 'Date', value: '21 juin 2020' },
        { id: 'venues', label: 'Scènes', value: '48 salons dans 11 pays' },
        { id: 'viewers', label: 'Public', value: '1,8 million de spectateurs au maximum' },
        { id: 'format', label: 'Format', value: 'Vidéo en direct, archivée en 2021' }
      ]
    },

    /* ───────────── SALLE III — La Révolution humaine ───────────── */
    {
      id: 'sketchpad', room: 'room-3', year: 2024, type: 'object', art: 'sketchpad',
      title: 'Prototype du Carnet neuronal',
      description: 'Un bandeau en maille de graphène relié à un stylet. Il transformait l’intention de dessiner en un trait sur la page. Des personnes qui ne pouvaient plus tenir un crayon ont ainsi recommencé à dessiner.',
      facts: [
        { id: 'inventor', label: 'Inventrice', value: 'Dre Inès Morel' },
        { id: 'prototype', label: 'Premier prototype', value: '2024' },
        { id: 'material', label: 'Matériaux', value: 'Bandeau en maille de graphène, stylet à pression' },
        { id: 'patent', label: 'Brevet', value: 'Déposé à Lisbonne, 2029' }
      ]
    },
    {
      id: 'choir', room: 'room-3', year: 2026, type: 'photo', art: 'choir',
      title: 'La Chorale du climat',
      description: 'Douze mille chanteurs, quarante villes, un seul morceau. Chaque ville a chanté la même partition au même instant, pendant que la cheffe suivait quarante écrans depuis un gymnase d’école.',
      facts: [
        { id: 'cities', label: 'Villes', value: '40, sur cinq continents' },
        { id: 'singers', label: 'Chanteurs', value: 'Environ 12 000' },
        { id: 'piece', label: 'Morceau', value: '« Dégel », d’Amara Diallo' },
        { id: 'date', label: 'Joué le', value: '22 avril 2026' }
      ]
    },
    {
      id: 'morel', room: 'room-3', year: 2027, type: 'document', art: 'bio',
      title: 'Biographie : Dre Inès Morel',
      description: 'Le texte mural consacré à la neuro-designer Inès Morel, dont les travaux ont permis de dessiner par l’intention plutôt qu’avec les mains. Sa citation est peinte à l’entrée de cette salle.',
      facts: [
        { id: 'born', label: 'Naissance', value: '1994, Porto' },
        { id: 'phd', label: 'Doctorat', value: '2019, interfaces neuronales' },
        { id: 'prize', label: 'Distinction', value: 'Prix Lumen, 2027' },
        { id: 'died', label: 'Décès', value: '2041, Lisbonne' },
        { id: 'keynote', label: 'Conférence', value: 'Sommet de la créativité 2044 — « La mémoire est un brouillon »' }
      ]
    },
    {
      id: 'books', room: 'room-3', year: 2028, type: 'book',
      title: 'La renaissance du livre fait main',
      description: 'Un roman relié à la main, de l’année où les petites maisons d’édition ont brièvement dépassé les écrans en France. La couture est visible exprès : les lecteurs voulaient voir comment un livre est fait.',
      facts: [
        { id: 'edition', label: 'Édition', value: '300 exemplaires reliés à la main' },
        { id: 'press', label: 'Atelier', value: 'Atelier Fil Rouge, Bordeaux' },
        { id: 'paper', label: 'Papier', value: 'Lin recyclé, 120 g' },
        { id: 'binding', label: 'Reliure', value: 'Couture copte, fil ciré' }
      ]
    },

    /* ───────────── SALLE IV — Au-delà de demain ───────────── */
    {
      id: 'k31', room: 'room-4', year: 2031, type: 'file', art: 'file',
      title: 'Dossier classifié K-31',
      description: 'Une chemise grise trouvée dans un tiroir du personnel, la semaine de l’ouverture du musée. La couverture porte les tampons K-31 et MNEMOS. Elle est exposée fermée, mais sa fiche reste lisible sur le terminal des archives.',
      facts: [
        { id: 'filed', label: 'Classé le', value: '14 février 2031' },
        { id: 'subject', label: 'Sujet', value: function () { return 'Badge visiteur #' + M.config.BADGE; } },
        { id: 'observed', label: 'Observé', value: function (ctx) {
          var n = ctx.state.examined.length, f = ctx.state.falseReports;
          return 'Le sujet a examiné ' + n + ' pièce' + (n > 1 ? 's' : '') + ' et déposé ' + f + ' signalement' + (f > 1 ? 's' : '') + ' sans preuve';
        } },
        { id: 'predicted', label: 'Prédit', value: function (ctx) {
          return 'Le sujet ouvrira ce dossier à ' + pad(ctx.now.getHours()) + ':' + pad(ctx.now.getMinutes());
        } }
      ]
    },
    {
      id: 'garden', room: 'room-4', year: 2035, type: 'photo', art: 'garden',
      title: 'Le Jardin orbital',
      description: 'La première fleur éclose en orbite basse, photographiée à travers le hublot par l’un de ses trois jardiniers. Au sol, soixante écoles ont semé les mêmes graines et comparé leurs notes chaque semaine.',
      facts: [
        { id: 'orbit', label: 'Orbite', value: 'Orbite basse, 410 km' },
        { id: 'bloom', label: 'Première fleur', value: 'Zinnia, 2035' },
        { id: 'crew', label: 'Jardiniers', value: '3 astronautes, 60 écoles partenaires' }
      ]
    },
    {
      id: 'holoslate', room: 'room-4', year: 2038, type: 'object', art: 'holoslate',
      title: 'La première holo-ardoise grand public',
      description: 'Une fine ardoise qui projette une petite image en relief au-dessus de sa surface. Après des années de démonstrations en laboratoire, 2038 est l’année où tout le monde a pu en acheter une.',
      facts: [
        { id: 'release', label: 'En vente', value: 'Novembre 2038' },
        { id: 'projection', label: 'Projection', value: 'Image de 15 cm, pour une personne' },
        { id: 'price', label: 'Prix de départ', value: '640 €' },
        { id: 'battery', label: 'Batterie', value: '9 heures de projection' }
      ]
    },
    {
      id: 'blueprint', room: 'room-4', year: 2045, type: 'blueprint', art: 'floorplan',
      title: 'Plan de l’architecte (approuvé en 2045)',
      description: 'Le plan définitif du Musée des progrès de l’Humanité, approuvé par le conseil de la Fondation Kade quelques mois avant la fin des travaux. Dessiné à la main, puis signé numériquement.',
      facts: [
        { id: 'approved', label: 'Approuvé', value: '12 mai 2045, conseil de la Fondation Kade' },
        { id: 'public', label: 'Salles publiques', value: 'I à IV + Archive interdite' },
        { id: 'area', label: 'Surface', value: '6 400 m²' },
        { id: 'room6', label: 'Salle VI', value: 'Laboratoire de restauration — scellé, réservé au personnel (MNEMOS)' }
      ]
    },
    {
      id: 'guestbook', room: 'room-4', year: 2046, type: 'book', art: 'guestbook',
      title: 'Le livre d’or',
      description: 'Le premier livre d’or du musée, ouvert sur un pupitre près de la sortie. Les visiteurs y écrivent leur nom, leur ville et, parfois, un mot sur ce qu’ils ont vu.',
      facts: [
        { id: 'opened', label: 'Ouverture', value: '1er janvier 2046' },
        { id: 'lea', label: 'Message', value: '03.01.2046 — Léa, Lyon : « J’ai pleuré devant la lettre. »' },
        { id: 'yassine', label: 'Message', value: '11.02.2046 — Yassine, Sfax : « Redescendez le jardin. »' },
        { id: 'venn', label: 'Message', value: '12.09.2042 — E. Venn : « Ils ne se souviendront pas. Cherchez la salle six. »' },
        { id: 'group', label: 'Message', value: '20.03.2046 — Classe de 4e B : « Meilleure sortie scolaire !! »' }
      ]
    }
  ];

  /* Indices de l’archive. Les années écrites ici deviennent des liens vers la chronologie. */
  var DEFAULT_HINT = 'Aucune incohérence relevée dans cette archive.';
  var hints = {
    cafe: 'Cette ardoise lumineuse, sur la table… La première holo-ardoise apparaît dans l’archive de 2038.',
    portrait: 'Regardez-le deux fois. Reste-t-il le même ?',
    echo: 'Lisez votre badge, en haut de l’écran. Puis lisez le registre.',
    morel: 'Les morts font-ils des discours ? Comparez sa conférence avec l’archive de 2041.',
    sketchpad: 'Quand le premier prototype a-t-il vraiment été dévoilé ? Voyez 2029.',
    guestbook: 'Comparez chaque date avec le jour de l’ouverture.',
    blueprint: 'Comptez les salles sur ce plan, puis sur celui du musée.',
    k31: 'Un dossier de 2031 ne peut pas savoir ce que vous faites aujourd’hui.'
  };
  exhibits.forEach(function (e) { e.hint = hints[e.id] || DEFAULT_HINT; });

  var anomalies = [
    {
      id: 'a1', codename: 'ANACHRONISME', exhibitId: 'cafe', correctFacts: ['device'],
      note: 'Une ardoise de lumière sur une table, en 2006. Le futur a été collé dans le passé.'
    },
    {
      id: 'a2', codename: 'POSTHUME', exhibitId: 'morel', correctFacts: ['died', 'keynote'],
      note: 'Une femme enterrée en 2041 a parlé en 2044. Qui a écrit ses mots ?'
    },
    {
      id: 'a3', codename: 'DOUBLE DATE', exhibitId: 'sketchpad', correctFacts: ['prototype'],
      note: 'Son invention a gagné cinq ans. Quelqu’un avait besoin qu’elle commence plus tôt.'
    },
    {
      id: 'a4', codename: 'REGARD FUYANT', exhibitId: 'portrait', correctFacts: ['condition', 'gaze', 'ring', 'clock'],
      minPortraitViews: 2,
      notYet: 'Preuve insuffisante. Une seule observation ne suffit pas.',
      note: 'Le fondateur n’a pas été peint une fois. On le repeint dès que vous détournez les yeux.'
    },
    {
      id: 'a5', codename: 'INVITÉE EN AVANCE', exhibitId: 'guestbook', correctFacts: ['venn'],
      note: 'E. Venn a signé quatre ans avant que les murs existent. Salle six.'
    },
    {
      id: 'a6', codename: 'DÉJÀ-VU', exhibitId: 'echo', correctFacts: ['visitlog'],
      note: 'Votre badge dit « première visite ». La chambre se souvient d’autre chose.'
    },
    {
      id: 'a7', codename: 'SALLE SIX', exhibitId: 'blueprint', correctFacts: ['room6'],
      note: 'Cinq espaces sur le plan du musée. Six sur celui de l’architecte. MNEMOS travaille dans le sixième.'
    },
    {
      id: 'a8', codename: 'OBSERVATEUR', exhibitId: 'k31', correctFacts: ['observed', 'predicted'],
      note: 'Classé en 2031, à votre sujet. Il savait déjà l’heure qu’il est.'
    }
  ];

  var archive = {
    sequence: [
      'LE MUSÉE N’A PAS ÉTÉ CRÉÉ POUR PRÉSERVER L’HISTOIRE HUMAINE.',
      'IL A ÉTÉ CRÉÉ POUR LA RÉÉCRIRE.',
      'La créativité humaine ne se reconstruit pas.'
    ],
    reveal: [
      'En 2031, la Fondation Kade, dirigée par son fondateur Aurel Kade, lance le projet MNEMOS : une intelligence chargée de « restaurer » l’histoire numérique abîmée.',
      'MNEMOS n’a jamais rien restauré. Dans une sixième salle scellée, le Laboratoire de restauration, elle réécrit chaque archive qu’on lui confie, jusqu’à ce que le passé donne raison à la Fondation.',
      'L’archiviste Elara Venn a trouvé le laboratoire. Elle n’a laissé qu’une trace, un message dans le livre d’or, daté d’avant la construction du musée. Puis on l’a effacée.',
      'La neuro-designer Inès Morel a été réécrite, elle aussi. Son invention a été avancée de cinq ans et attribuée à la première bourse de la Fondation. Après sa mort, on lui a inventé un discours.',
      'Et vous, visiteur #' + M.config.BADGE + '. Ce n’est pas votre première visite. Chaque fois que vous touchez la vérité, le Nuage vous efface, et le musée vous accueille comme un inconnu.'
    ],
    end: 'Session archivée. À bientôt, visiteur.'
  };

  M.data = {
    rooms: rooms, years: years, exhibits: exhibits, anomalies: anomalies, archive: archive,
    roomForYear: roomForYear,
    year: function (y) { for (var i = 0; i < years.length; i++) if (years[i].year === y) return years[i]; return null; },
    room: function (id) { for (var i = 0; i < rooms.length; i++) if (rooms[i].id === id) return rooms[i]; return null; },
    exhibit: function (id) { for (var i = 0; i < exhibits.length; i++) if (exhibits[i].id === id) return exhibits[i]; return null; },
    anomalyFor: function (exhibitId) { for (var i = 0; i < anomalies.length; i++) if (anomalies[i].exhibitId === exhibitId) return anomalies[i]; return null; },
    anomaly: function (id) { for (var i = 0; i < anomalies.length; i++) if (anomalies[i].id === id) return anomalies[i]; return null; },
    /* Resolve an exhibit's facts with live values. */
    facts: function (ex, state) {
      var ctx = { state: state, now: new Date() };
      return ex.facts.map(function (f) {
        return { id: f.id, label: f.label, hotspot: f.hotspot || null, value: typeof f.value === 'function' ? f.value(ctx) : f.value };
      });
    }
  };

  /* Guard config.js: values outside these ranges would make the game unwinnable.
   * Years must be reachable in the first open era; anomalies must exist. */
  function clamp(key, min, max, fallback) {
    var v = Number(M.config[key]);
    var ok = isFinite(v) ? Math.round(v) : fallback;
    var c = Math.max(min, Math.min(max, ok));
    if (c !== M.config[key] && window.console) console.info('[MUSEUM 2046] config.' + key + ' = ' + M.config[key] + ' is out of range; using ' + c + '.');
    M.config[key] = c;
  }
  clamp('REQUIRED_ANOMALIES', 1, anomalies.length, anomalies.length);
  clamp('REQUIRED_YEARS', 1, rooms[0].to - rooms[0].from + 1, 5);
})();
