## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, use the graph before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. For a precise structural lookup, run a terse `file:line` command — `graphify def NAME`, `graphify callers NAME` / `graphify callees NAME` (add `--depth 3` for callers of callers), `graphify chain FROM TO`, `graphify importers FILE`, `graphify tests NAME`, or `graphify outline FILE`; `callers` already cross-checks with rg, so do not grep again to confirm. Use `graphify query "<question>"` for a broad question about how a feature spans files. Read raw files only for the lines these commands point to. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

## Carte Navélie (graphify)

- La carte `graphify-out/` est versionnée dans ce dépôt : elle reste disponible d'une session à l'autre.
- Elle ne couvre que le code actuel du thème (`.graphifyignore` écarte les documents de cadrage anciens et les images).
- Elle se met à jour toute seule : au démarrage de chaque session (`.claude/hooks/session-start.sh`, qui réinstalle Graphify si besoin) et à chaque message (`.claude/hooks/graph-update.sh`).
- Avant chaque commit qui modifie le thème, lancer `graphify update .` et inclure `graphify-out/` dans le commit, pour que la carte du dépôt corresponde toujours à la dernière version envoyée sur le site.

## Styles Navélie : un fichier par zone

`assets/natelis.css` (base d'origine) puis, dans cet ordre (chargés par `layout/theme.liquid` et `layout/password.liquid`) :

| Fichier | Contenu |
|---|---|
| `natelis-fondations.css` | variables, typographie, boutons, champs, grilles, règles communes |
| `natelis-entete-pied.css` | barre d'annonce, offres, en-tête, menus, recherche prédictive, tiroir panier, réassurance, pied de page |
| `natelis-accueil.css` | héros, Nos essentiels, offres, univers, bandeau d'avis, valeurs, rails, Suivez-nous |
| `natelis-catalogue.css` | collections, recherche, filtres, cartes produit, auto-promo, newsletter, pages saison |
| `natelis-fiche-produit.css` | galerie, achat, formats, rythme, orbite, provenance, avis, FAQ produit |
| `natelis-panier.css` | page panier |
| `natelis-diagnostic.css` | Ma cure |
| `natelis-pages.css` | FAQ, contact, compte, journal, conseils, histoire, légal, suivi |
| `natelis-attente.css` | page d'attente |

Règles :
- Pour une retouche, ouvrir uniquement le fichier de la zone concernée (et `natelis-fondations.css` si la règle est commune).
- Ajouter une règle à la fin du fichier de sa zone ; ne pas recréer de fichier « overrides » qui empile des corrections.
- Une même classe ne doit être stylée que dans le fichier de sa zone.

## Vérifications à l'écran (économie de tokens)

- Captures cadrées sur la zone modifiée (`clip` ou capture d'un élément), à 1x, plutôt que des pages entières.
- Une capture pleine page seulement si la demande porte sur l'ensemble de la page.
- Préférer une mesure chiffrée (position, taille, style calculé) quand elle suffit à vérifier.
