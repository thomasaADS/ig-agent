// "Beat me": a finished race that a friend can drive against. Rules only, without storage, so they can be tested.
import { Refused, cleanName, open } from './_core.js';
import { cleanPlace } from './_rooms.js';
import { picture, sceneOf } from './_invite.js';

export const cleanGhostCode = v => typeof v === 'string' && /^[A-HJ-NP-Za-km-z2-9]{10}$/.test(v) ? v : '';
const whole = (v, lo, hi) => { if (!Number.isInteger(v) || v < lo || v > hi) throw new Refused(400, 'bad_ghost'); return v; };
const word = v => typeof v === 'string' && /^\w{1,12}$/.test(v) ? v : '';
/* path: every half second three bytes: how far since the last one (in 20 cm), left to right, height */
export const PATH_MAX = 24000;
/** The distance comes from the signed receipt of the race, never from the page. */
export function makeGhost(secret, b) {
  const { run } = open(secret, b?.receipt, 'receipt');
  if (typeof b.path !== 'string' || b.path.length > PATH_MAX || b.path.length % 4 || !/^[\w+/]*$/.test(b.path)) throw new Refused(400, 'bad_ghost');
  const bytes = Buffer.from(b.path, 'base64'); let far = 0; for (let i = 0; i < bytes.length; i += 3) far += bytes[i] / 5;
  if (far > run.dist + 60 || far < run.dist - 60 && b.path.length < PATH_MAX - 8) throw new Refused(400, 'bad_ghost');
  if (!Array.isArray(b.up) || b.up.length !== 4) throw new Refused(400, 'bad_ghost');
  return { name: cleanName(b.name), dist: run.dist, kills: run.kills, seed: whole(b.seed, 0, 2 ** 31), place: cleanPlace(b.place), car: word(b.car), weapon: word(b.weapon), paint: whole(b.paint, 0, 20), up: b.up.map(n => whole(n, 0, 4)), sk: whole(b.sk, 1, 5), path: b.path };
}

const SAY = {
  en: ['{n} drove {d} m. Can you beat it?', 'A friend drove {d} m. Can you beat it?', 'Same road, their car next to you. Plays in the browser, nothing to install.'],
  he: ['{n}: {d} מטר. תצליח לעבור?', 'חבר נסע {d} מטר. תצליח לעבור?', 'אותו כביש, והרכב של החבר לידך. משחקים בדפדפן, בלי להתקין.'],
  ar: ['{n}: {d} متر. هل يمكنك تجاوزها؟', 'صديق قطع {d} متر. هل يمكنك تجاوزها؟', 'الطريق نفسه وسيارة صديقك بجانبك. العب في المتصفح دون تثبيت.'],
  ru: ['{n}: {d} м. Сможешь больше?', 'Друг проехал {d} м. Сможешь больше?', 'Та же дорога, и машина друга рядом. Играй в браузере без установки.'],
  es: ['{n}: {d} m. ¿Puedes superarlo?', 'Un amigo hizo {d} m. ¿Puedes superarlo?', 'La misma carretera, con su coche a tu lado. En el navegador, sin instalar nada.'],
  fr: ['{n} : {d} m. Tu peux faire mieux ?', 'Un ami a fait {d} m. Tu peux faire mieux ?', 'La même route, sa voiture à côté de toi. Dans le navigateur, rien à installer.'],
  de: ['{n}: {d} m. Schaffst du mehr?', 'Ein Freund hat {d} m geschafft. Schaffst du mehr?', 'Dieselbe Strecke, das andere Auto neben dir. Im Browser, ohne Installation.'],
  pt: ['{n}: {d} m. Consegues mais?', 'Um amigo fez {d} m. Consegues mais?', 'A mesma estrada, com o carro dele ao teu lado. No navegador, sem instalar nada.'],
};
const safe = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
/** The page behind a challenge link: a preview for the chat, then straight into the game. */
export function beatPage(site, code, ghost, l) {
  const lang = Object.hasOwn(SAY, l) ? l : 'en', say = SAY[lang], title = ghost ? say[ghost.name ? 0 : 1].replace('{n}', () => ghost.name).replace('{d}', ghost.dist.toLocaleString('en')) : 'Sunset Chase';
  const to = '/?' + new URLSearchParams({ ...(code ? { beat: code } : {}), ...(lang === 'en' ? {} : { lang }), utm_source: 'challenge' });
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><title>${safe(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<meta property="og:title" content="${safe(title)}"><meta property="og:description" content="${safe(say[2])}"><meta property="og:type" content="website"><meta property="og:site_name" content="Sunset Chase">
<meta property="og:image" content="${safe(site)}/${picture(ghost ? sceneOf({ place: ghost.place }) : '', code)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0;url=${safe(to)}"></head><body style="background:#111b24"><a style="color:#ffc02e" href="${safe(to)}">Sunset Chase</a></body></html>`;
}
