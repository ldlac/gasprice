export function priceColor(price: number, min: number, max: number): string {
  const t = max === min ? 0.5 : (price - min) / (max - min);
  const stops: Array<[number, [number, number, number]]> = [
    [0, [22, 163, 74]],
    [0.5, [234, 179, 8]],
    [1, [220, 38, 38]],
  ];
  let low = stops[0];
  let high = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (t >= stops[i][0] && t <= stops[i + 1][0]) {
      low = stops[i];
      high = stops[i + 1];
      break;
    }
  }
  const span = high[0] - low[0] || 1;
  const f = Math.max(0, Math.min(1, (t - low[0]) / span));
  const r = Math.round(low[1][0] + (high[1][0] - low[1][0]) * f);
  const g = Math.round(low[1][1] + (high[1][1] - low[1][1]) * f);
  const b = Math.round(low[1][2] + (high[1][2] - low[1][2]) * f);
  return `rgb(${r},${g},${b})`;
}
