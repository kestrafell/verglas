// VERGLAS. Copyright (C) 2026 Kestrafell. SPDX-License-Identifier: GPL-3.0-or-later. Voir LISEZMOI.txt
// node site.js [adresse] : prépare le dossier site/ à déposer, avec une image d'aperçu par plaque du jour et par niveau
// Demande Playwright et Chromium. À relancer dès que les plaques, les niveaux ou les dessins changent
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const HOME = process.argv[2] || 'https://kestrafell.github.io/verglas/', OUT = path.join(__dirname, 'docs'), DAYS = 371, LEVELS = 30, ONLY = process.argv[3] && process.argv[3].split(',');
const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const tags = (title, text, url, img) => `<meta property="og:type" content="website"><meta property="og:site_name" content="VERGLAS"><meta property="og:locale" content="fr_FR"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(text)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${img}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`;
const TEXT = 'Casse la plaque, fais tomber les ennemis et garde le plus de sol possible. Touche pour jouer.';
const door = (title, dir) => `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
${tags(title, TEXT, HOME+dir+'/', HOME+dir+'/apercu.jpg')}
<script>location.replace('../../'+location.hash)</script></head><body><p><a href="../../">Jouer à VERGLAS</a></p></body></html>
`;
// dessine une plaque pendant une belle casse, avec le titre à gauche ; s'exécute dans la page du jeu
const paint = ([kind, n]) => {
  const pic = document.createElement('canvas'), i = kind === 'j' ? DAY : n-1; pic.width = 1200; pic.height = 630; if (kind === 'j') loadDay(n);
  const opened = () => { const q = SIM.make(i, DAYPACE); for (let t = 0; t < 360 && !q.e.length; t++) SIM.step(q, 1/120); for (let t = 0; t < 30; t++) SIM.step(q, 1/120); q.ev = []; return q; };
  const roll = (l, end) => { const q = opened(), down = []; const a = SIM.cut(q, ...l); if (a.why || a.mode === 'score') return null; for (let t = 0; t < end; t++) { SIM.step(q, 1/120); for (const e of q.ev) if (e.k === 'drop' || e.k === 'fall') down.push([e, (end-t)/120]); q.ev = []; } return { q, a, down }; };
  let r = 97+n*131+(kind === 'n' ? 7 : 0), best = null, bv = -1; const R = () => (r = r*16807%2147483647)/2147483647; R(); R();
  for (let t = 0; t < 90; t++) { const a = R()*Math.PI, x = 12+R()*76, y = 18+R()*114, l = [x, y, x+Math.cos(a)*30, y+Math.sin(a)*30], o = roll(l, 74); if (!o || o.q.state === 'lost') continue; const v = o.down.filter(([e]) => e.k === 'fall' && e.what !== 'pillar' && e.what !== 'magnet').length*2+Math.min(.16, o.a.frac)*8; if (v > bv) { bv = v; best = o; } }
  s = best ? best.q : opened(); drag = gh = threat = null; shake = heat = zoom = flash = chips = combo = 0; fx = []; falling = []; trail = []; rings = []; veins = []; pops = []; decals = []; ghosts = []; rope = []; glow = []; calm = true;
  if (best) for (const [e, t] of best.down) falling.push(e.k === 'drop' ? { poly: e.q.poly, t: t*.7, nx: e.q.nx, ny: e.q.ny } : { o: { ...e.o }, what: e.what, t: t*.6 });
  for (const f of falling) if (f.poly) for (let j = 0; j < 50; j++) { const a = f.poly[j%f.poly.length], b = f.poly[(j+1)%f.poly.length], u = (j*.618)%1, z = (j*.377)%1; fx.push({ x: a[0]+(b[0]-a[0])*u-f.nx*z*16, y: a[1]+(b[1]-a[1])*u-f.ny*z*16, r: .6+(j%5)*.4, a: j, t: .5, col: ['#fff', '#8ff0dc', '#ffc52e'][j%3] }); }
  W = 600; H = 315; dpr = 2; k = 1.92; ox = 452-50*k; oy = 152-75*k; lean = [s.tx || 0, s.ty || 0]; g = pic.getContext('2d'); draw();
  g.setTransform(2, 0, 0, 2, 0, 0); g.globalAlpha = 1; g.setLineDash([]); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = INK; g.beginPath(); g.moveTo(0, 0); g.lineTo(338, 0); g.lineTo(306, H); g.lineTo(0, H); g.fill();
  const put = (t, y, z, col, max = 270, x = 28) => { do g.font = `700 ${z}px "Chakra Petch",sans-serif`; while (g.measureText(t).width > max && --z > 9); g.fillStyle = col; g.fillText(t, x, y); };
  put('VERGLAS', 78, 58, '#ffc52e'); if (kind === 'j') { put('Plaque du', 128, 27, '#fff'); put(new Date(2026, 11, 27+n).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }).replace(/^1 /, '1er '), 162, 34, '#fff'); put('Difficulté : '+rude(n), 190, 18, '#bff3e6'); } else if (kind === 'n') { put('Niveau '+n, 128, 27, '#fff'); put(L[i].name, 162, 34, '#fff'); } else { put('Casse le sol', 130, 30, '#fff'); put('pour avancer', 164, 30, '#fff'); }
  g.fillStyle = RED; g.beginPath(); g.moveTo(37, 222); g.lineTo(232, 222); g.lineTo(232, 260); g.lineTo(223, 269); g.lineTo(28, 269); g.lineTo(28, 231); g.fill(); put('Tu fais mieux ?', 253, 22, '#fff', 170, 46);
  return pic.toDataURL('image/jpeg', .76);
};
(async () => {
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8'), web = html.replace(/const PAGE = '[^']*'/, `const PAGE = '${HOME}'`).replace('<!--SOURCE-->', ' <a href="https://github.com/kestrafell/verglas" target="_blank" rel="noopener">Code source sur GitHub</a>.').replace(/<title>[^<]*<\/title>/, `<title>VERGLAS</title>\n${tags('VERGLAS', TEXT, HOME, HOME+'apercu.jpg')}`);
  if (web.split(HOME).length < 4 || !web.includes(`const PAGE = '${HOME}'`)) throw new Error('adresse du jeu introuvable dans index.html');
  const hook = "addEventListener('hashchange', readLink);", lab = web.replace(hook, () => `${hook}\nglobalThis.__paint = ${paint}; globalThis.__name = n => L[n-1].name;`); if (lab === web) throw new Error('point d\'entrée introuvable dans index.html');
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'index.html'), web); for (const f of ['LICENSE.txt', 'LICENSE-dessins-sons.txt', 'LISEZMOI.txt', 'apple-touch-icon.png']) fs.copyFileSync(path.join(__dirname, f), path.join(OUT, f));
  const all = [['', 0], ...Array.from({ length: LEVELS }, (_, i) => ['n', i+1]), ...Array.from({ length: DAYS }, (_, i) => ['j', i+1])].filter(([a, b]) => !ONLY || ONLY.includes(a+b)), b = await chromium.launch(); let done = 0, size = 0, big = 0;
  await Promise.all([0, 1, 2].map(async () => {
    const p = await b.newPage(); p.on('pageerror', e => { throw e; }); await p.route('http://verglas.test/', r => r.fulfill({ body: lab, contentType: 'text/html' })); await p.goto('http://verglas.test/'); await p.evaluate(() => document.fonts.load('700 20px "Chakra Petch"'));
    while (all.length) { const [a, n] = all.shift(), dir = a ? `${a}/${n}` : '.', where = path.join(OUT, dir); fs.mkdirSync(where, { recursive: true }); const pic = Buffer.from((await p.evaluate(q => __paint(q), a ? [a, n] : ['', 9])).split(',')[1], 'base64'); size += pic.length; big = Math.max(big, pic.length); fs.writeFileSync(path.join(where, 'apercu.jpg'), pic);
      if (a) { const title = await p.evaluate(([a, n]) => a === 'j' ? `VERGLAS, plaque du ${new Date(2026, 11, 27+n).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }).replace(/^1 /, '1er ')}` : `VERGLAS, « ${__name(n)} »`, [a, n]); fs.writeFileSync(path.join(where, 'index.html'), door(title, dir)); } done++; }
  }));
  await b.close(); console.log(`${done} images, ${(size/1e6).toFixed(1)} Mo, la plus lourde ${(big/1e3).toFixed(0)} ko`);
})().catch(e => { console.error(e); process.exit(1); });
