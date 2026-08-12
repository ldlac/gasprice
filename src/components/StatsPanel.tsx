import type { FuelType, Station } from "../types";
import { FUEL_TYPES } from "../types";
import type { FuelStats, NearbyRecommendation } from "../lib/data";
import {
  formatDistance,
  toCentsPerLiter,
  toDollarsPerLiter,
} from "../lib/data";

interface StatsPanelProps {
  fuel: FuelType;
  onFuelChange: (fuel: FuelType) => void;
  stats: FuelStats | null;
  nearest: NearbyRecommendation | null;
  userPosition: [number, number] | null;
  locating: boolean;
  geolocationError: string | null;
  onLocate: (station: Station) => void;
  onLocateUser: () => void;
  generatedAt: string | null;
}

export function StatsPanel({
  fuel,
  onFuelChange,
  stats,
  nearest,
  userPosition,
  locating,
  geolocationError,
  onLocate,
  onLocateUser,
  generatedAt,
}: StatsPanelProps) {
  return (
    <aside className="stats-panel">
      <header className="panel-header">
        <h1>Prix de l'essence au Québec</h1>
        <p className="subtitle">
          {generatedAt
            ? `Mise à jour ${new Date(generatedAt).toLocaleString()}`
            : "Chargement…"}
        </p>
      </header>

      <div className="fuel-tabs" role="tablist">
        {FUEL_TYPES.map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={f === fuel}
            className={f === fuel ? "active" : ""}
            onClick={() => onFuelChange(f)}
          >
            {f}
          </button>
        ))}
      </div>

      {stats && (
        <>
          <div className="stat-grid">
            <div className="stat-card cheap">
              <span className="stat-label">Moins cher</span>
              <span className="stat-value">{toCentsPerLiter(stats.min)}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Moyenne</span>
              <span className="stat-value">{toCentsPerLiter(stats.avg)}</span>
            </div>
            <div className="stat-card expensive">
              <span className="stat-label">Plus cher</span>
              <span className="stat-value">{toCentsPerLiter(stats.max)}</span>
            </div>
          </div>

          {nearest && userPosition ? (
            <div className="nearest-card">
              <span className="stat-label">
                Recommandation près de chez vous ({fuel})
              </span>
              <button
                type="button"
                className="nearest"
                onClick={() => onLocate(nearest.station)}
              >
                <span className="nearest-top">
                  <span className="nearest-dist">
                    {formatDistance(nearest.distanceKm)}
                    {nearest.road && (
                      <span className="nearest-road">par la route</span>
                    )}
                  </span>
                  <span className="nearest-price">
                    {toDollarsPerLiter(nearest.price)}
                  </span>
                </span>
                <span className="nearest-name">
                  {nearest.station.properties.Name}
                </span>
                <span className="nearest-addr">
                  {nearest.station.properties.Address} ·{" "}
                  {nearest.station.properties.Region}
                </span>
                <span
                  className={
                    nearest.deltaCents <= 0 ? "nearest-compare good" : "nearest-compare"
                  }
                >
                  {nearest.deltaCents < -0.05
                    ? `${Math.abs(nearest.deltaCents).toFixed(1)}¢ sous la moyenne locale (${toCentsPerLiter(nearest.localAvg)})`
                    : nearest.deltaCents > 0.05
                      ? `${nearest.deltaCents.toFixed(1)}¢ au-dessus de la moyenne locale (${toCentsPerLiter(nearest.localAvg)})`
                      : `Autour de la moyenne locale (${toCentsPerLiter(nearest.localAvg)})`}
                </span>
              </button>
            </div>
          ) : (
            <div className="locate-prompt">
              <button
                type="button"
                className="locate-prompt-btn"
                onClick={onLocateUser}
                disabled={locating}
              >
                {locating
                  ? "Localisation…"
                  : "Trouver une station avantageuse près de moi"}
              </button>
              {geolocationError && (
                <span className="locate-prompt-error">{geolocationError}</span>
              )}
            </div>
          )}

          <div className="cheapest-card">
            <span className="stat-label">Station la moins chère au Québec</span>
            <button
              type="button"
              className="cheapest"
              onClick={() => onLocate(stats.cheapest)}
            >
              <span className="cheapest-price">
                {toDollarsPerLiter(stats.min)}
              </span>
              <span className="cheapest-name">
                {stats.cheapest.properties.Name}
              </span>
              <span className="cheapest-addr">
                {stats.cheapest.properties.Address} ·{" "}
                {stats.cheapest.properties.Region}
              </span>
            </button>
          </div>

          <p className="reporting">
            {stats.count.toLocaleString("fr-CA")} stations signalent ce prix
          </p>
        </>
      )}

      <footer className="panel-footer">
        Source :{" "}
        <a
          href="https://regieessencequebec.ca/"
          target="_blank"
          rel="noreferrer"
        >
          Régie de l'énergie du Québec
        </a>
      </footer>
    </aside>
  );
}
