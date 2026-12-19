export const BARRIER_LABELS = {
  AWARENESS: 'Awareness', DESIRE: 'Desire', KNOWLEDGE: 'Knowledge', ABILITY: 'Ability', REINFORCEMENT: 'Reinforcement', UNKNOWN: 'No single barrier',
};
export const BRIDGES_LABELS = { ENDINGS: 'Endings', NEUTRAL_ZONE: 'Neutral Zone', NEW_BEGINNING: 'New Beginning', UNKNOWN: 'Mixed signals' };
export const ZONE_LABELS = {
  STATUS_QUO: 'Status Quo', DISRUPTION: 'Disruption', ADAPTATION: 'Adaptation', ADOPTION: 'Adoption', INNOVATION: 'Innovation', UNKNOWN: 'Mixed signals',
};
export const ROUTE_LABELS = { REGULATE_FIRST: 'Regulate first', MICRO_MOVE_ONLY: 'Micro-moves only', NORMAL: 'Ready for a normal move' };
export const ROLE_LABELS = { INDIVIDUAL: 'Individual', PEOPLE_LEADER: 'People Leader' };
export const label = (map, v) => map[v] ?? v ?? '—';
