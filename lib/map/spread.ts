/**
 * Companies at the same address (e.g. a hub and its residents) would draw exactly on top of
 * each other at every zoom. Give each member of such a group a pixel offset around a small
 * circle, so every logo stays visible and clickable at any zoom. Coordinates are untouched.
 */
export function overlapOffsets<T extends { id: string; lat: number; lon: number }>(
  items: T[],
  thresholdMeters = 12,
  radiusPx = 22,
): Map<string, [number, number]> {
  const out = new Map<string, [number, number]>();
  const mPerDegLat = 111_320;
  const groups: T[][] = [];
  for (const it of [...items].sort((a, b) => a.id.localeCompare(b.id))) {
    const g = groups.find((grp) => {
      const f = grp[0]!;
      const dy = (it.lat - f.lat) * mPerDegLat;
      const dx = (it.lon - f.lon) * mPerDegLat * Math.cos((f.lat * Math.PI) / 180);
      return Math.hypot(dx, dy) < thresholdMeters;
    });
    if (g) g.push(it);
    else groups.push([it]);
  }
  for (const g of groups) {
    if (g.length === 1) continue;
    g.forEach((x, i) => {
      const a = (2 * Math.PI * i) / g.length - Math.PI;
      out.set(x.id, [Math.round(radiusPx * Math.cos(a)), Math.round(radiusPx * Math.sin(a))]);
    });
  }
  return out;
}
