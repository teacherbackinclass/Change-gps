export const STAGES = [
  { id: 'STATUS_QUO', label: 'Status Quo', verb: 'Prepare', min: 0, max: 0.2 },
  { id: 'DISRUPTION', label: 'Disruption', verb: 'Clarify', min: 0.2, max: 0.4 },
  { id: 'ADAPTATION', label: 'Adaptation', verb: 'Persist', min: 0.4, max: 0.6 },
  { id: 'ADOPTION', label: 'Adoption', verb: 'Reinforce', min: 0.6, max: 0.8 },
  { id: 'INNOVATION', label: 'Innovation', verb: 'Explore', min: 0.8, max: 1.0 },
];

const clamp01 = (v) => Math.min(1, Math.max(0, v));

export function curveY(xN, top = 60, depth = 160) {
  const x = clamp01(xN);
  return top + depth * (1 - 4 * (x - 0.5) ** 2);
}

export function adoptionCurveY(xN) {
  const x = clamp01(xN);
  return curveY(x) + 18 * Math.sin(x * Math.PI * 5) * Math.sin(x * Math.PI);
}

export function buildCurvePath(fn, W = 800, steps = 120) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const x = i / steps;
    pts.push(`${(x * W).toFixed(1)},${fn(x).toFixed(1)}`);
  }
  return pts.join(' ');
}

const ZONE_POS = { STATUS_QUO: 0.1, DISRUPTION: 0.3, ADAPTATION: 0.5, ADOPTION: 0.7, INNOVATION: 0.9 };
export function positionFromZone(zone) {
  return ZONE_POS[zone] ?? 0.5;
}

export function stageFromPosition(xN) {
  const x = clamp01(xN);
  return STAGES.find((s) => x < s.max) ?? STAGES[STAGES.length - 1];
}
