# Musée des réussites de l'Humanité, 2006–2046

Nuit de l'Info 2026. Un musée en 3D à parcourir avec un robot : à gauche le passé, à droite les souvenirs du futur.

```bash
npm install
npm run dev     # http://localhost:3000
```

| Page | Contenu |
|---|---|
| `/` | Le musée en 3D |
| `/collection` | La même collection en texte, sans JavaScript |
| `/depot` | Déposer un défi dans l'exposition éphémère |

- **Ajouter ou corriger une œuvre :** `data/musee.json`. Une œuvre datée après 2026 est un souvenir du futur : elle a besoin de `question`, `choix` et `bonne` (numéro de la bonne réponse, à partir de 0).
- **Créer une sculpture :** une fonction dans `public/js/formes.js`, dont le nom va dans `forme`.
- **En ligne (Render) :** variables `DATABASE_URL` et `DROP_PASSWORD`.

Three.js (licence MIT) est inclus dans `public/vendor`.
