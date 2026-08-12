import { useCallback, useEffect, useMemo, useState } from "react";
import type { FuelType, Station } from "./types";
import type { NearbyRecommendation } from "./lib/data";
import { computeStats, recommendStation, useStations } from "./lib/data";
import { GasMap } from "./components/GasMap";
import { StatsPanel } from "./components/StatsPanel";
import "./App.css";

function App() {
  const { stations, error, generatedAt } = useStations();
  const [fuel, setFuel] = useState<FuelType>("Régulier");
  const [flyTo, setFlyTo] = useState<Station | null>(null);
  const [userPosition, setUserPosition] = useState<
    [number, number] | null
  >(null);
  const [geolocationError, setGeolocationError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [nearest, setNearest] = useState<NearbyRecommendation | null>(null);

  const stats = useMemo(
    () => (stations ? computeStats(stations, fuel) : null),
    [stations, fuel],
  );

  useEffect(() => {
    if (!stations || !userPosition) {
      setNearest(null);
      return;
    }
    let cancelled = false;
    recommendStation(stations, fuel, userPosition).then((r) => {
      if (!cancelled) setNearest(r);
    });
    return () => {
      cancelled = true;
    };
  }, [stations, fuel, userPosition]);

  const locateUser = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setGeolocationError(
        "La géolocalisation n'est pas supportée par ce navigateur.",
      );
      return;
    }
    setLocating(true);
    setGeolocationError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPosition([pos.coords.latitude, pos.coords.longitude]);
        setLocating(false);
      },
      (err) => {
        setGeolocationError(err.message);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }, []);

  return (
    <div className="app">
      {error && (
        <div className="error-banner">Erreur de chargement : {error}</div>
      )}
      {stations && stats ? (
        <>
          <StatsPanel
            fuel={fuel}
            onFuelChange={setFuel}
            stats={stats}
            nearest={nearest}
            userPosition={userPosition}
            locating={locating}
            geolocationError={geolocationError}
            onLocate={setFlyTo}
            onLocateUser={locateUser}
            generatedAt={generatedAt}
          />
          <GasMap
            stations={stations}
            fuel={fuel}
            stats={stats}
            flyTo={flyTo}
            userPosition={userPosition}
            onLocateUser={locateUser}
          />
        </>
      ) : (
        <div className="loading">Chargement des stations…</div>
      )}
    </div>
  );
}

export default App;
