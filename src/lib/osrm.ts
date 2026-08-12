const OSRM_BASE = "https://router.project-osrm.org"
const CHUNK_SIZE = 40

async function fetchTable(
  user: [number, number],
  coords: [number, number][],
): Promise<number[]> {
  const locs = [
    `${user[1]},${user[0]}`,
    ...coords.map((c) => `${c[1]},${c[0]}`),
  ].join(";")
  const res = await fetch(
    `${OSRM_BASE}/table/v1/driving/${locs}?annotations=distance`,
  )
  if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`)
  const data: { code: string; distances: number[][] } = await res.json()
  if (data.code !== "Ok") throw new Error(`OSRM ${data.code}`)
  return data.distances[0].slice(1)
}

export async function roadDistances(
  user: [number, number],
  coords: [number, number][],
): Promise<(number | null)[] | null> {
  const out: (number | null)[] = []
  try {
    for (let i = 0; i < coords.length; i += CHUNK_SIZE) {
      const chunk = coords.slice(i, i + CHUNK_SIZE)
      const row = await fetchTable(user, chunk)
      for (const d of row) out.push(Number.isFinite(d) ? d : null)
    }
    return out
  } catch {
    return null
  }
}
