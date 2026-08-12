import type { FuelType, Station } from "../types";
import { parsePrice, toDollarsPerLiter } from "../lib/data";

export function StationPopup({
  station,
  fuel,
}: {
  station: Station;
  fuel: FuelType;
}) {
  const { properties: p } = station;
  return (
    <div className="station-popup">
      <h3>{p.Name}</h3>
      {p.brand && p.brand !== "null" && (
        <div className="station-brand">{p.brand}</div>
      )}
      <p className="station-address">
        {p.Address}
        {p.PostalCode ? ` · ${p.PostalCode}` : ""}
      </p>
      <p className="station-region">{p.Region}</p>
      <ul className="station-prices">
        {p.Prices.filter(
          (x) => x.IsAvailable && parsePrice(x.Price) !== null,
        ).map((x) => (
          <li key={x.GasType} className={x.GasType === fuel ? "active" : ""}>
            <span>{x.GasType}</span>
            <span>{toDollarsPerLiter(parsePrice(x.Price) as number)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
