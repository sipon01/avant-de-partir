# Avant de partir

Une petite application (PWA) pour vérifier qu'on n'oublie rien avant de sortir.

- `app/` : l'application, à mettre en ligne telle quelle
- `docs/design.md` : les couleurs, tailles et règles de design

## Essayer sur l'ordinateur

```powershell
python -m http.server 8765 --directory app
```

Puis ouvrir http://localhost:8765.

## Installer sur l'iPhone

1. L'application est en ligne : https://sipon01.github.io/avant-de-partir/
   (chaque envoi sur la branche `main` la met à jour).
2. Sur l'iPhone, ouvrir cette adresse dans **Safari**.
3. Toucher **Partager**, puis **Sur l'écran d'accueil**.
4. Ouvrir l'application depuis sa nouvelle icône, **puis seulement** personnaliser les listes
   (Safari et l'application installée ne partagent pas forcément leurs données).

## Le rappel en partant (facultatif)

Une PWA ne sait pas qu'on quitte la maison. L'app **Raccourcis** de l'iPhone peut le faire :

1. **Raccourcis** → **Automatisation** → **+**
2. Choisir **Wi-Fi**, le réseau de la maison, à la **déconnexion**
3. Choisir **Exécuter immédiatement**
4. Action **Afficher la notification** : « Tu pars ? Vérifie ta liste »

Les noms exacts peuvent varier selon la version d'iOS.

## Bon à savoir

- Tout reste sur le téléphone : pas de compte, pas de serveur.
- On crée ou supprime une sortie dans **Modifier les listes**.
- En modifiant une liste, toucher un objet permet de le renommer et de noter où il est rangé.
- **Dicter des objets** : toucher le micro du clavier et dire par exemple « Courses : les sacs et la monnaie ». Ce qui a été compris s'affiche avant d'être ajouté. Si le micro manque : Réglages → Général → Clavier → Activer Dictée.
- L'accueil rappelle la dernière vérification complète faite le jour même.
- Une liste commencée et abandonnée repart de zéro après 30 minutes.
- Après une mise à jour, il faut ouvrir l'application deux fois pour voir la nouveauté.
