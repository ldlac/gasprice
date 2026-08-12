import { useEffect, useState } from "react";
import type { FuelType, Station, StationCollection } from "../types";
import { roadDistances } from "./osrm";

const STATIONS_URL = "https://regieessencequebec.ca/stations.geojson.gz";

async function fetchStations(): Promise<StationCollection> {
  const res = await fetch(STATIONS_URL);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const encoding = res.headers.get("content-encoding") ?? "";
  const isGzip = encoding.includes("gzip");

  if (!isGzip) {
    return (await res.json()) as StationCollection;
  }

  const buf = await res.arrayBuffer();
  try {
    return JSON.parse(new TextDecoder().decode(buf)) as StationCollection;
  } catch {
    const stream = new Blob([buf])
      .stream()
      .pipeThrough(new DecompressionStream("gzip"));
    return JSON.parse(await new Response(stream).text()) as StationCollection;
  }
}

export function useStations() {
  const [stations, setStations] = useState<Station[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchStations()
      .then((data) => {
        if (cancelled) return;
        setStations(data.features);
        setGeneratedAt(data.metadata.generated_at);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { stations, error, generatedAt };
}

export function parsePrice(raw: string | null): number | null {
  if (raw == null) return null;
  const n = Number.parseFloat(raw.replace(/[^\d.]/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function priceForStation(
  station: Station,
  fuel: FuelType,
): number | null {
  const p = station.properties.Prices.find(
    (p) => p.GasType === fuel && p.IsAvailable,
  );
  return p ? parsePrice(p.Price) : null;
}

export interface FuelStats {
  min: number;
  max: number;
  avg: number;
  count: number;
  cheapest: Station;
}

export function computeStats(
  stations: Station[],
  fuel: FuelType,
): FuelStats | null {
  const entries: { station: Station; price: number }[] = [];
  for (const s of stations) {
    const price = priceForStation(s, fuel);
    if (price !== null) entries.push({ station: s, price });
  }
  if (entries.length === 0) return null;
  entries.sort((a, b) => a.price - b.price);
  const total = entries.reduce((sum, e) => sum + e.price, 0);
  return {
    min: entries[0].price,
    max: entries[entries.length - 1].price,
    avg: total / entries.length,
    count: entries.length,
    cheapest: entries[0].station,
  };
}

export function toCentsPerLiter(priceCents: number): string {
  return `${priceCents.toFixed(1)}¢`;
}

export function toDollarsPerLiter(priceCents: number): string {
  return `$${(priceCents / 100).toFixed(3)}/L`;
}

export function stationCoords(station: Station): [number, number] {
  const [lng, lat] = station.geometry.coordinates
  return [lat, lng]
}

export function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371
  const toRad = (d: number) => (d * Math.PI) / 180
  const [lat1, lon1] = a
  const [lat2, lon2] = b
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}

export interface NearbyRecommendation {
  station: Station
  price: number
  distanceKm: number
  straightKm: number
  road: boolean
  localAvg: number
  deltaCents: number
}

const NEARBY_RADIUS_KM = 25
const NEARBY_POOL_MAX = 80
const WEIGHT_KM_PER_CENT = 0.5

interface Candidate {
  station: Station
  price: number
  straightKm: number
  roadKm: number | null
}

export async function recommendStation(
  stations: Station[],
  fuel: FuelType,
  userPos: [number, number],
): Promise<NearbyRecommendation | null> {
  const entries: Candidate[] = []
  for (const s of stations) {
    const price = priceForStation(s, fuel)
    if (price === null) continue
    entries.push({
      station: s,
      price,
      straightKm: haversineKm(userPos, stationCoords(s)),
      roadKm: null,
    })
  }
  if (entries.length === 0) return null

  let pool = entries.filter((e) => e.straightKm <= NEARBY_RADIUS_KM)
  if (pool.length === 0) {
    entries.sort((a, b) => a.straightKm - b.straightKm)
    pool = entries.slice(0, 20)
  } else {
    pool.sort((a, b) => a.straightKm - b.straightKm)
    if (pool.length > NEARBY_POOL_MAX) pool = pool.slice(0, NEARBY_POOL_MAX)
  }

  const road = await roadDistances(
    userPos,
    pool.map((e) => stationCoords(e.station)),
  )
  if (road) {
    for (let i = 0; i < pool.length; i++) pool[i].roadKm = road[i] ?? null
  }

  const localAvg = pool.reduce((sum, e) => sum + e.price, 0) / pool.length
  const distOf = (e: Candidate) => e.roadKm ?? e.straightKm
  const score = (e: Candidate) => distOf(e) + WEIGHT_KM_PER_CENT * (e.price - localAvg)

  let best: NearbyRecommendation | null = null
  for (const e of pool) {
    const d = distOf(e)
    if (!best) {
      best = {
        station: e.station,
        price: e.price,
        distanceKm: d,
        straightKm: e.straightKm,
        road: e.roadKm !== null,
        localAvg,
        deltaCents: e.price - localAvg,
      }
      continue
    }
    if (score(e) < best.distanceKm + WEIGHT_KM_PER_CENT * best.deltaCents) {
      best = {
        station: e.station,
        price: e.price,
        distanceKm: d,
        straightKm: e.straightKm,
        road: e.roadKm !== null,
        localAvg,
        deltaCents: e.price - localAvg,
      }
    }
  }
  return best
}

export function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`
}

export function computeBounds(stations: Station[]) {
  let minLat = Infinity;
  let minLng = Infinity;
  let maxLat = -Infinity;
  let maxLng = -Infinity;
  for (const s of stations) {
    const [lng, lat] = s.geometry.coordinates;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }
  return [
    [minLat, minLng],
    [maxLat, maxLng],
  ] as [[number, number], [number, number]];
}
