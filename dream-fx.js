'use strict';
/* 우리의 드리미 나이츠 — 효과 그림 3판 (미술 · 2026-12-29). 부르는 곳은 combat-vfx.js · title-scene.js · dream-windows.js — 이름과 꼴은 2판 그대로
   2판과 다른 점: 선과 도형으로 그리지 않는다. 결이 있는 붓 그림(assets/vfx-v455/*.webp)을 짧게 넘기고, 크기·자리·흩어짐만 코드가 정한다.
     배경·발판 → DREAM_FX.night(ctx, veil) → draw({… layer:'back'}) → 어둑이·주인공 → draw({… layer:'front'})
   DREAM_FX.draw(ctx, {kind, hero, stage, t, seed, dir, worry, reduced, density, lite, size, range, layer, hold, lift, beam})  끝났으면 false.
     원점 = 맞은 자리(어둑이 발 위 42). 내려찍기·보호·포포 S 공격·F·대시·뛰기·착지·레벨 업 = 발밑, 아리 S 공격 = 발 위 60, 정화·보스 = 몸 가운데(size = 키)
     beam = F 의 넓은 빛줄기 짙기(지역 값, 없으면 1)
   DREAM_FX.warm(ctx) = 부를 때마다 그림 한 장씩 미리 올린다. 다 됐으면 true. 놀이가 시작되기 전·쉬는 장면에 매 장면 한 번 부르면 F 첫 끊김이 없다
   DREAM_FX.TIME[kind] = [시작, 가장 센 장면, 끝] 밀리초 — 소리·흔들림을 여기에 맞춘다 */
(() => {
 const TAU = Math.PI * 2, D = Math.PI / 180;
 const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
 const out = x => 1 - (1 - clamp(x)) ** 3, out5 = x => 1 - (1 - clamp(x)) ** 5, inn = x => clamp(x) ** 2;
 const back = x => { x = clamp(x) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };
 const seg = (t, a, b) => clamp((t - a) / (b - a)), hump = x => Math.sin(Math.PI * clamp(x));
 const rnd = (seed, i) => { const s = Math.sin(seed * 91.7 + i * 47.3) * 43758.5453; return s - Math.floor(s); };
 const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
 const mix = (a, b, k) => { a = hex(a); b = hex(b); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * clamp(k)).toString(16).padStart(2, '0')).join(''); };
 const PAL = {
  ari: ['#FFFDF2', '#FFD84A', '#FF9A3C', '#5B2C12'], popo: ['#F6FFFB', '#8DF0D2', '#2FB3A6', '#20304F'],
  coral: ['#FFF6F0', '#FFC2B0', '#FF8E7C', '#4A2440'], guard: ['#FFFFFF', '#CFF1FF', '#5DB6EE', '#1E3460'],
  control: ['#FFFFFF', '#E6CCFF', '#A874EE', '#3A2160'], light: ['#FFFFFF', '#FFF3CF', '#FFD98A', '#6B4A78']
 };
 const WORRY = { night: ['#4B3F78', '#BFA9F0', '#FFF3CF'], sea: ['#2F6270', '#A5DEDC', '#FFF3CF'], leaf: ['#5E4C3A', '#C7D49B', '#FFF3CF'], oven: ['#8A4B2A', '#F0B987', '#FFF3CF'] };
 const TIME = { 'light-1': [0, 45, 280], 'light-2': [0, 45, 280], finisher: [0, 100, 540], 'charged-1': [0, 100, 560], 'charged-2': [0, 170, 900], plunge: [0, 110, 560], 'skill-attack': [0, 200, 880], 'skill-control': [0, 260, 950], 'skill-guard': [0, 180, 850], burst: [0, 560, 1500], purify: [0, 560, 2100], 'boss-purify': [0, 1050, 3400], stagger: [0, 120, 1200],
  tick: [0, 40, 200], dust: [0, 60, 360], glint: [0, 110, 320], levelUp: [0, 260, 1100], riposte: [0, 60, 340], hurt: [0, 50, 340], dash: [0, 50, 300], jump: [0, 50, 320], pickup: [0, 90, 420], portal: [0, 320, 900], 'boss-rise': [0, 620, 1500] };
 const LIFE = Object.fromEntries(Object.entries(TIME).map(([k, v]) => [k, v[2] / 1000]));
 const FLOOR = ['plunge', 'skill-guard', 'burst'];

 /* ── 그림 묶음: [장수, 한 줄 수, 폭, 높이, 닻 x, 닻 y, 1 단위의 점 수] ── */
 const SHEET = {light1:[12,9,300,300,0.4,0.5,1.5],light2:[12,8,320,280,0.42,0.52,1.5],ch1:[14,6,404,404,0.36,0.5,1.118],ch2:[16,6,404,404,0.5,0.5,1.032],wave:[12,8,330,270,0.7,0.5,1.3],wave_mint:[12,8,330,270,0.7,0.5,1.3],finisher:[13,5,504,225,0.62,0.5,1.26],flare_gold:[9,9,270,270,0.5,0.5,1.26],flare_mint:[9,9,270,270,0.5,0.5,1.26],release:[16,8,330,330,0.5,0.5,0.8625],floor_gold:[14,5,480,172,0.5,0.72,0.75],floor_mint:[14,5,480,172,0.5,0.72,0.75],floor_vio:[14,6,448,161,0.5,0.72,0.7],floor_blue:[14,6,448,161,0.5,0.72,0.7],nova_gold:[14,8,330,330,0.5,0.5,1.0125],moon:[11,6,414,414,0.5,0.5,1.26],beam:[1,1,288,496,0.5,0.985,0.8],dust:[9,9,260,150,0.16,0.86,1.5],star:[18,3,112,112,0.5,0.5,1],wisp:[128,8,72,72,0.5,0.5,1.5],petal:[8,2,170,230,0.5,0.93,1]};
 const COARSE = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches, DIR = window.DREAM_FX_DIR || 'assets/vfx-v455/', art = {};
 for (const k in SHEET) { // 휴대폰은 반 크기로 줄여 들고 있는다(펼친 크기 약 24MB)
  const im = new Image(); im.decoding = 'async'; art[k] = { im: null, z: 1, hot: false };
  im.onload = () => { const z = COARSE ? .5 : 1, done = () => { const h = document.createElement('canvas'); h.width = im.width * z | 0; h.height = im.height * z | 0; h.getContext('2d').drawImage(im, 0, 0, h.width, h.height); art[k].im = h; art[k].z = z; }; im.decode ? im.decode().then(done, done) : done(); }; // 미리 풀어 둔 판으로 들고 있어야 처음 쓸 때 끊기지 않는다
  im.src = window.DREAM_FX_ART?.[k] || DIR + k + '.webp?v=4.55';
 }
 function warm(c) { for (const k in art) if (art[k].im && !art[k].hot) { art[k].hot = true; c.save(); c.globalAlpha = .004; c.drawImage(art[k].im, 0, 0, 2, 2); c.restore(); return false; } return Object.values(art).every(a => a.hot); }
 function cell(c, k, i, x, y, w, h) { const a = art[k], m = SHEET[k], z = a.z; c.drawImage(a.im, i % m[1] * m[2] * z, (i / m[1] | 0) * m[3] * z, m[2] * z, m[3] * z, x, y, w, h); }
 // 붓 그림 한 장면. u = 0~1, s = 크기, soft = 장 사이를 겹쳐 넘기기(느린 효과용)
 function fr(c, k, u, x = 0, y = 0, s = 1, o = {}) {
  const a = art[k], m = SHEET[k]; if (!a?.im) return false; const al = o.al ?? 1; if (u < 0 || u >= 1 || al <= .01 || s <= .01) return true;
  const n = m[0], p = o.at ?? u * n, i = Math.min(n - 1, p | 0), w = m[2] / m[6], h = m[3] / m[6];
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(s * (o.sx ?? 1), s * (o.sy ?? 1)); if (o.add) c.globalCompositeOperation = 'lighter'; const g = c.globalAlpha * clamp(al);
  c.globalAlpha = g; if (o.soft && i < n - 1) { const f = p - i; cell(c, k, i + 1, -w * m[4], -h * m[5], w, h); c.globalAlpha = g * (1 - f); } cell(c, k, i, -w * m[4], -h * m[5], w, h); c.restore(); return true;
 }
 const HUE = { ari: 0, gold: 0, popo: 1, coral: 2, control: 3, guard: 4, light: 5 }, LEAF = { popo: 0, coral: 1, guard: 2, control: 3 };
 // 별 한 개(그린 별). 다섯 뿔 / 네 뿔 반짝임(thin = 더 가는 것)
 function star(c, x, y, r, pal, rot = 0, n = 5, inner = .5) {
  if (r < .8) return; if (!art.star.im) { c.fillStyle = PAL[pal]?.[1] || '#FFD84A'; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2 + rot, q = i % 2 ? r * inner : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); return; }
  const z = r / (n === 5 ? 38 : 40) * 56, i = (HUE[pal] ?? 0) * 3 + (n === 5 ? 0 : r > 13 ? 1 : 2); if (rot) { c.save(); c.translate(x, y); c.rotate(rot); cell(c, 'star', i, -z, -z, z * 2, z * 2); c.restore(); } else cell(c, 'star', i, x - z, y - z, z * 2, z * 2);
 }
 const WI = { night: 0, sea: 1, leaf: 2, oven: 3 };
 // 걱정 실 한 뭉치: 어둡게 뭉쳐 나와 → 결대로 풀리며 → 빛 부스러기
 function wisp(c, x, y, r, k, worry, i = 0, rot = 0, al = 1) {
  if (k < 0 || k >= 1 || al <= .01 || !art.wisp.im) return; const z = r * 2.05; c.save(); c.globalAlpha *= al; c.translate(x, y); c.rotate(rot); cell(c, 'wisp', ((WI[worry] ?? 0) * 4 + i % 4) * 8 + Math.min(7, k * 8 | 0), -z, -z, z * 2, z * 2); c.restore();
 }
 const tuft = (c, x, y, r, k, cols, alpha = 1) => wisp(c, x, y, r, clamp(k / 1.25, 0, .99), Object.keys(WORRY).find(w => WORRY[w] === cols) || 'night', Math.abs(x * 7 | 0), x * .07, alpha);

 /* ── 붓 하나(그림을 못 불렀을 때의 대비 · 꿈실) ── */
 function band(c, pts, w, m, a, shift = 0) {
  const L = [], R = [], n = pts.length;
  for (let i = 0; i < n; i++) { const p = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - p[0], dy = b[1] - p[1], l = Math.hypot(dx, dy) || 1, h = w[i] * m + a * Math.min(1, w[i] * .5), s = w[i] * shift, nx = -dy / l, ny = dx / l; L.push([pts[i][0] + nx * (s + h), pts[i][1] + ny * (s + h)]); R.push([pts[i][0] + nx * (s - h), pts[i][1] + ny * (s - h)]); }
  c.beginPath(); L.concat(R.reverse()).forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill();
 }
 function brush(c, pts, w, pal, line = 2.2, core = .36) { if (pts.length < 2) return; const P = PAL[pal] || pal; [[P[3], 1, line], [P[2], 1, 0], [P[1], .7, 0], [P[0], core, 0]].forEach(([col, m, a]) => { if (m) { c.fillStyle = col; band(c, pts, w, m, a); } }); }
 function sweep(c, o) {
  const n = 30, pts = [], w = [], a0 = o.a0 + (o.a1 - o.a0) * o.tail, a1 = o.a0 + (o.a1 - o.a0) * o.head; if (Math.abs(a1 - a0) < .02) return;
  for (let i = 0; i <= n; i++) { const u = i / n, a = a0 + (a1 - a0) * u; pts.push([(o.x || 0) + Math.cos(a) * o.r, (o.y || 0) + Math.sin(a) * o.r * (o.fy || 1)]); w.push(o.w * hump(Math.min(.985, u ** (o.lean || 1.5))) ** .8); } brush(c, pts, w, o.pal, o.line);
 }
 // 꿈실: 굵기가 변하고, 꼬리에서 머리로 색이 바뀌고, 위쪽에 광택 한 줄·아래쪽에 그늘이 있다. cols = [꼬리색, 머리색, 테]
 function silk(c, pts, w, cols, al = 1) {
  if (pts.length < 3 || al <= .01) return; const a = pts[0], b = pts[pts.length - 1], g = c.createLinearGradient(a[0], a[1], b[0], b[1] + .01); g.addColorStop(0, cols[0]); g.addColorStop(.55, mix(cols[0], cols[1], .75)); g.addColorStop(1, cols[1]);
  c.save(); c.globalAlpha *= al; c.fillStyle = cols[2]; band(c, pts, w, 1, 1.5); c.fillStyle = g; band(c, pts, w, 1, 0); c.fillStyle = mix(cols[1], cols[2], .42); c.globalAlpha *= .55; band(c, pts, w, .3, 0, .62); c.globalAlpha /= .55; c.fillStyle = '#FFFDF2'; c.globalAlpha *= .85; band(c, pts, w, .2, 0, -.34); c.restore();
 }

 /* ── 빛 ── */
 const baked = new Map(); let LITE = false;
 function glowArt(key, stops) { let im = baked.get(key); if (!im) { im = document.createElement('canvas'); im.width = im.height = 128; const g = im.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([s, v]) => q.addColorStop(s, v)); g.fillStyle = q; g.fillRect(0, 0, 128, 128); baked.set(key, im); } return im; }
 function halo(c, x, y, r, col, alpha, sy = 1) {
  if (alpha <= .01 || r < 1) return; const v = hex(col).join(), im = glowArt(col, [[0, `rgba(${v},1)`], [.18, `rgba(${v},.72)`], [.42, `rgba(${v},.3)`], [.7, `rgba(${v},.08)`], [1, `rgba(${v},0)`]]);
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= clamp(alpha); c.drawImage(im, x - r, y - r * sy, r * 2, r * 2 * sy); c.restore();
 }
 // 바닥에 비친 빛
 const pool = (c, x, y, rx, col, a) => halo(c, x, y, rx, col, a, .15);
 // 효과 뒤를 아주 옅게 가라앉힌다(밝은 낮에도 빛이 보이게). 얼룩으로 보이지 않을 만큼만
 function shade(c, x, y, rx, ry, k) { if (k <= .01) return; const im = glowArt('shade', [[0, 'rgba(38,30,84,1)'], [.4, 'rgba(40,34,88,.62)'], [.75, 'rgba(44,40,96,.16)'], [1, 'rgba(48,44,100,0)']]); c.save(); c.globalAlpha *= clamp(k); c.drawImage(im, x - rx, y - ry, rx * 2, ry * 2); c.restore(); }
 const cnt = (o, n) => Math.round(n * (o.density ?? 1));

 /* ── 흩어지는 것들: 처음에 확 튀고 공기에 걸려 느려진다(등속 없음) ── */
 // 걱정 실. aim = 튀는 쪽(각도), fan = 벌어짐
 function shed(c, o, n, reach, r, { aim = -.5, fan = 2.2, rise = 40, from = 0, till = 1, x = 0, y = 0 } = {}) {
  n = cnt(o, n); for (let i = 0; i < n; i++) { const s = from + rnd(o.seed, i + 40) * .05, q = seg(o.t, s, o.life * till * (.68 + rnd(o.seed, i + 80) * .32)); if (q <= 0 || q >= 1) continue;
   const a = aim + (rnd(o.seed, i) - .5) * fan, e = out5(q * .9), d = reach * (.3 + .7 * rnd(o.seed, i + 9)) * e, z = r * (.5 + .62 * rnd(o.seed, i + 3) ** 1.6);
   wisp(c, x + Math.cos(a) * d, y + Math.sin(a) * d - rise * q ** 1.7 * (.5 + rnd(o.seed, i + 5) * .7) + 7 * Math.sin(q * 5 + i), z * (1 - .25 * q), .14 + q * .86, o.worry, i, a + 1.6 + (rnd(o.seed, i + 12) - .5) * 3 * e); }
 }
 // 반짝임: 크기가 제각각인 네 뿔 빛. 켜졌다 꺼지며 뜬다
 function glit(c, o, n, x, y, w, h, rise, a, b, pals, max = 13) {
  n = cnt(o, n); for (let i = 0; i < n; i++) { const s = a + rnd(o.seed, i + 11) ** 1.4 * (b - a) * .6, q = seg(o.t, s, s + (b - a) * (.22 + .3 * rnd(o.seed, i + 61))); if (q <= 0 || q >= 1) continue; const z = rnd(o.seed, i + 31) ** 2.6, px = x + (rnd(o.seed, i + 21) - .5) * w + Math.sin(q * 4 + i) * 6, py = y + (rnd(o.seed, i + 51) - .5) * h - rise * out(q) * (.3 + .7 * rnd(o.seed, i + 41));
   star(c, px, py, (2.6 + max * z) * hump(q ** .7) * (.78 + .22 * Math.sin(o.t * 34 + i * 2)), pals[i % pals.length], 0, 4); }
 }
 // 별이 튀어 나가며 작아진다
 function fling(c, o, n, x, y, reach, r, a0, a1, from, to, pals, g = 60) {
  n = cnt(o, n); for (let i = 0; i < n; i++) { const s = from + rnd(o.seed, i + 71) * .05, q = seg(o.t, s, s + (to - from) * (.6 + .4 * rnd(o.seed, i + 72))); if (q <= 0 || q >= 1) continue; const a = a0 + (a1 - a0) * (i + .15 + .7 * rnd(o.seed, i + 73)) / n, d = reach * (.45 + .55 * rnd(o.seed, i + 74)) * out5(q), z = r * (.35 + .65 * rnd(o.seed, i + 75) ** 1.8), five = rnd(o.seed, i + 76) > .62;
   star(c, x + Math.cos(a) * d, y + Math.sin(a) * d + g * q * q, z * Math.min(1, q * 9) * (1 - inn(q)), pals[i % pals.length], five ? q * 4 * (i % 2 ? 1 : -1) + i : 0, five ? 5 : 4); }
 }
 const leafAt = (c, pal, i, x, y, L, rot, sy = 1, al = 1) => { if (!art.petal.im || L < 2 || al <= .01) return; const z = L / 196; c.save(); c.globalAlpha *= al; c.translate(x, y); if (sy !== 1) c.scale(1, sy); c.rotate(rot); cell(c, 'petal', LEAF[pal] * 2 + i % 2, -85 * z, -214 * z, 170 * z, 230 * z); c.restore(); };
 // 꽃 도장: 찍힐 때는 한 송이, 흩어질 때(gone 0~1)는 꽃잎이 한 장씩 떨어져 날린다
 function bloom(c, x, y, r, pal, n, rot, sy = 1, gone = 0, seed = 1, heart = true) {
  if (r < 3 || gone >= 1) return; c.save(); c.translate(x, y); c.scale(1, sy);
  for (const odd of [0, 1]) for (let i = odd; i < n; i += 2) { const g = seg(gone, rnd(seed, i) * .35, .65 + rnd(seed, i) * .35), e = out(g), a = rot + i * TAU / n, d = r * (.06 + .75 * e); leafAt(c, pal, i, Math.sin(a) * d + 26 * e * Math.sin(g * 4 + i), -Math.cos(a) * d + r * .5 * g * g / sy ** .5, r * (1 - .45 * e) * (.93 + .1 * rnd(seed, i + 5)), a + (rnd(seed, i + 9) - .5) * 4.4 * e, 1 - .5 * Math.abs(Math.sin(g * 6 + i)) * e, 1 - inn(seg(g, .55, 1))); }
  if (heart && gone < .6) { const z = r * (1 - gone / .6); halo(c, 0, 0, z * .62, '#FFE9A8', .75); for (let i = 0; i < 9; i++) { const a = i * 2.4 + rot, d = z * (.1 + .2 * rnd(seed, i + 30)); star(c, Math.cos(a) * d, Math.sin(a) * d, z * (.05 + .06 * rnd(seed, i + 20)), 'light', a, 5); } } c.restore();
 }
 // 쾅: 크게 내려와 납작 눌렸다가 제 크기로
 const slam = (t, hit = .06) => t < hit ? 1.34 - .48 * (t / hit) ** 2 : 1 - .14 * Math.cos((t - hit) * 38) * Math.exp(-(t - hit) * 16);
 // 바닥에서 솟았다가 바깥으로 눕는 꽃잎. 뒤 절반은 뒤 겹, 앞 절반은 앞 겹
 function crown(c, o, x, y, rx, ry, h, n, pals, u, frontH = .6) {
  if (u <= 0 || u >= 1) return; n = Math.round(n * .74 * (.6 + .4 * (o.density ?? 1))); const L = []; for (let i = 0; i < n; i++) { const a = (i + .5 + (rnd(4, i) - .5) * 1.1) / n * TAU; if (Math.sin(a) < 0 ? o.B : o.F) L.push([a, i]); } L.sort((p, q) => Math.sin(p[0]) - Math.sin(q[0]));
  for (const [a, i] of L) { const cs = Math.cos(a), sn = Math.sin(a), v = clamp(u * 1.18 - rnd(5, i) * .16), up = out(v / .3) * (1 - inn(seg(v, .55, 1)) * .55), H = h * (.5 + .85 * rnd(6, i)) * (sn > 0 ? frontH : 1) * up, e = out(v); leafAt(c, pals[i % pals.length], i, x + cs * rx * (.6 + .4 * e), y + sn * ry * (.6 + .4 * e) - h * .22 * inn(v) * rnd(7, i), H, cs * (.35 + 1.05 * inn(v)) + (rnd(8, i) - .5) * .8, 1, .95 * (1 - inn(seg(v, .55, 1)))); }
 }
 // 바닥 물결(그린 고리). 앞·뒤 겹 가운데 하나에만
 const ripple = (c, o, k, t0, dur, x, y, s, al = 1) => { const u = seg(o.t, t0, t0 + dur); if (u > 0) fr(c, 'floor_' + k, u, x, y, s, { al, soft: 1 }); };
 const smoke = (c, o, t0, dur, x, y, s, al = 1) => { const u = seg(o.t, t0, t0 + dur); if (u > 0) for (const d of [1, -1]) fr(c, 'dust', u, x + d * 8 * s, y, s, { sx: d, al, soft: 1 }); };
 // 부드러운 빛줄기(가장자리가 없다)
 const beam = (c, x, y, rot, s, w, al) => fr(c, 'beam', 0, x, y, s, { rot, sx: w, al, add: 1 });
 const flare = (c, o, k, t0, dur, x, y, s, rot = 0) => { const u = seg(o.t, t0, t0 + dur); if (u > 0) fr(c, 'flare_' + k, u, x, y, s, { rot, soft: 1 }); };

 const LAYERED = /^(finisher|charged|plunge|skill-|burst|purify|boss-|stagger|levelUp|portal|riposte)/;
 const K = {
  /* ── 아리: 달빛 붓자국과 별똥별 ── */
  'ari:light-1'(c, o) { const t = o.t; halo(c, 4, 0, 74, '#FFC45E', .5 * hump(seg(t, 0, .16))); if (!fr(c, 'light1', t / .26)) sweep(c, { x: -34, r: 60, fy: 1.1, a0: -1.8, a1: 1.4, head: out(t / .07), tail: out(seg(t, .06, .24)), w: 11, pal: 'ari' }); flare(c, o, 'gold', .025, .2, 14, 4, .66, o.seed); shed(c, o, 4, 62, 8, { aim: -.35 }); },
  'ari:light-2'(c, o) { const t = o.t; halo(c, 4, -8, 88, '#FFC45E', .5 * hump(seg(t, 0, .16))); if (!fr(c, 'light2', t / .27, 0, -4, 1.2)) sweep(c, { x: -30, r: 82, fy: .62, a0: 2, a1: -1.1, head: out(t / .07), tail: out(seg(t, .06, .24)), w: 13, pal: 'ari' }); flare(c, o, 'gold', .025, .22, 20, -14, .86, o.seed + 2); fling(c, o, 3, 22, -14, 84, 12, -1.5, .3, .03, .28, ['ari'], 30); shed(c, o, 5, 74, 8.5, { aim: -1.1 }); },
  'ari:finisher'(c, o) { // 마무리: 별똥별로 찌르고 → 끝에서 별이 터지고 → 뒤로 갈라지는 획 셋, 바닥이 울리고 걱정은 밀린 쪽으로 쏠려 나간다
   const t = o.t, X = 62;
   if (o.B) { shade(c, X, 0, 170, 140, .2 * out(t / .05) * (1 - seg(t, .2, .48))); halo(c, X, 0, 165, '#FFB45A', .7 * hump(seg(t, 0, .36))); pool(c, X, 43, 170, '#FFC45E', .9 * hump(seg(t, .03, .46))); ripple(c, o, 'gold', .08, .42, X, 44, .5); if (t > .045) fr(c, 'nova_gold', seg(t, .045, .43), X, -10, .74, { rot: .12, soft: 1 }); }
   if (o.F) { fr(c, 'finisher', t / .34, -6, 0, .98, { sy: 1.3 }); smoke(c, o, .07, .4, X + 6, 45, .95); for (const [a, s, at] of [[-.52, .62, .05], [.44, .56, .065], [-.2, .74, .035]]) { const u = seg(t, at, at + .3); if (u > 0) { c.save(); c.translate(X + 26, 0); c.rotate(a); fr(c, 'finisher', .1 + .9 * u, -92 * s, 0, s, { sy: .9 }); c.restore(); } }
    fling(c, o, 9, X + 6, -4, 165, 21, -1.35, .75, .06, .54, ['ari', 'light', 'ari'], 70); shed(c, o, 11, 150, 11.5, { aim: -.22, fan: 1.25, x: X - 20, rise: 26, from: .04 }); } },
  'ari:charged-1'(c, o) { const t = o.t;
   if (o.B) { shade(c, 26, 0, 200, 170, .22 * out(t / .05) * (1 - seg(t, .22, .5))); pool(c, 26, 42, 200, '#FFB45A', .8 * hump(seg(t, .02, .46))); ripple(c, o, 'gold', .06, .46, 34, 44, .66); }
   if (o.F) { halo(c, 20, 0, 140, '#FFB45A', .5 * hump(seg(t, 0, .3))); if (!fr(c, 'ch1', t / .52, -6, -8, 1.22)) sweep(c, { x: -66, r: 154, fy: 1.1, a0: -2, a1: 1.7, head: out(t / .1), tail: out(seg(t, .12, .42)), w: 22, pal: 'ari' }); flare(c, o, 'gold', .05, .32, 52, 2, 1.5, 1); smoke(c, o, .08, .42, 40, 46, 1.05); fling(c, o, 10, 46, -4, 170, 20, -1.8, .6, .08, .55, ['ari', 'light'], 80); shed(c, o, 11, 145, 12, { aim: -.6, x: 14 }); } },
  'ari:charged-2'(c, o) { // 달이 뒤에서 차오르고, 붓이 그 둘레를 한 바퀴 돌고, 달은 바람에 헤진다
   const t = o.t, X = 34, Y = -44, up = out(seg(t, .02, .15)), gone = seg(t, .24, .72);
   if (o.B) { shade(c, X, Y, 270, 240, .34 * up * (1 - gone)); beam(c, X, 60, 0, 1.1, 1.9, .85 * up * (1 - inn(seg(t, .3, .8)))); halo(c, X, Y, 250, '#FFB45A', .6 * up * (1 - gone)); fr(c, 'moon', 0, X, Y, .74 * (.62 + .38 * back(seg(t, .02, .16))) + .05 * gone, { at: gone * 10.9, al: up * .94, soft: 1 }); ripple(c, o, 'gold', .1, .6, X, 44, .95); pool(c, X, 44, 250, '#FFC45E', .7 * up * (1 - gone)); }
   if (o.F) { fr(c, 'ch2', t / .72, X, Y, 1.06, { soft: 1 }) || sweep(c, { x: X, y: Y, r: 116, a0: -3.5, a1: 2.5, head: out(t / .17), tail: .6 * inn(seg(t, .4, .85)), w: 21, pal: 'ari' }); flare(c, o, 'gold', .13, .34, X, 0, 1.5, 2); halo(c, X, -10, 150, '#FFD98A', .42 * hump(seg(t, .08, .36))); smoke(c, o, .14, .5, X, 46, 1.05); fling(c, o, 12, X, Y, 230, 22, -2.9, -.2, .14, .85, ['ari', 'light', 'ari'], 90); glit(c, o, 14, X, -30, 260, 170, 90, .2, .9, ['light', 'ari']); shed(c, o, 15, 190, 13, { aim: -1.2, fan: 3.4, rise: 70, from: .05, x: X }); } },
  'ari:plunge'(c, o) { const t = o.t; // 별똥별이 위에서 꽂히고 → 바닥이 울린다
   if (o.B) { shade(c, 0, -30, 200, 150, .24 * out(t / .05) * (1 - seg(t, .25, .56))); pool(c, 0, 0, 200, '#FFB45A', .9 * hump(seg(t, .04, .5))); if (t > .06) fr(c, 'nova_gold', seg(t, .06, .5), 0, -30, .82, { rot: .3, soft: 1 }); fr(c, 'finisher', .12 + .86 * seg(t, 0, .3), 0, -92, .92, { rot: 90 * D, sy: 1.5 }); ripple(c, o, 'gold', .08, .46, 0, 0, .66); }
   if (o.F) { flare(c, o, 'gold', .07, .3, 0, -14, 1.4, .6); halo(c, 0, -20, 130, '#FFC45E', .6 * hump(seg(t, .05, .3))); smoke(c, o, .08, .46, 0, 2, 1.15); fling(c, o, 9, 0, -8, 170, 17, -2.9, -.25, .09, .55, ['ari', 'light'], 120); shed(c, o, 9, 140, 11, { aim: -1.57, fan: 2.8, from: .06, y: -14 }); } },
  'ari:skill-attack'(c, o) { // 초승달 물결 셋이 이어 달린다. 지나간 자리에 별빛이 켜졌다 꺼진다
   const t = o.t, R = o.range || 340, runs = [[0, 1, 1.06, 4], [.085, 1, .84, -8], [.17, 1, 1.24, 0]]; if (o.stage === 3) runs.push([.4, -1, 1, 4]);
   if (o.B) for (let i = 0; i < 6; i++) pool(c, R * (.1 + i * .17), 58, 120, '#FFB45A', .5 * hump(seg(t, i * .03, .34 + i * .05)));
   if (o.B) glit(c, o, 20, R * .55, -4, R, 120, 60, .06, .88, ['light', 'ari', 'light'], 20);
   if (o.F) { for (const [at, d, s, y] of runs) { const u = seg(t, at, at + .42), e = out(u); if (u > 0) { const x = d > 0 ? 24 + (R - 30) * e : R - 20 - (R - 60) * e; fr(c, 'wave', u, x, y, s, { sx: d, soft: 1 }); halo(c, x, y, 90, '#FFB45A', .4 * (1 - u)); } } for (const [i, s] of [.17, .255, .34].entries()) flare(c, { ...o, t }, 'gold', s, .3, R - 14, [4, -14, 2][i], 1 + i * .3, i); smoke(c, o, .26, .46, R - 20, 60, .9, .8); fling(c, o, 10, R - 20, 0, 150, 20, -2.4, .9, .3, .86, ['ari', 'light'], 70); shed(c, o, 12, 150, 11, { aim: -.6, x: R * .7, from: .1 }); } },
  'ari:skill-control'(c, o) { // 꿈실이 사방에서 끌려와 느슨하게 감긴다
   const t = o.t, f = Math.min(out(t / .05), 1 - inn(seg(t, .72, .95))), R = 118 + o.stage * 16, tie = out(seg(t, .16, .34)), V = ['#6B45B8', '#D9BEFF', '#2E1B58'], G = ['#B98AF0', '#FFE08A', '#4A2450'];
   if (o.B) { shade(c, 0, 0, R, 130, .28 * f); halo(c, 0, 0, 140, '#A874EE', .55 * f); pool(c, 0, 42, 180, '#C9A4FF', .8 * f); ripple(c, o, 'vio', .16, .55, 0, 44, .52); }
   for (let i = 0; i < 5; i++) { const d = i % 2 ? 1 : -1; if (!(d > 0 ? o.F : o.B)) continue; const y0 = -92 + i * 34, p = [], w = [], h = out(seg(t, i * .012, .2 + i * .012)), a0 = inn(seg(t, .07 + i * .014, .38)); if (h - a0 < .04) continue; for (let k = 0; k <= 18; k++) { const u = a0 + (h - a0) * k / 18, s = 1 - u; p.push([d * (22 + R * s ** 1.4), y0 * (.3 + .7 * s) + Math.sin(u * 4 + i * 2) * 20 * s]); w.push((2.4 + 3.2 * rnd(3, i)) * hump(.04 + k / 18 * .94) ** .7); } silk(c, p, w, i % 3 === 2 ? G : V, f); }
   const loose = 1 + .9 * (1 - out(seg(t, .08, .3))) + .05 * Math.sin(t * 9); for (const [y, r, tilt, col, ph, wd] of [[12, 57, -.16, V, .4, 5.4], [27, 62, .1, G, 2.6, 4.6]]) { c.save(); c.translate(0, y); c.rotate(tilt + (1 - tie) * .9); for (const side of [0, 1]) if (side ? o.F : o.B) { const p = [], w = []; for (let k = 0; k <= 20; k++) { const a = Math.PI * (side ? 0 : 1) + Math.PI * k / 20; p.push([Math.cos(a) * r * loose, Math.sin(a) * r * .26 * loose]); w.push(wd * (.5 + .5 * Math.sin(a + ph)) ** .8 + .8); } silk(c, p, w, col, f * out(seg(t, .1, .2))); } c.restore(); }
   if (o.F) { flare(c, o, 'gold', .2, .3, 0, -8, .95, 1); halo(c, 0, -6, 90, '#D9BEFF', .5 * hump(seg(t, .16, .5))); glit(c, o, 12, 0, 0, 170, 110, 70, .2, .95, ['control', 'light']); shed(c, o, 6, 90, 9, { aim: -1.57, fan: 3, from: .2 }); } },
  /* ── 포포: 꽃 도장과 북 울림 ── */
  'popo:light-1'(c, o) { const t = o.t; halo(c, 14, -10, 74, '#8DF0D2', .4 * hump(seg(t, 0, .16))); flare(c, o, 'mint', .03, .2, 16, -12, .78, o.seed); bloom(c, 16, -14, 37 * slam(t, .045), 'popo', 5, -.2, 1, seg(t, .085, .28), o.seed); shed(c, o, 4, 60, 8, { aim: -.4 }); },
  'popo:light-2'(c, o) { const t = o.t; halo(c, 12, -16, 88, '#FFC2B0', .4 * hump(seg(t, 0, .16))); flare(c, o, 'mint', .03, .22, 12, -16, .92, o.seed + 1); bloom(c, 14, -30 + 14 * out(t / .05), 50 * slam(t, .045), 'coral', 6, .35, .78, seg(t, .09, .28), o.seed + 3); fling(c, o, 3, 18, -16, 84, 12, -1.5, .3, .03, .28, ['coral'], 30); shed(c, o, 5, 72, 8.5, { aim: -1.2 }); },
  'popo:finisher'(c, o) { // 두 겹 물결로 밀어내고 → 큰 꽃 도장이 찍히며 터진다
   const t = o.t, X = 60;
   if (o.B) { shade(c, X, 0, 170, 140, .2 * out(t / .05) * (1 - seg(t, .2, .48))); halo(c, X, 0, 160, '#5FD8C0', .55 * hump(seg(t, 0, .36))); pool(c, X, 43, 170, '#8DF0D2', .8 * hump(seg(t, .03, .46))); ripple(c, o, 'mint', .08, .42, X, 44, .5); flare(c, o, 'mint', .05, .34, X, -4, 1.75, .3); bloom(c, X, -6, 74 * slam(t, .07), 'coral', 7, .2, 1, seg(t, .16, .5), 5, false); }
   if (o.F) { for (const [i, s] of [0, .055, .11].entries()) { const u = seg(t, s, s + .34); if (u > 0) fr(c, 'wave_mint', u, 6 + (54 + i * 34) * out(u), 0, .72 + i * .27, { soft: 1 }); } if (t > .05) bloom(c, X, -6, 50 * slam(t - .05, .05), 'popo', 6, -.2, 1, seg(t, .15, .46), 6); smoke(c, o, .07, .4, X + 6, 45, .95); fling(c, o, 8, X + 6, -4, 165, 20, -1.35, .75, .06, .54, ['popo', 'coral'], 70); shed(c, o, 11, 150, 11.5, { aim: -.22, fan: 1.25, x: X - 20, rise: 26, from: .04 }); } },
  'popo:charged-1'(c, o) { const t = o.t; c.translate(6, -22);
   if (o.B) { shade(c, 0, 0, 170, 150, .24 * out(t / .05) * (1 - seg(t, .2, .46))); halo(c, 0, 0, 170, '#5FD8C0', .5 * hump(seg(t, 0, .4))); flare(c, o, 'mint', .04, .34, 0, 0, 1.9, .3); bloom(c, 0, 0, 114 * slam(t, .065), 'popo', 7, .1 + t * .3, 1, seg(t, .15, .48), 2); ripple(c, o, 'mint', .06, .4, 0, 66, .5); }
   crown(c, o, 0, 64, 92, 15, 40, 9, ['coral', 'popo'], seg(t, .06, .47)); if (o.F) { smoke(c, o, .07, .38, 0, 68, .95); fling(c, o, 8, 0, 0, 140, 16, -2.8, -.3, .07, .48, ['coral', 'popo']); shed(c, o, 9, 124, 11, { aim: -.7 }); } },
  'popo:charged-2'(c, o) { // 산호꽃 도장, 이어 민트꽃 도장. 두 번째가 더 세다
   c.translate(20, -50); const t = o.t, f = 1 - inn(seg(t, .4, .85));
   if (o.B) { shade(c, 0, 0, 270, 230, .32 * f * out(t / .06)); beam(c, 0, 100, 0, 1, 2.1, .55 * f * out(seg(t, .12, .2))); halo(c, 0, 0, 240, '#5FD8C0', .5 * f); c.save(); c.globalAlpha *= .3 + .6 * seg(t, .02, .08); bloom(c, 0, 0, 122 * slam(t, .07), 'coral', 9, .2 + t * .2, 1, seg(t, .28, .8), 3, false); c.restore(); flare(c, o, 'mint', .16, .42, 0, 0, 2.5, .5); if (t > .11) bloom(c, 0, 0, 90 * slam(t - .11, .065), 'popo', 7, -t * .2, 1, seg(t, .36, .9), 8); ripple(c, o, 'mint', .06, .5, 0, 94, .8); ripple(c, o, 'mint', .18, .66, 0, 95, 1.15); pool(c, 0, 94, 270, '#8DF0D2', .7 * f); }
   crown(c, o, 0, 93, 130, 20, 62, 12, ['popo', 'coral'], seg(t, .06, .6), .5); crown(c, o, 0, 95, 220, 27, 50, 15, ['coral', 'popo'], seg(t, .18, .84), .65);
   if (o.F) { smoke(c, o, .16, .55, 0, 97, 1.4); halo(c, 0, 20, 150, '#BFFBE6', .4 * hump(seg(t, .1, .4))); fling(c, o, 13, 0, 0, 240, 24, -2.95, -.2, .16, .88, ['coral', 'popo', 'light'], 90); glit(c, o, 12, 0, 0, 280, 170, 90, .2, .9, ['popo', 'coral']); shed(c, o, 15, 190, 13, { aim: -1.3, fan: 3.2, rise: 70, from: .05 }); } },
  'popo:plunge'(c, o) { const t = o.t;
   if (o.B) { pool(c, 0, 0, 200, '#8DF0D2', .8 * hump(seg(t, .02, .5))); bloom(c, 0, -3, 140 * slam(t, .05), 'popo', 9, .2, .22, seg(t, .22, .56), 4, false); bloom(c, 0, -4, 80 * slam(t, .05), 'coral', 7, 0, .22, seg(t, .26, .56), 6); ripple(c, o, 'mint', .04, .48, 0, 0, .74); }
   crown(c, o, 0, -1, 130, 17, 50, 12, ['popo', 'coral'], seg(t, .04, .54)); if (o.F) { flare(c, o, 'mint', .03, .28, 0, -14, 1.3, .3); smoke(c, o, .04, .48, 0, 2, 1.25); fling(c, o, 9, 0, -8, 170, 18, -2.9, -.25, .05, .55, ['coral', 'popo'], 120); shed(c, o, 9, 140, 11, { aim: -1.57, fan: 2.8, y: -14 }); } },
  'popo:skill-attack'(c, o) { const t = o.t, R = o.range || 220; // 발밑에 큰 꽃이 찍히고 꽃잎이 둘레로 솟아 번진다
   if (o.B) { shade(c, 0, -30, R * 1.3, 140, .28 * out(t / .06) * (1 - seg(t, .4, .8))); pool(c, 0, 0, R * 1.3, '#8DF0D2', .85 * hump(seg(t, 0, .85))); bloom(c, 0, 0, R * .78 * slam(t, .07), 'popo', 11, .15, .2, seg(t, .3, .88), 4, false); bloom(c, 0, -1, R * .44 * slam(t, .07), 'coral', 8, 0, .2, seg(t, .34, .88), 6); ripple(c, o, 'mint', .06, .5, 0, 0, R / 260); ripple(c, o, 'mint', .2, .6, 0, 0, R / 205); }
   crown(c, o, 0, 0, R * .55, R * .09, 92, 12, ['popo', 'coral'], seg(t, .06, .58), .4); crown(c, o, 0, 2, R, R * .14, 78, 18, ['coral', 'popo'], seg(t, .16, .8), .5); if (o.stage === 3) crown(c, o, 0, 4, R * 1.27, R * .18, 66, 22, ['popo', 'popo', 'coral'], seg(t, .3, .88), .55);
   if (o.F) { flare(c, o, 'mint', .06, .34, 0, -20, 1.8, .4); smoke(c, o, .07, .55, 0, 3, 1.6); fling(c, o, 8 + o.stage * 2, 0, -14, R * 1.05, 24, -3, -.14, .08, .86, ['coral', 'popo'], 150); glit(c, o, 12, 0, -40, R * 1.8, 80, 90, .15, .88, ['popo', 'coral']); shed(c, o, 10, R * .9, 11, { aim: -1.57, fan: 2.9, y: -20 }); } },
  'popo:skill-control'(c, o) { // 바닥 북이 눌렸다 튀며 바람 실이 어둑이를 받쳐 올린다
   const t = o.t, f = Math.min(out(t / .05), 1 - inn(seg(t, .72, .95))), LH = o.stage === 3 ? 120 : 90, lift = o.lift ?? LH * hump(seg(o.real ?? t, .08, .88)), V = ['#6B45B8', '#E2CBFF', '#2E1B58'], Q = ['#C9608E', '#FFD2C4', '#4A2440'];
   if (o.B) { shade(c, 0, -20, 190, 170, .26 * f); beam(c, 0, 46, 0, .62, 2.4, .7 * f * out(seg(t, .06, .2))); halo(c, 0, -10 - lift * .4, 150, '#A874EE', .5 * f); pool(c, 0, 42, 210, '#C9A4FF', .85 * f); bloom(c, 0, 42, 118 * slam(t, .06), 'control', 9, .2, .2, seg(t, .45, .95), 3, false); }
   if (o.B) for (const s of [.05, .22]) ripple(c, o, 'vio', s, .55, 0, 45, .7 + s);
   for (let k = 0; k < 2; k++) { const h = out(seg(t, .06 + k * .05, .34 + k * .05)), a0 = inn(seg(t, .4 + k * .06, .9)); if (h - a0 < .05) continue; let was = null, runs = []; for (let j = 0; j <= 40; j++) { const u = a0 + (h - a0) * j / 40, a = k * 2.1 + u * (5.4 + k) + t * 5, r = (76 - 30 * u) * (1 - .12 * k), side = Math.sin(a) >= 0, q = [Math.cos(a) * r, 42 - (lift + 46) * u * (.86 + .1 * k) + Math.sin(a) * r * .2], z = (1.7 + 1.5 * rnd(9, k)) * hump(.03 + j / 40 * .95) ** .7 + .3; if (side !== was) { const last = runs[runs.length - 1]; runs.push({ side, p: last ? [last.p[last.p.length - 1]] : [], w: last ? [last.w[last.w.length - 1]] : [] }); was = side; } const r_ = runs[runs.length - 1]; r_.p.push(q); r_.w.push(z); } for (const r of runs) if (r.side ? o.F : o.B) silk(c, r.p, r.w, k === 1 ? Q : V, f); }
   crown(c, o, 0, 44, 130, 18, 44, 10, ['control', 'coral'], seg(t, .04, .62)); if (o.F) { flare(c, o, 'mint', .05, .3, 0, 26, 1.2, .3); smoke(c, o, .05, .45, 0, 46, 1.1, .8); fling(c, o, 8, 0, 30, 150, 17, -2.6, -.5, .07, .8, ['control', 'coral'], 60); shed(c, o, 8, 130, 10, { aim: -1.57, fan: 1.6, y: 20 }); } },
  /* ── 두 사람이 같은 뼈대 ── */
  'skill-guard'(c, o) { // 연꽃 꽃잎이 뒤에서 감싸 오른다. 지키는 동안은 뒤에만 옅게 남아 주인공이 그대로 보인다
   const t = o.t, P2 = o.hero === 'popo', n = 3 + o.stage * 2, open = o.hold ? 1 : back(seg(t, 0, .2)), f = o.hold ? .5 + Math.sin(t * 2.6) * .07 : 1 - inn(seg(t, .5, .85)) * .5, sway = Math.sin(t * 2.1) * .03;
   if (o.B) { if (!o.hold) { shade(c, 0, -70, 190, 170, .26 * out(t / .06) * (1 - seg(t, .4, .8))); beam(c, 0, 6, 0, .7, 2.6, .6 * hump(seg(t, .02, .7))); } halo(c, 0, -64, 160, '#5DB6EE', (o.hold ? .34 : .6) * f); pool(c, 0, 3, 180, '#9ADBFA', (o.hold ? .45 : .9) * f);
    const order = [...Array(n).keys()].sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2)); for (const i of order) { const u = (i - (n - 1) / 2) / ((n - 1) / 2); leafAt(c, 'guard', i, u * 16, 6, 182 * (1 - Math.abs(u) * .26) * open, u * 58 * D * open + sway * (1 + Math.abs(u)), 1, f); }
    if (!o.hold) { ripple(c, o, 'blue', .05, .55, 0, 3, .66); if (P2) ripple(c, o, 'blue', .2, .55, 0, 3, .9); } }
   if (o.F) { for (const u of [-1, -.6, .6, 1]) leafAt(c, 'guard', u > 0 ? 1 : 0, u * 44, 9, 62 * open, u * 66 * D * open - sway, 1, f * .9); if (!o.hold) { halo(c, 0, -60, 100, '#CFF1FF', .4 * hump(seg(t, .04, .4))); glit(c, o, 14, 0, -50, 180, 120, 100, .05, .85, ['guard', P2 ? 'coral' : 'light'], 15); } else glit(c, { ...o, t: t % 1.6, seed: 1 + (t / 1.6 | 0) }, 5, 0, -40, 150, 90, 40, 0, 1.6, ['guard', 'light'], 8); } },
  burst(c, o) { // 빛이 모였다가(0~.12) 달이 떠오르고, 세 번 울린다(.12 · .3 · .54 — 마지막이 가장 세다). 달은 바람에 헤져 별이 된다
   const t = o.t, P2 = o.hero === 'popo', up = out(seg(t, .04, .34)), y = -40 - 158 * up, gone = seg(t, .72, 1.42), f = 1 - inn(seg(t, .85, 1.4)), kick = [.12, .3, .54].reduce((m, s, i) => Math.max(m, t > s ? (.45 + .275 * i) * Math.exp(-(t - s) * 7) : 0), 0), W = P2 ? 'mint' : 'gold', wm = P2 ? '#5FD8C0' : '#FFB45A', BM = o.beam ?? 1, fb = 1 - out(seg(t, .72, 1.15));
   if (o.B) {
    glit(c, { ...o, seed: 6 }, 34, 0, -330, 1300, 420, 20, .06, 1.5, P2 ? ['light', 'light', 'coral'] : ['light'], 22);
    halo(c, 0, y, 400 + 90 * kick, wm, (.5 + .35 * kick) * fb * up);
    for (let i = 0; i < (LITE ? 4 : 7); i++) { const a = (-66 + i * (LITE ? 44 : 22)) * D + (rnd(2, i) - .5) * .16 + Math.sin(t * 1.3 + i) * .05; beam(c, 0, y, a, 1.02, 1.1 + rnd(3, i), BM * fb * up * (.22 + .34 * rnd(4, i) + .4 * kick)); }
    for (const d of [-1, 1]) beam(c, 0, y, d * (14 + 74 * back(seg(t, .2, .66))) * D, 1.16, 2.2, BM * fb * out(seg(t, .14, .24)) * (.62 + .4 * kick));
    if (P2) { bloom(c, 0, y, 168 * back(up) * (1 + .05 * kick), 'coral', 9, t * .22, 1, gone, 3, false); bloom(c, 0, y, 122 * back(up) * (1 + .07 * kick), 'popo', 7, -t * .18, 1, seg(t, .8, 1.45), 8); } else fr(c, 'moon', 0, 0, y, 1.02 * (.45 + .55 * back(up)) * (1 + .035 * kick) + .06 * gone, { at: gone * 10.9, al: out(seg(t, .03, .12)), soft: 1 });
    pool(c, 0, 0, 660, wm, (.5 + .5 * kick) * f); ripple(c, o, W, .12, .5, 0, 2, 1.05); ripple(c, o, W, .3, .56, 0, 2, 1.45); ripple(c, o, W, .54, .75, 0, 3, 2.15); if (!LITE) ripple(c, o, W, .6, .8, 0, 3, 1.5, .7);
   }
   if (P2) crown(c, o, 0, 2, 440, 46, 92, 24, ['popo', 'coral'], seg(t, .54, 1.3), .65);
   if (o.F) { if (t < .14) fr(c, 'release', clamp(.62 - t / .14 * .62, .01, .99), 0, -58, 1.15, { al: .8 * seg(t, 0, .04), soft: 1 }); flare(c, o, W, .1, .3, 0, -56, 1.3, .3); flare(c, o, W, .53, .42, 0, -50, 2.6, 1.2); halo(c, 0, -56, 230, P2 ? '#BFFBE6' : '#FFD98A', .3 * kick); smoke(c, o, .54, .7, 0, 4, 2.2, .85); smoke(c, o, .14, .45, 0, 3, 1.2, .7); fling(c, o, 22, 0, -30, 560, 28, -3.05, -.09, .54, 1.5, P2 ? ['popo', 'coral', 'light'] : ['ari', 'light', 'light'], 210); glit(c, o, 22, 0, -90, 1040, 210, 120, .3, 1.48, P2 ? ['popo', 'coral'] : ['light', 'ari'], 17); }
  },
  /* 정화: 걱정 실이 몸을 감았다가 → 풀려 양옆으로 감겨 오르며 금빛이 되고 → .56 에 별과 달이 활짝 터지고 → 기억 조각(별빛 실)이 주인공 가슴으로 흘러든다.
     밝은 낮에도 읽히게 흰 빛 대신 색과 짙은 테로 그린다. 머리 위(글자 자리)는 양옆으로 비켜 간다. 원점 = 몸 가운데, size = 키, to = [주인공까지 dx, dy] */
  purify(c, o) {
   const big = o.kind === 'boss-purify', S = (o.size || 90) / 90, t = o.t * (big ? .56 / 1.05 : 1), z = 1 / Math.sqrt(Math.max(.8, S)), P2 = o.hero === 'popo', W = P2 ? 'mint' : 'gold', q = { ...o, t, life: 2.1 }, glow = out(seg(t, .3, .58)) * (1 - inn(seg(t, .9, 1.7))), hit = hump(seg(t, .46, .9)), C = { night: ['#4A3A8C', '#8E72D8'], sea: ['#2A6278', '#72B8C4'], leaf: ['#5C5232', '#A4B06A'], oven: ['#80401E', '#D88E54'] }[o.worry] || ['#4A3A8C', '#8E72D8'], gone = seg(t, .82, 1.32);
   c.save(); c.scale(S, S);
   if (o.B) { shade(c, 0, 0, 170, 140, .34 * out(t / .1) * (1 - seg(t, .8, 1.5))); halo(c, 0, 0, 190, '#FF9A3C', .5 * glow); pool(c, 0, 46, 170, '#FFB45A', glow);
    if (t > .47) fr(c, 'moon', 0, 0, -10, .60 * (.4 + .6 * back(seg(t, .47, .64))) + .04 * gone, { at: gone * 10.9, al: .96 * seg(t, .47, .52), soft: 1 });
    ripple(c, q, W, .5, .75, 0, 46, .8); ripple(c, q, P2 ? 'mint' : 'gold', .64, .8, 0, 46, .55, .8); }
   for (let k = 0; k < (big ? 6 : 4); k++) { // 꿈실: 몸을 감은 고리(뒤쪽은 뒤 겹) → 풀리며 좌우로 감겨 오른다. 가닥마다 굵기·높이·늦음이 다르다
    const lag = k * .05, h = out(seg(t, .02 + lag, .3 + lag)), a0 = inn(seg(t, .46 + lag, .98 + lag)), al = 1 - inn(seg(t, .74 + lag, 1 + lag)); if (h - a0 < .05 || al <= 0) continue;
    const d = k % 2 ? -1 : 1, j2 = k >> 1, w0 = (6.2 - j2 * 1.4 + 2 * rnd(6, k)) * z * (big ? .62 : 1), gold = seg(t, .22 + lag, .5 + lag), un = out(seg(t, .2 + lag, .6 + lag)), tilt = d * (.34 + .16 * j2), M = 40, runs = []; let was = null, last = null;
    for (let j = 0; j <= M; j++) { const u = a0 + (h - a0) * j / M, a = 2.6 + k * 1.9 + u * (3.5 + .8 * rnd(5, k)), ca = Math.cos(a) * 54, sa = Math.sin(a), wx = ca, wy = (j2 ? 16 : -8) + ca * Math.sin(tilt) + sa * 15, up = 160 + 44 * rnd(9, k) - j2 * 40, turn = u * (8.4 + 1.6 * j2) - t * 5 + k * 1.7, fx = d * (58 + 22 * u + (30 - 17 * u) * Math.cos(turn)), fy = 42 - up * u * (.3 + .7 * un) + 9 * Math.sin(turn), m = un * clamp(.3 + u * 1.3), p = [wx + (fx - wx) * m, wy + (fy - wy) * m], w = w0 * hump(.02 + j / M * .96) ** .75 * (.62 + .38 * Math.sin(turn + 1)) + .25, side = m > .5 ? Math.sin(turn) > -.3 : sa >= 0;
     if (side !== was) { runs.push({ side, p: last ? [last[0]] : [], w: last ? [last[1]] : [] }); was = side; } runs[runs.length - 1].p.push(p); runs[runs.length - 1].w.push(w); last = [p, w]; }
    const col = [mix(C[0], P2 && k % 2 ? '#2FB3A6' : '#F08A2A', gold), mix(C[1], P2 && k % 2 ? '#B4F6E0' : '#FFE08A', gold), mix('#241A4A', '#5B2C12', gold)]; for (const r of runs) if (r.side ? o.F : o.B) silk(c, r.p, r.w, col, al * (r.side ? 1 : .9)); }
   if (o.B && t > .49) fr(c, 'nova_gold', seg(t, .49, 1), 0, -20, big ? .82 : .98, { rot: -.05, soft: 1 });
   if (o.F) { halo(c, 0, 0, 70, '#FFE9A8', .4 * hit);
    const n = cnt(o, big ? 30 : 15); for (let i = 0; i < n; i++) { const s = rnd(o.seed, i) * .5, v = seg(t, s, s + .7 + .3 * rnd(o.seed, i + 4)); if (v <= 0 || v >= 1) continue; const a = rnd(o.seed, i + 7) * TAU, r = 40 + 66 * out5(v) * (.4 + .6 * rnd(o.seed, i + 8)); wisp(c, Math.cos(a) * r * 1.1, Math.sin(a) * r * (Math.sin(a) < 0 ? .42 : .72) - 14 * v ** 1.8, (6 + 7 * rnd(o.seed, i + 5) ** 1.6) * z, v, o.worry, i, a + v * 2); }
    for (const [a0, a1, sd] of [[-3.6, -2.45, 0], [-.7, .45, 3]]) fling(c, { ...q, seed: o.seed + sd }, big ? 10 : 7, 0, -6, 175, 22 * z, a0, a1, .52, 1.35, P2 ? ['coral', 'popo', 'ari'] : ['ari', 'ari', 'light'], 60); // 가운데 위는 글자 자리라 양옆으로만
    if (P2) for (let i = 0; i < 8; i++) { const v = seg(t, .52 + i * .015, 1.6); if (v > 0 && v < 1) { const a = i < 4 ? -3.4 + i * .3 : -.65 + (i - 4) * .3, r = 128 * out5(v); leafAt(c, i % 2 ? 'popo' : 'coral', i, Math.cos(a) * r + 9 * Math.sin(v * 7 + i), Math.sin(a) * r * .8 + 70 * v * v, 34 * z * Math.min(1, v * 8), a + 1.6 + v * 5 * (i % 2 ? 1 : -1), 1 - .6 * Math.abs(Math.sin(v * 9 + i)), 1 - inn(seg(v, .6, 1))); } } }
   c.restore();
   if (o.F) { // 기억 조각: 별이 실 꼬리를 끌며 위로 한 번 떠올랐다가 주인공에게 빨려 든다(처음 느리고 끝에 빠르게)
    const [tx, ty] = o.to || [-120, -34], N = big ? 9 : 5; for (let i = 0; i < N; i++) { const s0 = .62 + i * (big ? .07 : .115), v = seg(t, s0, s0 + .8 - i * (big ? .03 : .05)); if (v <= 0) continue; const sx = (i % 2 ? 1 : -1) * (30 + 34 * rnd(8, i)) * S, sy = (14 - 30 * rnd(7, i)) * S, side = i % 2 ? 1 : -1, kx = sx + side * [30, 62, 8, 88, 46][i % 5] * S, ky = sy - [44, 34, -26, 62, -14][i % 5] * Math.sqrt(S), at = p => { const e = p * p * (1.6 - .6 * p), m = 1 - e; return [m * m * sx + 2 * m * e * kx + e * e * tx, m * m * sy + 2 * m * e * ky + e * e * ty]; };
     if (v < 1) { const v0 = Math.max(0, v - .26 * (.4 + v)), p = [], w = []; for (let j = 0; j <= 14; j++) { p.push(at(v0 + (v - v0) * j / 14)); w.push(.4 + (i % 2 ? 3.6 : 5) * (j / 14) ** 1.3); } silk(c, p, w, P2 && i % 2 ? ['#FF8E7C', '#FFE0D4', '#5A2440'] : ['#F08A2A', '#FFE9A0', '#5B2C12'], Math.min(1, v * 6)); const [x, y] = at(v); halo(c, x, y, 26, '#FFC45E', .6); star(c, x, y, (i % 2 ? 11.5 : 16) * Math.min(1, v * 6) * (1 - .3 * v), P2 && i % 2 ? 'coral' : 'ari', v * 5 + i, 5); } }
    const got = seg(t, 1.36, 1.36 + .55); if (got > 0 && got < 1) { halo(c, tx, ty, 74, '#FFB45A', .75 * hump(got ** .6)); fr(c, 'flare_' + W, got, tx, ty, .62, { soft: 1 }); glit(c, { ...q, seed: 5 }, 7, tx, ty - 6, 70, 80, 40, 1.36, 2.05, ['ari', P2 ? 'popo' : 'light'], 11); } }
  },
  stagger(c, o) { const t = o.t, S = (o.size || 250) / 250; c.save(); c.scale(S, S); // 보스의 걱정이 한 겹 벗겨진다
   if (o.B) { shade(c, 0, -10, 280, 230, .3 * out(t / .06) * (1 - seg(t, .4, 1))); halo(c, 0, 0, 280, '#FFB45A', .6 * hump(seg(t, 0, .9))); const u = seg(t, .04, .8); fr(c, 'release', u, 0, -6, 1.7, { soft: 1, al: 1 }); pool(c, 0, 130, 300, '#FFC45E', .7 * (1 - seg(t, .3, 1.1))); ripple(c, o, 'gold', .08, .75, 0, 130, 1.15); }
   if (o.F) { fr(c, 'ch2', seg(t, .02, .62), 0, 0, 1.45, { soft: 1, al: .92 }); flare(c, o, 'gold', .06, .42, 0, 0, 2.2, .7); smoke(c, o, .1, .7, 0, 134, 1.8, .8); fling(c, o, 14, 0, 0, 260, 26, -3.1, 0, .08, 1.15, ['ari', 'light'], 120); shed(c, o, 26, 250, 20, { aim: -1.57, fan: 4.6, rise: 90 }); glit(c, o, 12, 0, 20, 330, 230, 80, .2, 1.2, ['light', 'ari'], 18); } c.restore(); },

  /* ── 작은 것들(2판에는 없던 것) ── */
  tick(c, o) { const t = o.t; flare(c, o, o.hero === 'popo' ? 'mint' : 'gold', 0, .19, 0, 0, .55, o.seed); halo(c, 0, 0, 52, o.hero === 'popo' ? '#8DF0D2' : '#FFC45E', .4 * hump(t / .15)); shed(c, o, 3, 58, 7.5, { aim: -1, rise: 20 }); },
  dust(c, o) { const n = o.count || 4, s = .85 + Math.min(.5, n * .035); smoke(c, o, 0, .36, 0, 3, s); },
  glint(c, o) { const p2 = o.hero === 'popo'; halo(c, 0, 0, 60, p2 ? '#8DF0D2' : '#FFD98A', .7 * hump(o.t / .3)); flare(c, o, p2 ? 'mint' : 'gold', .02, .28, 0, 0, .75, .5); star(c, 0, 0, 18 * hump((o.t / .32) ** .7), p2 ? 'popo' : 'ari', o.t * 2, 4); },
  levelUp(c, o) { const t = o.t, f = 1 - inn(seg(t, .6, 1.1)); if (o.B) { shade(c, 0, -70, 190, 170, .3 * out(t / .1) * f); if (t > .2) fr(c, 'nova_gold', seg(t, .2, .72), 0, -78, .86, { soft: 1 }); halo(c, 0, -70, 190, '#FFB45A', .6 * f * out(seg(t, .05, .25))); beam(c, 0, 6, 0, .95, 2, .9 * f * out(seg(t, .04, .2))); ripple(c, o, 'gold', .12, .6, 0, 3, .62); ripple(c, o, 'gold', .3, .7, 0, 3, .95); const u = seg(t, .2, .85); if (u > 0) fr(c, 'release', u, 0, -66, .95, { soft: 1 }); } if (o.F) { smoke(c, o, .12, .5, 0, 3, .95, .8); fling(c, o, 10, 0, -60, 170, 21, -3, -.14, .22, 1.05, ['ari', 'light', 'coral'], 60); glit(c, o, 18, 0, -30, 150, 60, 170, .06, 1.1, ['light', 'ari'], 15); } },
  riposte(c, o) { const t = o.t, e = out(t / .34), a = 1 - inn(seg(t, .08, .34)); if (o.B) { halo(c, 0, -64, 190, '#5DB6EE', .7 * a); for (let i = 0; i < 9; i++) { const u = (i - 4) / 4; leafAt(c, 'guard', i, u * (18 + 46 * e), 6 - 24 * e, 186 * (1 - Math.abs(u) * .24), u * 66 * D * (1 + .35 * e), 1, a); } ripple(c, o, 'blue', .02, .32, 0, 3, .75); } if (o.F) { flare(c, o, 'mint', 0, .3, 34, -60, 1.5, .2); fling(c, o, 7, 34, -60, 130, 16, -1.7, .7, .01, .33, ['guard', 'light'], 30); } },
  hurt(c, o) { const t = o.t; halo(c, 0, -52, 100, '#FF8E7C', .55 * hump(t / .24)); fr(c, 'release', seg(t, 0, .3), 0, -52, .46, { al: .9, soft: 1 }); shed(c, { ...o, density: 1 }, 7, 86, 10.5, { aim: -2.4, fan: 2.6, rise: 14, y: -52 }); fling(c, o, 4, 0, -52, 84, 13, -2.9, -1.2, .01, .34, ['coral', 'light'], 60); }, // 놀란 별이 튀고 걱정 실이 달라붙었다 떨어진다
  dash(c, o) { const p2 = o.hero === 'popo'; fr(c, 'dust', seg(o.t, 0, .3), -10, 2, .95, { sx: -1, al: .9, soft: 1 }); const p = [], w = [], h = out(o.t / .09), a0 = inn(seg(o.t, .04, .3)); for (const [y, l, z] of [[-74, 120, 3.4], [-48, 164, 4.8], [-24, 104, 2.8]]) { if (h - a0 < .05) break; p.length = w.length = 0; for (let k = 0; k <= 12; k++) { const u = a0 + (h - a0) * k / 12; p.push([-l + (l - 16) * u, y + Math.sin(u * 3 + y) * 4]); w.push(z * hump(.02 + k / 12 * .94) ** .8 * (.3 + .7 * k / 12)); } silk(c, p, w, p2 ? ['#2FB3A6', '#D8FFF0', '#2F8E86'] : ['#F0A040', '#FFF0B8', '#C07A2C'], .85 * (1 - inn(o.t / .3))); } glit(c, o, 5, -50, -46, 110, 60, 10, 0, .3, [p2 ? 'popo' : 'light'], 10); },
  jump(c, o) { if (o.stage < 2) smoke(c, o, 0, .32, 0, 3, .9); else { ripple(c, o, o.hero === 'popo' ? 'mint' : 'gold', 0, .32, 0, 4, .42); fling(c, o, 6, 0, 4, 78, 14, .3, 2.8, 0, .32, [o.hero, 'light'], 40); } },
  pickup(c, o) { flare(c, o, 'gold', 0, .32, 0, 0, .7, .3); halo(c, 0, 0, 62, '#FFB45A', .7 * hump(o.t / .34)); star(c, 0, -20 * out(o.t / .3), 19 * back(seg(o.t, 0, .12)) * (1 - inn(seg(o.t, .2, .4))), 'ari', o.t * 3, 5); fling(c, o, 7, 0, 0, 74, 14, -2.9, -.2, .01, .42, ['ari', 'light'], 24); },
  portal(c, o) { const t = o.t, f = Math.min(out(t / .1), 1 - inn(seg(t, .5, .9))); if (o.B) { shade(c, 0, -60, 170, 150, .26 * hump(o.t / .9)); halo(c, 0, -60, 170, '#FFD98A', .75 * f); beam(c, 0, 6, 0, .56, 2.8, f); ripple(c, o, 'gold', .1, .7, 0, 3, .6); } if (o.F) glit(c, o, 24, 0, -20, 130, 60, 190, 0, .9, ['light', 'ari', 'coral'], 15); },
  'boss-rise'(c, o) { const t = o.t, S = (o.size || 250) / 250; c.save(); c.scale(S, S); // 걱정이 바닥에서 피어올라 몸이 된다(예비) → 한 번 크게 울린다. 원점 = 몸 가운데
   if (o.B) { shade(c, 0, 0, 300, 250, .55 * out(seg(t, 0, .5)) * (1 - seg(t, .8, 1.5))); ripple(c, o, 'vio', .02, .7, 0, 130, .9, .8); ripple(c, o, 'vio', .6, .85, 0, 130, 1.5); }
   const n = cnt(o, 34); for (let i = 0; i < n; i++) if (i % 2 ? o.F : o.B) { const s = rnd(1, i) * .4, v = seg(t, s, s + .55 + .3 * rnd(2, i)), a = rnd(3, i) * TAU; if (v > 0 && v < 1) wisp(c, Math.cos(a + v * 1.4) * 210 * (1 - out(v)) + Math.cos(a) * 40, 130 - 200 * v * rnd(4, i) + Math.sin(a) * 20, (13 + 18 * rnd(5, i)) * hump(.15 + v * .85), .42 * v, o.worry, i, a + v * 3); }
   if (o.F) { smoke(c, o, .6, .8, 0, 134, 2.1, .9); shed(c, o, 14, 300, 19, { aim: -1.57, fan: 3.6, from: .6, rise: 60 }); } c.restore(); }
 };
 K['boss-purify'] = K.purify;

 // 떠 있는 알갱이가 가장 많을 때의 수(density 1). 넘치면 plan() 이 사다리 아래쪽부터 줄인다
 const LOAD = { tick: 3, 'light-1': 4, 'light-2': 4, finisher: 24, 'charged-1': 16, plunge: 18, purify: 42, 'skill-control': 18, 'skill-guard': 14, 'skill-attack': 42, 'charged-2': 41, stagger: 52, burst: 78, 'boss-purify': 80, 'boss-rise': 48, levelUp: 28, portal: 24, hurt: 11 };
 const RANK = ['tick', 'light-1', 'light-2', 'finisher', 'plunge', 'charged-1', 'skill-guard', 'skill-attack', 'skill-control', 'charged-2', 'purify', 'stagger', 'burst', 'boss-purify'];
 function plan(kinds, limit = 160, base = 1) {
  const d = kinds.map(() => base), sum = () => kinds.reduce((s, k, i) => s + Math.round((LOAD[k] || 0) * d[i]), 0), low = kinds.map((k, i) => i).sort((a, b) => RANK.indexOf(kinds[a]) - RANK.indexOf(kinds[b]));
  for (const to of [.4, 0]) for (const i of low) { if (sum() <= limit) return d; if (to === 0 && i === low[low.length - 1]) break; d[i] = Math.min(d[i], to * base); } if (sum() > limit) d[low[low.length - 1]] *= limit / sum(); return d;
 }
 function draw(c, o) {
  const life = LIFE[o.kind], f = K[(o.hero || 'ari') + ':' + o.kind] || K[o.kind]; if (!f || !(o.hold || o.t < life)) return false;
  o = { hero: 'ari', stage: 1, seed: 1, worry: 'night', ...o, life, B: o.layer !== 'front', F: o.layer !== 'back' };
  if (!o.F && !LAYERED.test(o.kind)) return true; // 뒤 겹이 없는 가벼운 효과
  // '움직임 줄이기': 가장 잘 보이는 한 장면을 멈춘 채 옅어지게
  let a = 1; if (o.reduced && !o.hold) { a = 1 - seg(o.t, life * .5, life); o = { ...o, real: o.t, t: TIME[o.kind][1] / 1000 * 1.1, density: 0 }; }
  LITE = !!o.lite; c.save(); c.globalAlpha *= a; c.scale(o.dir < 0 ? -1 : 1, 1); f(c, o); c.restore(); LITE = false; return true;
 }
 // 화면 전체에 까는 밤(F · 첫 정화 · 점등). 검정을 덮지 않고 색을 곱한다. k = 0~1
 function night(c, k, w = 1440, h = 810) { if (k <= .01) return; c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = mix('#FFFFFF', '#4A5AA8', k); c.fillRect(0, 0, w, h); c.restore(); }
 const veil = (kind, t, o = {}) => {
  const V = { burst: [.86, .14, .95, 1.5], 'boss-purify': [.72, .4, 2.4, 3.4], 'charged-2': [.26, .06, .2, .5], 'boss-rise': [.4, .4, .8, 1.5], purify: o.first ? [.66, .25, 1.4, 2.1] : [.2, .3, .95, 1.6] }[kind]; if (!V || o.reduced && V[0] < .5) return 0;
  return V[0] * (o.reduced ? .6 : 1) * out(seg(t, 0, o.reduced ? .3 : V[1])) * (1 - inn(seg(t, V[2], V[3])));
 };
 window.DREAM_FX = { draw, veil, plan, LOAD, night, LIFE, TIME, PAL, WORRY, FLOOR, tuft, star, sweep, warm, art };
})();
