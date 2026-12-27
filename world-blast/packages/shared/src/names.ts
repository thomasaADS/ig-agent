/** Default soldier names (original, humorous) and bot commander names. */
export const SOLDIER_NAMES = [
  'Sgt. Biscuit', 'Pickles', 'Major Oops', 'Turbo', 'Waffles', 'Cpt. Crumb', 'Noodle', 'Boomer', 'Private Snack', 'Fuzz',
  'Dynamo', 'Gen. Mayhem', 'Tofu', 'Rocket', 'Lt. Giggles', 'Mochi', 'Bonkers', 'Sprocket', 'Cpl. Clumsy', 'Zigzag',
  'Pepper', 'Doodle', 'Tank', 'Wobble', 'Nacho', 'Maj. Disaster', 'Socks', 'Bubbles', 'Hotfix', 'Scout', 'Ziggy', 'Goober',
];
export const BOT_NAMES = [
  'Commander Clank', 'Baroness Boom', 'Colonel Calc', 'Iron Pickle', 'Madame Mortar', 'Captain Circuit', 'Dr. Debris',
  'General Gizmo', 'Agent Arc', 'Lady Launch', 'Marshal Muffin', 'Uncle Fuse',
];
export const cleanName = (s: unknown, max = 18, fallback = 'Commander'): string => {
  const v = String(s ?? '')
    .replace(/[\p{C}<>]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(v).slice(0, max).join('') || fallback;
};
