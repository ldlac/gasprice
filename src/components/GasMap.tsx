import { useEffect, useMemo } from "react";
import L from "leaflet";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import type { FuelType, Station } from "../types";
import { computeBounds, priceForStation, stationCoords } from "../lib/data";
import { priceColor } from "../lib/colors";
import { StationPopup } from "./StationPopup";

interface GasMapProps {
  stations: Station[];
  fuel: FuelType;
  stats: { min: number; max: number } | null;
  flyTo: Station | null;
  userPosition: [number, number] | null;
  onLocateUser: () => void;
}

const userIcon = L.divIcon({
  className: "",
  html: `<div class="user-marker"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

function priceIcon(price: number, min: number, max: number): L.DivIcon {
  return L.divIcon({
    className: "",
    html: `<div class="price-marker" style="--marker-color:${priceColor(price, min, max)}">${price.toFixed(1)}</div>`,
    iconSize: [44, 44],
    iconAnchor: [22, 40],
    popupAnchor: [0, -40],
    price,
  } as L.DivIconOptions & { price: number });
}

function FlyToController({ station }: { station: Station | null }) {
  const map = useMap();
  useEffect(() => {
    if (!station) return;
    const [lat, lng] = stationCoords(station);
    map.flyTo([lat, lng], 13, { duration: 1.2 });
  }, [station, map]);
  return null;
}

function FlyToUser({ position }: { position: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (!position) return;
    map.flyTo(position, 13, { duration: 1.2 });
  }, [position, map]);
  return null;
}

export function GasMap({
  stations,
  fuel,
  stats,
  flyTo,
  userPosition,
  onLocateUser,
}: GasMapProps) {
  const bounds = useMemo(() => computeBounds(stations), [stations]);

  const clusterIcon = (cluster: L.MarkerCluster) => {
    const children = cluster.getAllChildMarkers();
    const prices: number[] = [];
    for (const child of children) {
      const icon = child.options.icon as L.DivIcon | undefined;
      const price = (icon?.options as { price?: number } | undefined)?.price;
      if (typeof price === "number") prices.push(price);
    }
    const count = children.length;
    const avg =
      prices.length > 0
        ? prices.reduce((a, b) => a + b, 0) / prices.length
        : null;
    const color =
      avg !== null && stats ? priceColor(avg, stats.min, stats.max) : "#334155";
    return L.divIcon({
      className: "",
      html: `<div class="price-cluster" style="--marker-color:${color}">${count}<span>${avg !== null ? avg.toFixed(0) + "¢" : ""}</span></div>`,
      iconSize: [48, 48],
      iconAnchor: [24, 24],
    });
  };

  return (
    <MapContainer bounds={bounds} className="gas-map" scrollWheelZoom>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {stats && (
        <MarkerClusterGroup chunkedLoading iconCreateFunction={clusterIcon}>
          {stations.map((station) => {
            const price = priceForStation(station, fuel);
            if (price === null) return null;
            const icon = priceIcon(price, stats.min, stats.max);
            return (
              <Marker
                key={`${station.properties.Name}-${station.geometry.coordinates[0]}`}
                position={stationCoords(station)}
                icon={icon}
              >
                <Popup>
                  <StationPopup station={station} fuel={fuel} />
                </Popup>
              </Marker>
            );
          })}
        </MarkerClusterGroup>
      )}
      <FlyToController station={flyTo} />
      <FlyToUser position={userPosition} />
      {userPosition && (
        <Marker position={userPosition} icon={userIcon} zIndexOffset={1000}>
          <Popup>Vous êtes ici</Popup>
        </Marker>
      )}
      <div className="locate-wrap">
        <button
          type="button"
          className="locate-button"
          onClick={onLocateUser}
          aria-label="Afficher ma position"
          title="Afficher ma position"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="6" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          </svg>
        </button>
      </div>
    </MapContainer>
  );
}
