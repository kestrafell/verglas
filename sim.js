// VERGLAS. Copyright (C) 2026 Kestrafell. SPDX-License-Identifier: GPL-3.0-or-later. Voir LISEZMOI.txt
// Règles de VERGLAS, sans affichage. Monde : 100 x 150 unités.
const SIM = (() => {
  const T = {
    friction: 1.15,      // glisse : distance totale = vitesse / friction
    baseSlide: 10, areaSlide: 200, // distance de glissade = base + area * part coupée
    crackDelay: 0.5, charges: 2, recharge: 1.5, minCut: 0.015, maxCut: 0.22, magReach: 34, magForce: 95, flee: 95, maxBlock: 0.34, brink: 10, save: 24, // au bord : portée et longueur du rattrapage
    mendEvery: 8, mendMark: 4, // Soudo : repos entre deux soudures, âge d'une entaille effacée, tous deux raccourcis avec la vitesse
    scorePush: 0.45, stompEvery: 3.6, stompReach: 30,
    bulletSpeed: 42, bulletPush: 40, turretEvery: 2.6, leapEvery: 3, crouch: .75, leap: 30, daze: 2, aimTime: 0.7, warn: 1.1, tiltBullet: 95
  };
  const KIND = {
    puck:   { r: 4.2, m: 1,   slide: .25 },
    turret: { r: 4.8, m: 2.2, slide: .14 },
    hunter: { r: 3.8, m: .8,  slide: .38 },
    dodger: { r: 3.6, m: .7,  slide: .35 },
    brute:  { r: 5.6, m: 6,   slide: .05 },
    mender: { r: 4, m: .9, slide: .3 }
  };
  const rect = (x, y, w, h, c = 9) => [[x+c,y],[x+w-c,y],[x+w,y+c],[x+w,y+h-c],[x+w-c,y+h],[x+c,y+h],[x,y+h-c],[x,y+c]];
  const LEVELS = [
    { name: 'Première fissure', par: 2, thaw: 0, plate: rect(8,14,84,122), p: [50,84],
      e: [['puck',24,28],['puck',76,120]] },
    { name: 'Quatre coins', par: 3, thaw: 0, plate: rect(8,14,84,122), p: [50,75],
      e: [['puck',22,30],['puck',78,30],['puck',22,120],['puck',78,120]] },
    { name: 'Le pilier', par: 3, thaw: .1, plate: rect(8,14,84,122), p: [50,98],
      e: [['puck',22,30],['puck',78,30],['puck',22,122],['puck',80,104]], pil: [[50,38]] },
    { name: 'La meute', par: 4, thaw: .2, plate: rect(8,14,84,122), p: [50,75],
      e: [['hunter',20,28],['hunter',80,122],['puck',80,30],['puck',20,120]] },
    { name: 'Sous le feu', par: 4, thaw: .2, plate: rect(8,14,84,122), p: [32,92],
      e: [['turret',76,30],['puck',24,30],['turret',76,120],['puck',50,24],['puck',20,122]] },
    { name: 'Dernier carré', par: 5, thaw: .25, plate: rect(8,14,84,122), p: [50,80],
      e: [['turret',22,28],['turret',80,122],['hunter',80,30],['puck',20,120],['puck',50,48],['puck',80,72]], pil: [[32,60],[66,100]] },
    // Vagues : [type, angle en degrés depuis le centre du sol restant, part du chemin vers le bord]
    { name: 'Livraison', ice: .35, thaw: .08, plate: rect(8,14,84,122), p: [50,75], e: [], waves: [
      [['puck',-120,.8],['puck',60,.8]],
      [['puck',-45,.8],['puck',135,.8],['puck',200,.75]],
      [['puck',-90,.8],['puck',20,.8],['puck',160,.8],['puck',90,.8]] ] },
    { name: 'Pickpocket', ice: .35, thaw: .04, plate: rect(8,14,84,122), p: [50,75], e: [], waves: [
      [['dodger',-120,.8]],
      [['dodger',-50,.8],['puck',130,.8]],
      [['dodger',90,.8],['puck',-90,.8]] ] },
    // Verre trempé : glass = numéros des bords (0 haut, 2 droite, 4 bas, 6 gauche, impairs = coins)
    { name: 'Garde-fou', ice: .4, thaw: .08, glass: [2,6], plate: rect(8,14,84,122), p: [50,75], e: [], waves: [
      [['puck',-90,.8],['puck',90,.8]],
      [['puck',-50,.8],['puck',130,.8],['puck',0,.75]],
      [['puck',-110,.8],['puck',70,.8],['puck',180,.8]] ] },
    { name: 'Billard', ice: .35, thaw: .08, glass: [0,2,4,6], plate: rect(8,14,84,122), p: [50,75], e: [], waves: [
      [['puck',-70,.8],['puck',110,.8]],
      [['hunter',-90,.8],['puck',30,.8],['puck',150,.8]],
      [['hunter',90,.8],['puck',-130,.8],['puck',-30,.8]] ] },
    { name: 'Vitrine', ice: .3, thaw: .1, glass: [0,1,2,4,5,6], plate: rect(8,14,84,122), p: [50,75], e: [], waves: [
      [['turret',-60,.8],['puck',120,.8]],
      [['turret',120,.8],['hunter',-60,.8],['puck',20,.8]],
      [['turret',-120,.8],['turret',60,.8],['hunter',-20,.8]] ] },
    { name: 'Aquarium', ice: .35, thaw: .06, glass: [0,2,3,4,6,7], plate: rect(8,14,84,122), p: [50,75], e: [], waves: [
      [['dodger',-50,.8],['puck',130,.8]],
      [['turret',-50,.8],['puck',130,.8],['puck',40,.8]],
      [['dodger',-130,.8],['puck',50,.8],['dodger',130,.8]] ] },
    // Béton : slabs = zones à entailler, puis à casser en repassant sur l'entaille
    { name: 'Chantier', ice: .35, thaw: .06, slabs: [[[0,0],[70,0],[0,92]]], plate: rect(8,14,84,122), p: [54,80], e: [], waves: [
      [['puck',-125,.8],['puck',55,.8]],
      [['brute',-125,.8],['puck',55,.8]],
      [['puck',-125,.8],['puck',-40,.8],['puck',120,.8]] ] },
    { name: 'Contrepoids', ice: .3, thaw: .06, slabs: [[[0,0],[62,0],[0,82]],[[100,68],[100,150],[38,150]]], plate: rect(8,14,84,122), p: [50,75], e: [], waves: [
      [['brute',-125,.75],['puck',-50,.8]],
      [['brute',55,.75],['puck',-125,.8],['puck',130,.8]],
      [['hunter',-50,.8],['brute',-120,.75],['puck',60,.8]] ] },
    { name: 'Gros œuvre', ice: .3, thaw: .06, glass: [2,6], slabs: [[[0,0],[100,0],[100,48],[0,48]],[[0,102],[100,102],[100,150],[0,150]]], plate: rect(8,14,84,122), p: [50,75], e: [], waves: [
      [['brute',-90,.75],['puck',90,.8]],
      [['brute',90,.75],['puck',-60,.8],['puck',-120,.8]],
      [['brute',-90,.75],['puck',60,.8],['puck',120,.8]] ] },
    { name: 'Démolition', ice: .3, thaw: .05, slabs: [[[0,0],[100,0],[100,46],[0,46]],[[100,96],[100,150],[34,150]]], plate: rect(8,14,84,122), p: [50,75], e: [], waves: [
      [['brute',-60,.75],['puck',120,.8]],
      [['dodger',-90,.75],['puck',60,.8],['puck',150,.8]],
      [['brute',50,.75],['puck',-120,.8],['puck',-60,.8]] ] },
    // Aimants : mags = [x, y, sens], 1 attire, -1 repousse ; chaque trait inverse tous les sens
    { name: 'Boussole', ice: .4, thaw: .05, mags: [[50,52,-1]], plate: rect(8,14,84,122), p: [50,75], e: [], waves: [
      [['puck',-120,.8],['puck',60,.8]],
      [['puck',-45,.8],['puck',135,.8]],
      [['puck',-90,.85],['puck',20,.8],['puck',160,.8]] ] },
    { name: 'Orbite', ice: .35, thaw: .06, mags: [[36,56,1],[64,94,-1]], plate: rect(8,14,84,122), p: [50,75], e: [], waves: [
      [['puck',-60,.8],['puck',120,.8]],
      [['hunter',-120,.8],['puck',60,.8]],
      [['puck',-60,.8],['puck',180,.8],['dodger',90,.8]] ] },
    { name: 'Pôle sud', ice: .35, thaw: .06, mags: [[50,44,1],[50,106,1]], plate: rect(8,14,84,122), p: [50,75], e: [], waves: [
      [['turret',-50,.8],['puck',130,.8]],
      [['puck',-130,.8],['puck',50,.8],['puck',0,.8]],
      [['turret',130,.8],['dodger',-50,.8],['puck',40,.8]] ] },
    { name: 'Dynamo', ice: .3, thaw: .07, mags: [[34,50,1],[66,50,-1],[50,104,1]], plate: rect(8,14,84,122), p: [50,75], e: [], waves: [
      [['hunter',-90,.8],['puck',90,.8]],
      [['brute',120,.8],['puck',-60,.8]],
      [['hunter',-120,.8],['puck',60,.8],['dodger',0,.8]] ] },
    { name: 'Encerclé', ice: .35, thaw: .05, plate: rect(8,14,84,122), p: [50,75], e: [], waves: [
      [['puck',-60,.8],['puck',120,.8]],
      [['puck',90,.8],['puck',-20,.8],['hunter',-110,.8]],
      [['hunter',-60,.8],['puck',150,.8],['puck',30,.8]] ] },
    { name: 'Grand vent', ice: .25, thaw: .1, plate: rect(8,14,84,122), p: [50,75], e: [], waves: [
      [['turret',-60,.8],['puck',120,.8],['puck',200,.75]],
      [['turret',100,.8],['hunter',-90,.8]],
      [['turret',-120,.8],['hunter',60,.8],['puck',-20,.8]] ] },
    { name: 'Carrefour', ice: .3, thaw: .06, glass: [2,6], mags: [[50,48,-1],[50,102,1]], plate: rect(8,14,84,122), p: [50,75], e: [], waves: [
      [['turret',-90,.8],['puck',90,.8]],
      [['dodger',-60,.8],['puck',120,.8],['puck',60,.8]],
      [['hunter',90,.8],['puck',-120,.8],['puck',-60,.8]] ] },
    { name: 'Le toit du monde', ice: .25, thaw: .04, glass: [2,6], mags: [[50,75,1]], slabs: [[[0,0],[100,0],[100,42],[0,42]]], plate: rect(8,14,84,122), p: [50,75], e: [], waves: [
      [['puck',-60,.8],['puck',120,.8]],
      [['dodger',130,.8],['puck',-60,.8]],
      [['hunter',-90,.8],['turret',140,.8],['puck',60,.8]] ] },
    { name: 'Bien recollé', ice: .35, thaw: .05, plate: rect(8,14,84,122), p: [50,84], e: [], waves: [
      [['mender',-90,.8],['puck',90,.85]],
      [['mender',180,.8],['puck',-20,.8]],
      [['mender',-60,.8],['puck',130,.8]] ] },
    { name: 'Garde du corps', ice: .3, thaw: .05, plate: rect(8,14,84,122), p: [50,75], e: [], waves: [
      [['mender',90,.8],['puck',-90,.8]],
      [['mender',-60,.8],['puck',120,.8]],
      [['mender',50,.8],['puck',-120,.8],['puck',150,.8]] ] },
    { name: 'Joint de béton', ice: .3, thaw: .03, slabs: [[[0,0],[62,0],[0,74]]], plate: rect(8,14,84,122), p: [50,90], e: [], waves: [
      [['mender',60,.8],['puck',-125,.7]],
      [['mender',-50,.8],['puck',130,.8]],
      [['mender',120,.8],['puck',-125,.7],['puck',20,.8]] ] },
    { name: 'Soudure sur verre', ice: .3, thaw: .05, glass: [2,6], plate: rect(8,14,84,122), p: [50,75], e: [], waves: [
      [['mender',-90,.8],['puck',90,.8]],
      [['mender',90,.8],['dodger',-90,.8]],
      [['mender',-60,.8],['hunter',100,.8],['puck',-130,.8]] ] },
    { name: 'Court-circuit', ice: .3, thaw: .05, mags: [[50,50,1],[50,100,-1]], plate: rect(8,14,84,122), p: [50,75], e: [], waves: [
      [['mender',-50,.8],['puck',130,.8]],
      [['mender',120,.8],['turret',-60,.8]],
      [['mender',-120,.8],['mender',60,.8],['puck',-40,.8]] ] },
    { name: 'Équipe de nuit', ice: .25, thaw: .04, glass: [2,6], mags: [[50,75,-1]], slabs: [[[0,108],[100,108],[100,150],[0,150]]], plate: rect(8,14,84,122), p: [50,60], e: [], waves: [
      [['mender',-90,.8],['puck',90,.8]],
      [['mender',90,.8],['puck',-60,.8],['puck',-130,.8]],
      [['mender',-60,.8],['mender',-120,.8],['turret',90,.8]] ] }
  ];
  // Plaque du jour : fabriquée à partir d'un numéro, donc identique chez tout le monde
  const FAMILY = ['nu', 'verre', 'aimants', 'beton', 'filou', 'piliers', 'verre aimants', 'beton piliers', 'verre piliers', 'beton aimants'];
  const brew = seed => {
    let n = (seed*48271+11)%2147483647; const R = () => (n = n*16807%2147483647)/2147483647, one = a => a[R()*a.length|0], int = (a, b) => a+Math.floor(R()*(b-a+1)); R(); R(); R();
    const kind = FAMILY[seed%10], hard = (seed/10|0)%7, has = k => kind.includes(k), full = R() < .8-hard*.08, w = full ? 84 : int(11, 14)*6, h = full ? 122 : int(18, 20)*6, x = 50-w/2, y = 75-h/2, c = one([9, 9, 14, 20, 26]), used = [];
    // hard : jour visé, de 0 pour lundi à 6 pour dimanche
    // un point libre autour du départ, loin des autres
    const free = () => { let q, i = 0; do { const a = R()*Math.PI*2, r = 19+R()*9; q = [Math.round(50+Math.cos(a)*r), Math.round(75+Math.sin(a)*r*1.25)]; } while (i++ < 40 && used.some(u => Math.hypot(u[0]-q[0], u[1]-q[1]) < 22)); used.push(q); return q; };
    const top = y+int(26, 34), low = y+h-int(26, 34), side = int(16, 22), X = 100-x-side;
    const T1 = [[0,0],[100,0],[100,top],[0,top]], B1 = [[0,low],[100,low],[100,150],[0,150]], L1 = [[0,0],[x+side,0],[x+side,150],[0,150]], R1 = [[X,0],[100,0],[100,150],[X,150]];
    const slabs = has('beton') ? one([[T1], [B1], [L1], [R1], [[[0,0],[70,0],[0,92]]], [[[30,0],[100,0],[100,92]]], [[[0,0],[62,0],[0,82]], [[100,68],[100,150],[38,150]]], [[[38,0],[100,0],[100,82]], [[0,68],[62,150],[0,150]]], [T1, B1]]) : undefined;
    const last = [], ang = () => { let a, i = 0; do a = Math.round(R()*72)*5-180; while (i++ < 30 && last.some(b => Math.abs((a-b+540)%360-180) < 75)); last.push(a); return a; };
    const foe = () => one(has('filou') ? ['dodger', 'dodger', 'turret', 'hunter'] : hard < 2 ? ['turret', 'hunter', 'dodger'] : ['hunter', 'turret', 'dodger', 'brute', 'hunter', 'turret']);
    const wave = q => { last.length = 0; return [...q].map(k => [k === 'p' ? 'puck' : foe(), ang(), .8]); };
    return { family: kind, hard, ice: .4, thaw: .03+hard*.006, plate: rect(x, y, w, h, c), p: [50,75], e: [], slabs,
      glass: has('verre') ? one([[0,2,4,6], [2,6], [1,3,5,7], [0,4], [0], [4], [1,2,3], [5,6,7], [0,1,4,5], [2,3,6,7]]) : undefined,
      pil: has('piliers') || (kind === 'nu' && R() < .3) ? Array.from({ length: int(1, 3) }, free) : undefined,
      mags: has('aimants') ? Array.from({ length: int(1, 3) }, free).map(q => [...q, one([1, -1])]) : undefined,
      waves: one([
        [['pp', 'pp'], ['p', 'fp'], ['pp', 'f']], [['pp', 'fp'], ['pp', 'ppp'], ['fp', 'pp']], [['pp', 'fp'], ['ppp', 'fp'], ['p', 'fp', 'pp']], [['pp', 'fp', 'pp'], ['fp', 'fpp'], ['pp', 'ff']],
        [['pp', 'fp', 'fpp'], ['fp', 'pp', 'fp'], ['fp', 'ff']], [['pp', 'fp', 'fpp'], ['fp', 'ff', 'pp'], ['pp', 'ffp', 'fp']], [['fp', 'ffp', 'fpp'], ['pp', 'fp', 'ppp', 'ff'], ['fp', 'ppp', 'ff', 'fp']]][hard]).map(wave) };
  };
  // 53 semaines entières, du lundi (plus facile) au dimanche (plus dur). Le jour 1 est le lundi 28 décembre 2026
  const PICK = '0xa0vu0rx0rw0t90sb1cc1ap17e1330t40zg0yv14o1cp0tf0t610516u0xt12u1go0u51580vh0tp13q1af11a0vb0s00ym18117q1dj0xb1ig0tr0vq11p10m12h1fa1ki0xp0vd0uk0wt0uw0z71980tl11o16210h0wr1cm0t70vg19r15w0uz18k15k0vr0tz0v413r0xy0st17a0xr1h618214x15d14k1j11ii0tn0wg0vj1260ux1iw0w70x219v14c18314i1gn0z416v13c1b715e0wj1ew1790sk10j19y0wb18p0tc19a0xn0y810l0yo14f14y0z30zt1dw1dq14110q0vc18v0tx0vi11v10n1fy18w0v50xo0us1c70td19x0x615x19u0s817n0yi0x00z50x50x911m11r0wy14a0vp0zc0y112a13x15r0x11gs0xg0ug0sn1241091ei1cs11115n18x0uu0ww1e219113l1it17012814t0yx1gk19k0v811x0yh18410r0vk1170ve1bz0u411u1g31cn1aw16e0w11670ur1ea0xe18r0tk0zz19i18m0wl1kf11h0z20wf16816m19z0z815u12b13912d16p0yg11314w0y00tw14817b14d1h316s1gu1d00zp0t30v20tm1b117v13i1690w51e315c14u13k0wn0y21a312j0x31bu1at11s0ue1c01g119g1h117x0ru0vo1e70yp0vm16x15i11l12s0sx1al0to15418s0tu1a71630yz1dc1bj17y1400zs0zr12l0x816t1770xz16a0sg1bp0te13m0vx15o1610xh16f0z10vw0v60vs0zk0s50sv0zq0xx1ep0se1201bf0yf14v0si0tb0rs1f60y90wp1km0s31h819t0um0ul0sj13y0xi0v90xw0u916k19h11615a12x0rv0ts12n10x1gt0y40w30v015m19c1ab0sd16y1ax0sr1340so1011371780zm0xl18c1bx14717d17k1740y60ut0zw1531el1im0ss0wk14q10616r'.match(/.{3}/g).map(t => parseInt(t, 36));
  const daily = n => brew(PICK[((n-1)%PICK.length+PICK.length)%PICK.length]);
  const area = p => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i+1)%p.length]; a += p[i][0]*q[1]-q[0]*p[i][1]; } return Math.abs(a)/2; };
  // garde le côté où n·p >= c
  const clip = (p, nx, ny, c) => {
    const out = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i+1)%p.length], da = a[0]*nx+a[1]*ny-c, db = b[0]*nx+b[1]*ny-c;
      if (da >= 0) out.push(a);
      if (da >= 0 !== db >= 0) { const t = da/(da-db); out.push([a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t]); }
    }
    return out;
  };
  const inside = (p, x, y) => {
    if (p.length < 3) return false;
    let s = 0;
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i+1)%p.length], k = (b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]); if (k) { if (s && k > 0 !== s > 0) return false; s = k; } }
    return true;
  };
  const on = (w, a) => Math.abs(a[0]*w.nx+a[1]*w.ny-w.c) < 1e-3;
  // portions de rebord en verre encore présentes sur un morceau
  const rails = (glass, p) => {
    const out = []; if (glass.length) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i+1)%p.length], w = glass.find(w => on(w, a) && on(w, b)); if (w && Math.hypot(b[0]-a[0], b[1]-a[1]) > .5) out.push({ ...w, a, b }); }
    return out;
  };
  // rebond parfait : renvoie true si l'objet a touché le rebord
  const bounce = (o, w, r) => {
    const d = o.x*w.nx+o.y*w.ny-w.c; if (d >= r || d < -r) return false;
    const ux = w.b[0]-w.a[0], uy = w.b[1]-w.a[1], t = ((o.x-w.a[0])*ux+(o.y-w.a[1])*uy)/(ux*ux+uy*uy); if (t < 0 || t > 1) return false;
    const v = o.vx*w.nx+o.vy*w.ny; o.x += w.nx*(r-d); o.y += w.ny*(r-d); if (v < 0) { o.vx -= 2*v*w.nx; o.vy -= 2*v*w.ny; } return v < -6;
  };
  // un aimant ne tire que ce qui glisse déjà : rien ne bouge tout seul
  const pull = (mags, o, dt, flip = 1) => { if (!mags.length || Math.hypot(o.vx, o.vy) < 4) return; for (const m of mags) { const x = m.x-o.x, y = m.y-o.y, d = Math.hypot(x, y); if (d < 1.5 || d > T.magReach) continue; const a = T.magForce*(1-d/T.magReach)*Math.min(1, d/6)*m.sign*flip*dt/Math.max(1, o.m || 1); o.vx += x/d*a; o.vy += y/d*a; } };
  // trajet prévu, rebonds et aimants compris
  // prévision : on rejoue la glissade avec les bords, les aimants et les piliers.
  // push = élan donné aux ennemis par la coupe ; meet = premier ennemi touché, au-delà rien n'est sûr
  const trace = (s, keep, vx, vy, flip = 1, push = null) => {
    const R = rails(s.glass, keep), o = { x: s.p.x, y: s.p.y, vx, vy, m: s.p.m, r: s.p.r }, dt = 1/120, f = Math.exp(-T.friction*dt), pts = [[o.x, o.y]], hits = [];
    const mags = s.mags.filter(m => inside(keep, m.x, m.y)), pil = s.pil.map(q => ({ ...q })), foes = push ? s.e.filter(e => inside(keep, e.x, e.y)) : [];
    let bad = false, met = null, u = 0;
    for (let i = 1; i <= 480 && Math.hypot(o.vx, o.vy) > .6 && !bad && !met; i++) {
      pull(mags, o, dt, flip); o.x += o.vx*dt; o.y += o.vy*dt; o.vx *= f; o.vy *= f; u += (1-u)*(1-f);
      for (const w of R) if (bounce(o, w, o.r)) { hits.push([o.x, o.y]); pts.push([o.x, o.y]); }
      for (const q of pil) if (bump(o, q)) { hits.push([o.x, o.y]); pts.push([o.x, o.y]); }
      for (const e of foes) { const z = KIND[e.kind].slide*push.d*u, w = 1/T.friction*u; if (Math.hypot(e.x+e.vx*w+push.nx*z-o.x, e.y+e.vy*w+push.ny*z-o.y) < e.r+o.r) met = [o.x, o.y]; }
      if (!inside(keep, o.x, o.y)) bad = true;
      if (i%5 === 0) pts.push([o.x, o.y]);
    }
    pts.push([o.x, o.y]); return { pts, bad, hits, met };
  };
  const inset = (p, d, glass) => { // les anneaux tournent tous dans le même sens (y vers le bas)
    let out = p;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i+1)%p.length], l = Math.hypot(b[0]-a[0], b[1]-a[1]);
      if (l < 1e-6 || glass.some(w => on(w, a) && on(w, b))) continue; // le verre ne fond pas
      const nx = -(b[1]-a[1])/l, ny = (b[0]-a[0])/l;
      out = clip(out, nx, ny, a[0]*nx+a[1]*ny+d);
    }
    return out;
  };
  const foe = (kind, x, y, j = 0) => ({ kind, x, y, vx: 0, vy: 0, r: KIND[kind].r, m: KIND[kind].m, fire: kind === 'dodger' ? 9 : kind === 'mender' ? 0 : kind === 'hunter' ? 1.7+(j*1.1)%2.2 : T.turretEvery*(.6+.5*j%1.1), a: 0 });
  // place une cible annoncée par rapport au sol restant
  const spot = (s, [kind, deg, f]) => {
    let A = 0, cx = 0, cy = 0; const p = s.plate, a = deg*Math.PI/180, dx = Math.cos(a), dy = Math.sin(a);
    for (let i = 0; i < p.length; i++) { const u = p[i], v = p[(i+1)%p.length], w = u[0]*v[1]-v[0]*u[1]; A += w; cx += (u[0]+v[0])*w; cy += (u[1]+v[1])*w; }
    cx /= 3*A; cy /= 3*A;
    let lo = 0, hi = 200; for (let i = 0; i < 16; i++) { const m = (lo+hi)/2; inside(p, cx+dx*m, cy+dy*m) ? lo = m : hi = m; }
    return { kind, x: cx+dx*lo*f, y: cy+dy*lo*f, r: KIND[kind].r };
  };
  // partie commune à deux polygones convexes
  const meet = (p, q) => { let out = p; for (let i = 0; i < q.length && out.length > 2; i++) { const a = q[i], b = q[(i+1)%q.length], l = Math.hypot(b[0]-a[0], b[1]-a[1]); if (l < 1e-6) continue; const nx = -(b[1]-a[1])/l, ny = (b[0]-a[0])/l; out = clip(out, nx, ny, a[0]*nx+a[1]*ny); } return out; };
  // segment d'une droite à l'intérieur d'un polygone convexe
  const chord = (p, nx, ny, c) => { const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i+1)%p.length], da = a[0]*nx+a[1]*ny-c, db = b[0]*nx+b[1]*ny-c; if (da >= 0 !== db >= 0) { const t = da/(da-db); o.push([a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t]); } } return o.length > 1 ? o.slice(0, 2) : null; };
  const total = s => s.e.length+s.queue.reduce((n, w) => n+w.length, 0);
  // d va de 0 (posé) à 1 (vif) : règle le tempo des ennemis, leur force, la fonte et la recharge
  const mix = (s, lo) => lo+(1-lo)*s.d;
  const make = (i, d = 1) => {
    const L = LEVELS[i];
    const g = (L.glass || []).map(q => { const a = L.plate[q], b = L.plate[(q+1)%8], l = Math.hypot(b[0]-a[0], b[1]-a[1]), nx = -(b[1]-a[1])/l, ny = (b[0]-a[0])/l; return { nx, ny, c: a[0]*nx+a[1]*ny }; });
    return { i, d, mags: (L.mags || []).map(m => ({ x: m[0], y: m[1], sign: m[2], r: 4 })), glass: g, slabs: (L.slabs || []).slice(), marks: [], wave: 0, waves: (L.waves || []).length, queue: (L.waves || []).map((w, j) => w.length > 2 && d < (j > 1 ? .5 : .3) ? w.slice(0, -1) : w), warn: 0, soon: [], t: 0, plate: L.plate.map(a => a.slice()), a0: area(L.plate), thaw: L.thaw*(.3+.7*d), pieces: [], bullets: [],
      p: { x: L.p[0], y: L.p[1], vx: 0, vy: 0, r: 3.4, m: 1, player: true },
      e: L.e.map((e, k) => foe(e[0], e[1], e[2], k)),
      pil: (L.pil || []).map(q => ({ x: q[0], y: q[1], r: 5 })),
      charge: T.charges, cuts: 0, tx: 0, ty: 0, still: 0, worst: 0, state: 'play', ev: [] };
  };
  // Que donnerait cette coupe ? Aucun effet sur l'état.
  // bord le plus proche : distance, et direction vers l'intérieur
  const brink = (p, x, y) => { let b = { d: 1e9 }; for (let i = 0; i < p.length; i++) { const u = p[i], v = p[(i+1)%p.length], l = Math.hypot(v[0]-u[0], v[1]-u[1]); if (l < 1) continue; let nx = -(v[1]-u[1])/l, ny = (v[0]-u[0])/l, d = (x-u[0])*nx+(y-u[1])*ny; if (d < 0) { d = -d; nx = -nx; ny = -ny; } if (d < b.d) b = { d, nx, ny }; } return b; };
  const plan = (s, ax, ay, bx, by) => {
    const l = Math.hypot(bx-ax, by-ay); if (l < 1) return { why: 'court' };
    let nx = -(by-ay)/l, ny = (bx-ax)/l, c = ax*nx+ay*ny, mark = null, near = 11;
    for (const m of s.marks) { // repasser à peu près sur une entaille suffit
      const e = chord(s.plate, m.nx, m.ny, m.c); if (!e || Math.abs(m.nx*nx+m.ny*ny) < .92) continue;
      const d = Math.abs((e[0][0]+e[1][0])/2*nx+(e[0][1]+e[1][1])/2*ny-c); if (d < near) { near = d; mark = m; }
    }
    if (mark) ({ nx, ny, c } = mark);
    if (s.p.x*nx+s.p.y*ny < c) { nx = -nx; ny = -ny; c = -c; }
    // au bord, un trait tracé sur le héros le pousse vers l'intérieur, jamais dans le vide ; trop près pour couper, il se rattrape sans casser
    const w = mark ? null : brink(s.plate, s.p.x, s.p.y), edge = w && w.d < T.brink, raw = (x, y, z) => { const q = chord(s.plate, x, y, z); return q && s.slabs.some(p => { const r = chord(meet(p, s.plate), x, y, z); return r && Math.hypot(r[0][0]-r[1][0], r[0][1]-r[1][1]) > 4; }); };
    if (edge && s.p.x*nx+s.p.y*ny-c < 5 && nx*w.nx+ny*w.ny < -.3 && !raw(nx, ny, c)) { nx = -nx; ny = -ny; c = s.p.x*nx+s.p.y*ny-1.2; }
    const keep = clip(s.plate, nx, ny, c), lost = clip(s.plate, -nx, -ny, -c);
    if (edge && nx*w.nx+ny*w.ny > .3 && s.p.x*nx+s.p.y*ny-c < 20 && (lost.length < 3 || area(lost)/area(s.plate) < T.minCut)) {
      const v = Math.min(0, s.p.vx*nx+s.p.vy*ny), vx = s.p.vx-v*nx+nx*T.save*T.friction, vy = s.p.vy-v*ny+ny*T.save*T.friction;
      const out = { mode: 'save', mark: null, nx, ny, c, keep: s.plate, lost: [], frac: 0, d: T.save, vx, vy, end: [s.p.x+vx/T.friction, s.p.y+vy/T.friction] }; if (s.charge < 1) out.why = 'charge'; return out;
    }
    const A = area(s.plate), frac = lost.length > 2 ? area(lost)/A : 0;
    if (frac < T.minCut || keep.length < 3) return { why: 'vide' };
    const e = chord(s.plate, nx, ny, c), hard = !mark && e && s.slabs.some(p => { const q = chord(meet(p, s.plate), nx, ny, c); return q && Math.hypot(q[0][0]-q[1][0], q[0][1]-q[1][1]) > 4; });
    const d = (T.baseSlide + T.areaSlide*Math.min(frac, T.maxCut)*Math.sqrt(A/s.a0))*(hard ? -T.scorePush : 1);
    const vx = s.p.vx+nx*d*T.friction, vy = s.p.vy+ny*d*T.friction;
    const out = { mode: hard ? 'score' : mark ? 'break' : 'cut', mark, nx, ny, c, keep: hard ? s.plate : keep, lost, frac, d, vx, vy, end: [s.p.x+vx/T.friction, s.p.y+vy/T.friction] };
    const hit = s.pil.find(q => Math.abs(q.x*nx+q.y*ny-c) < q.r);
    if (hit) { out.why = 'pilier'; out.hit = hit; } else if (frac > (hard || mark ? T.maxBlock : T.maxCut)) out.why = 'gros'; else if (s.charge < 1) out.why = 'charge';
    return out;
  };
  const cut = (s, ax, ay, bx, by) => {
    if (s.state !== 'play') return { why: 'fini' };
    const q = plan(s, ax, ay, bx, by); if (q.why) return q;
    s.charge -= 1; if (q.mode !== 'save') s.cuts++; for (const m of s.mags) m.sign = -m.sign;
    if (q.mode === 'score') { s.marks.push({ nx: q.nx, ny: q.ny, c: q.c, t: s.t }); if (s.marks.length > 3) s.marks.shift(); }
    else if (q.mode !== 'save') { const home = s.e.some(e => e.kind === 'mender') ? s.plate : null; for (const o of s.pieces) o.home = null; s.plate = q.keep; s.pieces.push({ poly: q.lost, t: T.crackDelay, nx: q.nx, ny: q.ny, c: q.c, home }); s.marks = s.marks.filter(m => m !== q.mark && chord(s.plate, m.nx, m.ny, m.c)); }
    s.p.vx = q.vx; s.p.vy = q.vy;
    if (q.mode !== 'save') for (const e of s.e) if (inside(s.plate, e.x, e.y)) { const k = KIND[e.kind].slide*q.d*T.friction; e.vx += q.nx*k; e.vy += q.ny*k; }
    const tilt = Math.min(1, .35+q.frac*1.6)*(q.mode === 'score' ? -.7 : 1); s.tx = q.nx*tilt; s.ty = q.ny*tilt;
    s.ev.push({ k: 'cut', q, glass: q.mode === 'score' || q.mode === 'save' ? [] : rails(s.glass, q.lost) });
    return q;
  };
  const bump = (a, b) => {
    const dx = b.x-a.x, dy = b.y-a.y, d = Math.hypot(dx, dy) || .01, o = a.r+b.r-d; if (o <= 0) return 0;
    const nx = dx/d, ny = dy/d, ia = 1/a.m, ib = b.m ? 1/b.m : 0, w = ia+ib;
    a.x -= nx*o*ia/w; a.y -= ny*o*ia/w; b.x += nx*o*ib/w; b.y += ny*o*ib/w;
    const rv = (a.vx-(b.vx||0))*nx+(a.vy-(b.vy||0))*ny; if (rv <= 0) return 0;
    const j = 1.85*rv/w; a.vx -= nx*j*ia; a.vy -= ny*j*ia; if (ib) { b.vx += nx*j*ib; b.vy += ny*j*ib; }
    return rv;
  };
  // temps qu'il reste au morceau quand Soudo finit de le recoller : geste lent en Pantoufle, éclair en Comète
  const mendAt = s => Math.min(.34, .08+.14*s.d);
  const step = (s, dt) => {
    s.t += dt;
    if (s.state !== 'play') return;
    s.charge = Math.min(T.charges, s.charge+dt/(T.recharge*mix(s, .65)));
    const k = Math.exp(-1.7*dt); s.tx *= k; s.ty *= k;
    for (const q of s.pieces) q.t -= dt;
    for (const q of s.pieces) if (q.t <= 0) s.ev.push({ k: 'drop', q });
    s.pieces = s.pieces.filter(q => q.t > 0);
    if (!s.e.length && s.queue.length && s.plate.length > 2) {
      if (!s.warn) { s.warn = T.warn; s.wave++; s.charge = T.charges; s.ev.push({ k: 'wave' }); }
      s.warn = Math.max(0, s.warn-dt); s.soon = s.queue[0].map(q => spot(s, q));
      if (!s.warn) { s.e = s.soon.map((q, j) => foe(q.kind, q.x, q.y, j)); s.queue.shift(); s.soon = []; s.ev.push({ k: 'land' }); }
    }
    if (s.thaw && s.plate.length > 2) { s.plate = inset(s.plate, s.thaw*dt, s.glass); for (const q of s.pieces) if (q.home) q.home = inset(q.home, s.thaw*dt, s.glass); }
    const f = Math.exp(-T.friction*dt), all = [s.p, ...s.e];
    const pace = dt*mix(s, .4), force = mix(s, .4);
    for (const e of s.e) {
      const dx = s.p.x-e.x, dy = s.p.y-e.y, d = Math.hypot(dx, dy) || 1;
      if (e.kind === 'hunter') { // se rapproche, s'accroupit, vise, puis bondit tout droit
        e.fire -= pace; if (e.fire > T.crouch) { if (!(e.daze > s.t)) { e.vx += dx/d*5*force*dt; e.vy += dy/d*5*force*dt; } }
        if (e.fire > T.crouch*.5) e.a = Math.atan2(dy, dx);
        if (e.fire <= 0) { e.fire = T.leapEvery; e.vx += Math.cos(e.a)*T.leap*force; e.vy += Math.sin(e.a)*T.leap*force; s.ev.push({ k: 'leap', x: e.x, y: e.y }); }
      }
      if (e.kind === 'dodger' && !(e.tired > s.t) && !inside(s.plate, e.x, e.y)) { const q = s.pieces.find(q => inside(q.poly, e.x, e.y)); if (q) { if (!e.run) { e.run = true; s.ev.push({ k: 'flee', x: e.x, y: e.y }); } e.vx += q.nx*T.flee*mix(s, .6)*dt; e.vy += q.ny*T.flee*mix(s, .6)*dt; } } else if (e.run) { e.run = false; if (inside(s.plate, e.x, e.y)) e.tired = s.t+4; }
      if (e.kind === 'mender') { // torche allumée : il recolle le dernier morceau, ou efface une entaille, puis se repose. Il se sauve ainsi lui-même : il faut le faire souder, puis le faire tomber
        e.fire = Math.max(0, e.fire-dt*mix(s, .55));
        if (!e.fire) {
          const q = s.pieces.find(q => q.home && q.t <= mendAt(s)), m = q ? null : s.marks.find(m => s.t-m.t > Math.max(1.6, T.mendMark/mix(s, .55)*.775));
          if (q) { s.plate = q.home; s.pieces = s.pieces.filter(o => o !== q); } else if (m) s.marks = s.marks.filter(o => o !== m);
          if (q || m) { e.fire = T.mendEvery; s.ev.push({ k: 'weld', x: e.x, y: e.y, q: q || m, mark: !!m }); }
        }
      }
      if (e.kind === 'brute') { e.fire -= pace; if (e.fire <= 0) { e.fire = T.stompEvery; s.ev.push({ k: 'stomp', x: e.x, y: e.y });
        for (const o of all) { const ox = o.x-e.x, oy = o.y-e.y, od = Math.hypot(ox, oy); if (o !== e && od < T.stompReach) { const j = 36*force*(1-od/T.stompReach)/o.m; o.vx += ox/od*j; o.vy += oy/od*j; } } } }
      if (e.kind === 'turret') {
        e.fire -= pace; if (e.fire > T.aimTime*.35) e.a = Math.atan2(dy, dx); // la visée se fige juste avant le tir
        if (e.fire <= 0) { e.fire = T.turretEvery; const c = Math.cos(e.a), n = Math.sin(e.a);
          s.bullets.push({ x: e.x+c*(e.r+2), y: e.y+n*(e.r+2), vx: c*T.bulletSpeed*mix(s, .65), vy: n*T.bulletSpeed*mix(s, .65), r: 1.5, from: e, life: 5 }); s.ev.push({ k: 'shot' }); }
      }
    }
    const live = s.mags.filter(m => inside(s.plate, m.x, m.y));
    for (const o of all) pull(live, o, dt);
    for (const b of s.bullets) pull(live, b, dt);
    for (const o of all) { o.x += o.vx*dt; o.y += o.vy*dt; o.vx *= f; o.vy *= f; }
    for (let i = 0; i < all.length; i++) {
      for (let j = i+1; j < all.length; j++) { const sp = Math.hypot(all[i].vx, all[i].vy), v = bump(all[i], all[j]); if (!i && v > 16 && sp > 16 && all[j].kind === 'hunter') { all[j].fire = T.leapEvery+T.daze-1; all[j].daze = s.t+T.daze; s.ev.push({ k: 'daze', x: all[j].x, y: all[j].y }); } if (v > 12) s.ev.push({ k: 'hit', x: (all[i].x+all[j].x)/2, y: (all[i].y+all[j].y)/2, v }); }
      for (const q of s.pil) { const v = bump(all[i], q); if (v > 12) s.ev.push({ k: 'hit', x: q.x, y: q.y, v }); }
    }
    const R = s.glass.length ? [s.plate, ...s.pieces.map(q => q.poly)].flatMap(p => rails(s.glass, p)) : [];
    for (const w of R) { for (const o of all) if (bounce(o, w, o.r)) s.ev.push({ k: 'ting', w, o, x: o.x-w.nx*o.r, y: o.y-w.ny*o.r }); for (const b of s.bullets) if (bounce(b, w, b.r)) { b.from = null; s.ev.push({ k: 'ting', w, o: b, x: b.x, y: b.y }); } }
    for (const b of s.bullets) {
      b.vx += s.tx*T.tiltBullet*dt; b.vy += s.ty*T.tiltBullet*dt; b.x += b.vx*dt; b.y += b.vy*dt; b.life -= dt;
      if (s.pil.some(q => Math.hypot(q.x-b.x, q.y-b.y) < q.r+b.r)) b.life = 0;
      for (const o of all) if (o !== b.from && b.life > 0 && Math.hypot(o.x-b.x, o.y-b.y) < o.r+b.r) {
        const v = Math.hypot(b.vx, b.vy); o.vx += b.vx/v*T.bulletPush*Math.min(1.1, force)/o.m; o.vy += b.vy/v*T.bulletPush*Math.min(1.1, force)/o.m; b.life = 0; s.ev.push({ k: 'hit', x: b.x, y: b.y, v: 30, shot: true, me: o === s.p });
      }
    }
    s.bullets = s.bullets.filter(b => b.life > 0);
    const held = o => inside(s.plate, o.x, o.y) || s.pieces.some(q => inside(q.poly, o.x, o.y));
    s.pil = s.pil.filter(q => held(q) || (s.ev.push({ k: 'fall', o: q, what: 'pillar' }), false));
    s.mags = s.mags.filter(q => held(q) || (s.ev.push({ k: 'fall', o: q, what: 'magnet' }), false));
    s.e = s.e.filter(e => held(e) || (s.ev.push({ k: 'fall', o: e, what: e.kind }), false));
    if (s.cuts && !s.warn) { if (Math.hypot(s.p.vx, s.p.vy) < 5) { s.still += dt; s.worst = Math.max(s.worst, s.still); } else s.still = 0; }
    if (!held(s.p)) { s.state = 'lost'; s.ev.push({ k: 'fall', o: s.p, what: 'player' }); }
    else if (!s.e.length && !s.queue.length) { s.state = 'won'; s.ev.push({ k: 'won' }); }
  };
  const stars = s => [true, LEVELS[s.i].ice ? area(s.plate)/s.a0 >= LEVELS[s.i].ice : s.cuts <= LEVELS[s.i].par, s.worst < 1];
  return { T, mendAt, brink, brew, daily, meet, chord, trace, rails, LEVELS, total, KIND, make, plan, cut, step, stars, area, inside };
})();
