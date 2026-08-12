export interface StationPrice {
  GasType: string;
  Price: string | null;
  IsAvailable: boolean;
}

export interface StationProperties {
  Name: string;
  brand: string;
  Status: string;
  Address: string;
  PostalCode: string;
  Region: string;
  Prices: StationPrice[];
}

export interface Station {
  type: "Feature";
  geometry: { type: "Point"; coordinates: [number, number] };
  properties: StationProperties;
}

export interface StationCollection {
  type: "FeatureCollection";
  features: Station[];
  metadata: { generated_at: string; total_stations: number };
}

export const FUEL_TYPES = ["Régulier", "Super", "Diesel"] as const;
export type FuelType = (typeof FUEL_TYPES)[number];
