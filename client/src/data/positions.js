export const BASKETBALL_POSITIONS = [
  { value: 'Point Guard (PG)', shortLabel: 'PG' },
  { value: 'Shooting Guard (SG)', shortLabel: 'SG' },
  { value: 'Small Forward (SF)', shortLabel: 'SF' },
  { value: 'Power Forward (PF)', shortLabel: 'PF' },
  { value: 'Center (C)', shortLabel: 'C' },
];

export function sameEmail(a, b) {
  return Boolean(a && b && a.toLowerCase() === b.toLowerCase());
}
