# Avant de partir : design

Une seule personne l'utilise, debout près de la porte, pressée. Tout se lit d'un coup d'œil.

## Couleurs (variables CSS dans `app/styles.css`)

| Jeton | Clair | Sombre | Usage |
|---|---|---|---|
| `--fond` | `#f3f5f4` | `#0f1512` | arrière-plan |
| `--surface` | `#ffffff` | `#19211d` | lignes et groupes |
| `--encre` | `#14201b` | `#eef3f0` | texte |
| `--discret` | `#4f5b55` | `#aab7b0` | texte secondaire |
| `--trait` | `#7d8a84` | `#6f7d76` | contours des champs et cases |
| `--separateur` | `#e2e7e4` | `#2a342f` | lignes entre éléments |
| `--accent` | `#17603f` | `#7fd3a8` | action principale, coche |
| `--sur-accent` | `#ffffff` | `#08251a` | texte posé sur l'accent |

Le vert n'a qu'un sens : « c'est fait ». L'écran « tu peux partir » en est rempli.

## Texte

Police du système. Tailles sobres, proches d'une app iPhone normale. Sur iPhone, elles suivent le réglage « Taille du texte » : c'est là qu'on agrandit si besoin.

- Titre : 1,625 rem, gras 700
- Ligne et bouton : 1 rem (17 px sur iPhone), 500 ou 600
- Texte secondaire et emplacement d'un objet : 0,875 rem

## Formes et espaces

- Espacements : 4, 8, 12, 16, 24, 32 px
- Arrondis : 10 px (champs, boutons), 12 px (groupes)
- Cible tactile : 44 px minimum, 52 px pour les lignes
- Pas d'ombres : les groupes se distinguent par la couleur de surface

## Règles

- Une seule action mise en avant par écran.
- Aucune action importante cachée derrière un geste.
- Toute suppression peut être annulée.
- Mouvement : 200 ms, `transform` et `opacity` seulement, coupé si « Réduire les animations ».
