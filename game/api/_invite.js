// The page behind an invitation, /r/<code>: its picture and its title show where the room plays. Rules only, so they can be tested.
import { KINDS } from '../pit.js';
import { cleanCode, hostOf } from './_rooms.js';

const WORLDS = ['coast', 'city', 'dirt', 'sea', 'air', 'ice', 'space', 'lava', 'jungle', 'neon', 'canyon', 'fleet', 'thunder', 'skyline'];
/* worlds with more than one picture; the code of the room picks one */
const MORE = { coast: 3, dirt: 2, sea: 2, air: 2, ice: 2, space: 2, lava: 2, city: 3, canyon: 2, fleet: 2, thunder: 2, skyline: 2 };
/** Where a room plays: 'nite-pit' and so on for an arena, else the world of the race. */
export function sceneOf(room) {
  const s = room.place?.street || '', own = s[0] === '~' ? s.slice(1) : '';
  if (room.open || room.mode === 'pit') { const k = room.open || own; return (KINDS.includes(k) ? k : 'land') + '-pit'; }
  return !room.place ? 'coast' : WORLDS.includes(own) ? own : 'city';
}
export const cleanScene = v => typeof v === 'string' && (WORLDS.includes(v) || v.endsWith('-pit') && KINDS.includes(v.slice(0, -4))) ? v : '';
export function picture(scene, code) {
  if (!scene) return 'og/coast-1.jpg';
  const n = MORE[scene] || 1, i = [...code].reduce((a, c) => a + c.charCodeAt(0), 0) % n;
  return `og/${scene}${i ? '-' + i : ''}.jpg`;
}

const SAY = {
  en: ['{n} is waiting for you', 'Come and play with me', 'Arena battle with friends. Tap to join, nothing to install.', 'A race against friends. Tap to join, nothing to install.'],
  he: ['{n} מחכה לך במשחק', 'בואו לשחק איתי', 'קרב זירה עם חברים. לוחצים ונכנסים, בלי להתקין.', 'מרוץ נגד חברים. לוחצים ונכנסים, בלי להתקין.'],
  ar: ['{n} بانتظارك في اللعبة', 'تعال والعب معي', 'معركة في الحلبة مع الأصدقاء. اضغط وادخل دون تثبيت.', 'سباق ضد الأصدقاء. اضغط وادخل دون تثبيت.'],
  ru: ['{n} ждёт тебя в игре', 'Давай сыграем', 'Бой на арене с друзьями. Нажми и играй, без установки.', 'Гонка с друзьями. Нажми и играй, без установки.'],
  es: ['{n} te espera en el juego', 'Ven a jugar conmigo', 'Batalla en la arena con amigos. Toca y entra, sin instalar nada.', 'Carrera contra amigos. Toca y entra, sin instalar nada.'],
  fr: ['{n} t\'attend dans le jeu', 'Viens jouer avec moi', 'Combat dans l\'arène entre amis. Touche pour entrer, rien à installer.', 'Course entre amis. Touche pour entrer, rien à installer.'],
  de: ['{n} wartet im Spiel auf dich', 'Komm, spiel mit mir', 'Arenakampf mit Freunden. Antippen und mitspielen, ohne Installation.', 'Rennen gegen Freunde. Antippen und mitspielen, ohne Installation.'],
  pt: ['{n} está à tua espera no jogo', 'Vem jogar comigo', 'Batalha na arena com amigos. Toca e entra, sem instalar nada.', 'Corrida contra amigos. Toca e entra, sem instalar nada.'],
};
const safe = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
/** text: the words of the game (lang.js); room: undefined when it is not known here, then the scene in the link counts. */
export function invitePage(site, rawCode, room, hint, l, text, now = Date.now()) {
  const code = cleanCode(rawCode), lang = Object.hasOwn(SAY, l) ? l : 'en', say = SAY[lang], scene = room ? sceneOf(room) : cleanScene(hint), pit = scene.endsWith('-pit'), kind = pit ? scene.slice(0, -4) : scene;
  const host = room && room.members?.[hostOf(room, now)]?.name, words = text[lang], where = scene === 'city' ? [room?.place?.street, room?.place?.city].filter(Boolean).join(', ') : scene ? (words[pit ? 'pit' + kind[0].toUpperCase() + kind.slice(1) : kind] || '').replace(/ \(.*\)$/, '') : '';
  const title = (host ? say[0].replace('{n}', () => host) : say[1]) + (where ? ' · ' + where : ''), img = `${site}/${picture(scene, code)}`, to = '/' + (code ? '?' + new URLSearchParams({ room: code }) : '');
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><title>${safe(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<meta property="og:title" content="${safe(title)}"><meta property="og:description" content="${safe(say[pit ? 2 : 3])}"><meta property="og:type" content="website"><meta property="og:site_name" content="Sunset Chase">
<meta property="og:image" content="${safe(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0;url=${safe(to)}"></head><body style="background:#111b24"><a style="color:#ffc02e" href="${safe(to)}">Sunset Chase</a></body></html>`;
}
