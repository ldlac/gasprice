# Prix de l'essence au Québec

Carte interactive des prix d'essence au Québec, construite avec React, TypeScript, Vite et Leaflet. Les données proviennent de la [Régie de l'énergie du Québec](https://regieessencequebec.ca/).

## Fonctionnalités

- Carte des ~2 470 stations avec marqueur de prix coloré selon le prix relatif (vert = avantageux, rouge = cher).
- Regroupement (clustering) des marqueurs : chaque agrégat affiche le nombre de stations et le prix moyen.
- Statistiques provinciales par carburant (Régulier, Super, Diesel) : minimum, moyenne, maximum et station la moins chère.
- Recommandation de station près de vous : parmi les stations dans un rayon de 25 km, sélectionne celle qui est la plus avantageuse en tenant compte **de la distance par la route** (via OSRM) et du prix par rapport à la moyenne locale. La distance par la route évite notamment de suggérer une station de l'autre côté du fleuve Saint-Laurent.
- Géolocalisation : bouton « ma position » qui place un repère sur la carte et affiche la recommandation dans le panneau.

## Technologies

- [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) + [Vite](https://vite.dev/)
- [Leaflet](https://leafletjs.com/) via [react-leaflet](https://react-leaflet.js.org/) et [react-leaflet-cluster](https://github.com/YUzhva/react-leaflet-cluster)
- Tuiles de fond : [OpenStreetMap](https://www.openstreetmap.org/)
- Routage : API publique d'essai [OSRM](https://project-osrm.org/) (`router.project-osrm.org`)

## Sources de données

- Stations : `https://regieessencequebec.ca/stations.geojson.gz` (GeoJSON compressé gzip, CORS ouvert).
- Le prix est en cents par litre (ex. `179.9¢`), converti en `$/L` dans l'interface.

## Installation

Prérequis : Node.js 22+ et pnpm 10.

```bash
pnpm install
pnpm dev      # serveur de développement
pnpm build    # build de production dans dist/
pnpm preview  # prévisualiser le build
pnpm lint     # oxlint
```

## Architecture

```
src/
  components/
    GasMap.tsx        # carte Leaflet, marqueurs, clustering, position utilisateur
    StatsPanel.tsx    # panneau de gauche : stats, recommandation, source
    StationPopup.tsx  # popup de détails d'une station
  lib/
    data.ts           # chargement/filtrage des données, stats, recommandation
    osrm.ts           # matrice de distances routières via l'API OSRM
    colors.ts         # échelle de couleur vert-jaune-rouge selon le prix
  types.ts            # types des données GeoJSON
```

## Logique de recommandation

1. Pool des stations dans un rayon de 25 km (droite de l'utilisateur), limité aux 80 plus proches.
2. Calcul des distances **routières** avec OSRM (service `table`); repli sur la distance à vol d'oiseau si l'API est indisponible.
3. Score = `distance routière + 0,5 × (prix − moyenne locale)`. La station avec le score minimal est recommandée, ce qui favorise une distance raisonnable tout en privilégiant les prix sous la moyenne locale.

## Remarques

- L'API de démonstration OSRM est publique et sans clé; elle peut être limitée en débit ou indisponible. Pour un déploiement de production, déployez votre propre instance (par ex. avec une carte d'Amérique du Nord) et remplacez `OSRM_BASE` dans `src/lib/osrm.ts`.
- Les données de la Régie sont mises à jour périodiquement ; l'application recharge le fichier à chaque chargement de page.
