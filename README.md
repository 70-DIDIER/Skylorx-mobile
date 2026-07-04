# skylorx — Maison intelligente 🏠

Application mobile (Expo / React Native) de pilotage de maison intelligente, inspirée d'une
maquette « Smart Home IoT » et de la charte graphique verte du logo **skylorx**.

> Démo : **aucune connexion à l'API**. Toutes les données sont des *fake data* (`src/data/fake-data.ts`)
> inspirées du modèle métier du projet web `infheavy` (capteurs, actionneurs, zones, alertes, automatisations).

## Écrans

| Route | Description |
|-------|-------------|
| `/` | Connexion (logo officiel, formulaire factice) |
| `/(tabs)/home` | Dashboard : météo intérieure, consommation, capteurs, scènes, appareils favoris, alertes |
| `/(tabs)/devices` | Appareils : filtres par zone + grille d'interrupteurs |
| `/(tabs)/automations` | Scènes rapides + automatisations (interrupteurs) |
| `/(tabs)/profile` | Profil, consommation hebdo (graphe), paramètres, déconnexion |
| `/device/[id]` | Contrôle d'un appareil (on/off + intensité / température) |
| `/zone/[id]` | Détail d'une zone (climat + appareils) |
| `/alerts` | Centre d'alertes (critiques / avertissements / historique) |
| `/voice` | Assistant vocal (modal animée) |

La barre d'onglets est personnalisée (flottante) avec un bouton central « assistant vocal ».

## Démarrer

```bash
npm install
npx expo start
```

Scannez le QR code avec **Expo Go** (iOS/Android), ou lancez sur le web :

```bash
npx expo start --web
```

## Pile technique

- **Expo SDK 55** + **expo-router** (routage par fichiers, `src/app`)
- React Native 0.83 (New Architecture)
- `@expo/vector-icons` (MaterialCommunityIcons), `expo-image`, `expo-haptics`
- `react-native-reanimated` (animations), `experimental_backgroundImage` (dégradés)
- Thème clair/sombre centralisé dans `src/constants/theme.ts` (charte verte skylorx)
- État interactif des appareils/scènes/alertes via `src/store/home-store.tsx`

## Structure

```
src/
  app/                 routes (expo-router)
  components/
    home/              cartes appareil, capteur, scène, zone, alerte
    charts/            graphe en barres
    navigation/        barre d'onglets personnalisée
    ui/                primitives (Card, Icon, ScreenHeader)
  constants/theme.ts   couleurs, espacements, rayons
  data/fake-data.ts    données de démonstration
  store/home-store.tsx état global (fake)
assets/images/         logo + icônes générées
```
