// Merged duplicate gym listings
const gymIdAliases: Record<number, number> = {
  // Existing redirects
  162146: 158504,
  159315: 157260,
  157397: 158335,
  160227: 160896,
  158045: 160896,
  158043: 160886,

  // Costa Rica
  159662: 157371,

  // France
  161644: 161628,

  // Italy
  161359: 157888,
  161365: 157892,

  // Luxembourg
  159626: 161446,

  // Malta
  161133: 158062,

  // Mexico
  161085: 157331,
  161317: 157331,
  161326: 157332,

  // Vietnam
  160904: 157416,

  // Lithuania
  159456: 157253,

  // Moldova
  161137: 157883,

  // USA
  161821: 157942,
  161820: 157944,
  161901: 157943,

  // Canada
  162090: 158097,

  // Japan
  161596: 159602,
  161594: 159638,

  // Australia
  162149: 158646,
  162147: 158641,
};

export function resolveGymId(id: number): number {
  return gymIdAliases[id] ?? id;
}

export function isGymIdAlias(id: number): boolean {
  return resolveGymId(id) !== id;
}
