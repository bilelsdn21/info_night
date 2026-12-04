# Les Nuits de 2026

Nuit de l'Info 2026. Un monde ouvert, de nuit, entre 2006 et 2046. On y retrouve ses souvenirs du futur, et chaque lieu abrite un projet de l'équipe. Le monde entier change selon l'année où l'on choisit de vivre : blocs de 2006, ville sous la pluie, ville solaire de 2031 ou jardin de 2046. Tous les visiteurs connectés s'y croisent en direct.

```bash
npm install
npm start     # http://localhost:3000
```

| Page | Contenu |
|---|---|
| `/` | Le jeu |
| `/collection` | Tout le contenu en texte, sans JavaScript |
| `/depot` | Installer un projet dans un lieu |

Les lieux et les souvenirs sont dans `data/monde.json`. Pour l'équipe : [EQUIPE.md](EQUIPE.md).

---

## Défi « Bug dans la matrice » (à lire après l'évaluation)

**Le projet.** Le visiteur revient de 2046 et parcourt un monde reconstruit de mémoire. La mémoire se trompe, donc le monde contient des erreurs.

**Sept incohérences.** On les signale en s'approchant, avec le bouton « Signaler une anomalie » (touche F). La gardienne de nuit, près du départ, donne un indice sur la prochaine.

| | Où | Incohérence | Intention |
|---|---|---|---|
| 1 | Façade du musée | L'horloge tourne à l'envers | Le temps est le premier souvenir qui se dérègle |
| 2 | Place centrale | La plaque de la statue est datée du 30 février | Récompenser ceux qui lisent |
| 3 | Rive nord du lac | Le robot se reflète en humain | Qui se souvient, au juste ? |
| 4 | Chemin du théâtre | Une lampe répand de l'ombre | Un détail qu'on sent avant de le comprendre |
| 5 | À l'est de la place | Les feuilles mortes montent | Une saison rejouée à l'envers |
| 6 | Grande allée | Le même chat passe deux fois | Le déjà-vu, signe d'un souvenir rejoué |
| 7 | Plan, en bas à droite | Le plan montre un lieu qui n'existe pas | Se méfier aussi de l'interface |

**Le Musée.** Archibald, un hibou détective, pose six questions pour savoir si le visiteur est humain (défi « To IA or not to BE »). Deux réponses ouvrent la porte vers l'époque suivante ; la dernière reste fermée aux machines. Le musée change de monde à mesure que l'on avance, de 2006 à 2046. Des réponses courtes, précises et vécues suffisent.

**Le Nuage.** Au sud-ouest, un nuage avale le visiteur et le jette dans le **Musée 2046** (`/c/bug-dans-la-matrice/`, [code d'origine](https://github.com/chadyosman06-cyber/evolutionMuseum)). Huit archives y ont été modifiées. Après cinq années consultées, l'enquête commence. Dans une pièce, on choisit une ligne ou un détail de l'image, puis « Signaler l'incohérence ». Les salles s'ouvrent l'une après l'autre.

| Salle | Pièce | À signaler | Pourquoi |
|---|---|---|---|
| I | Soirée d'ouverture du Café | L'appareil lumineux, au centre de la photo | L'holo-ardoise date de 2038 |
| II | Portrait du fondateur | « Inchangé depuis 2019 », à la deuxième ouverture | Ses yeux, sa bague et l'horloge ont bougé |
| II | Chambre d'écho | Le registre des visites | Le badge dit « Première visite » |
| III | Biographie d'Inès Morel | Le décès ou la conférence | Morte en 2041, elle parle en 2044 |
| III | Carnet neuronal | Premier prototype : 2024 | La chronologie dit 2029 |
| IV | Livre d'or | Le message d'E. Venn | Daté de 2042, avant l'ouverture |
| IV | Plan de l'architecte | La salle VI | Le musée n'a que cinq espaces |
| IV | Dossier K-31 | « Observé » ou « Prédit » | Un dossier de 2031 décrit la visite en direct |

Les huit trouvées, l'Archive interdite s'ouvre et le Nuage s'apaise dans le monde. De là, « Tomber plus loin » mène au multivers (`/multivers`) : le jeu y copie un vrai projet de l'équipe et y glisse des anomalies.

Quand les sept sont signalées, le Bureau des anomalies révèle la huitième : le visiteur lui-même.
