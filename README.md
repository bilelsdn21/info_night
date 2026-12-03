# Les Nuits de 2026

Nuit de l'Info 2026. Un monde ouvert, de nuit, entre 2006 et 2046. On y retrouve ses souvenirs du futur, et chaque lieu abrite un projet de l'équipe. Le monde entier change selon l'année où l'on choisit de vivre : blocs de 2006, ville sous la pluie, parc de cette nuit ou jardin de 2046. Le quartier prend l'époque du projet qui s'y installe. Tous les visiteurs connectés s'y croisent en direct.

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

**Le Nuage.** Au sud-ouest, un nuage avale le visiteur et le jette dans le multivers (`/multivers`). Le jeu y photographie un vrai projet de l'équipe, en fait une copie et y glisse des anomalies : un mot à l'envers, un chiffre changé, une image retournée. Il faut comparer les deux univers. Trois manches, de une à trois anomalies, différentes à chaque partie.

Quand les sept sont signalées, le Bureau des anomalies révèle la huitième : le visiteur lui-même.
