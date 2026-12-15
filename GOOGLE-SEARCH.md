# Google Search — configuration

Personne ne peut garantir la 1ʳᵉ place Google. Ce repo a le pack technique SEO (meta, schema, sitemap, robots). Voici comment **déclarer le site** à Google.

## 1. Google Search Console

1. Ouvre https://search.google.com/search-console
2. **Ajouter une propriété** → URL du préfixe : `https://mahery-rakotomalala.vercel.app`
3. Vérifie la propriété (recommandé) :
   - **Balise HTML** : Google te donne un code `content="…"`  
     Colle-le dans `index.html` :
     ```html
     <meta name="google-site-verification" content="COLLER_ICI" />
     ```
   - Ou **fichier HTML** : dépose le fichier `.html` dans `public/`
4. Après déploiement Vercel, clique **Valider**

## 2. Soumettre le sitemap

Dans Search Console → **Sitemaps** → ajoute :

```
https://mahery-rakotomalala.vercel.app/sitemap.xml
```

## 3. Demander l’indexation

1. Search Console → **Inspection d’URL**
2. Colle `https://mahery-rakotomalala.vercel.app/`
3. **Demander une indexation**

## 4. Tests utiles

- Résultats enrichis : https://search.google.com/test/rich-results
- Mobile : https://search.google.com/test/mobile-friendly
- Aperçu social : https://www.opengraph.xyz/url?site=https://mahery-rakotomalala.vercel.app/

## 5. Requêtes cibles (exemples)

- `Mahery Rakotomalala`
- `développeur front-end Madagascar`
- `développeur React TypeScript IA Madagascar`

Le nom complet doit apparaître en premier après indexation (requête de marque). Les requêtes génériques demandent du contenu, des backlinks et du temps.
