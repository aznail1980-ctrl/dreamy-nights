'use strict';
/* 우리의 드리미 나이츠 — 몸 동작 (미술 · 2026-12-29). 새 그림 없이 있는 자세 그림을 때에 맞춰 갈아 끼우고 눌림·늘어남·기울임으로 힘을 만든다.
   맞는 때·범위·위력은 정하지 않는다. 그림과 화면 흔들림만 정한다.
     DREAM_BODY.begin(player, 동작)       동작이 시작될 때  '1'|'2'|'3'|'c1'|'c2'|'attack'|'attack3'|'control'|'guard'|'burst'|'hurt'
     DREAM_BODY.tick(player, enemies, dt)  멈칫이 풀려 있는 동안만 한 번씩(그래서 멈칫 때 몸이 저절로 멎는다)
     DREAM_BODY.struck(enemy, tier, dir, boss)  맞은 쪽   ·  DREAM_BODY.kick(clock, tier, dir)  화면
   그리는 쪽: actor(덮어씀) · foe(c,e,face,r) · shake(c,r) · lens(c,r)
   열쇠 장면 = [끝나는 때 ms, 그림, 앞으로 px, 위로 px, 가로, 세로, 기울임(앞 +), 돌림(앞 +), 빠르기, 잔상]  — 한 줄은 앞 줄의 끝에서 이 줄의 끝까지 */
window.DREAM_BODY = (() => {
    const { sin, cos, PI, min, max, exp, abs, sign } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v));
    // o = 빨리 나가 멎음 · i = 천천히 나가 빨라짐 · b = 살짝 지나쳤다 돌아옴 · s = 고르게
    const EASE = { o: k => 1 - (1 - k) ** 3, i: k => k * k, s: k => k * k * (3 - 2 * k), b: k => { const q = k - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; } };
    const TRACK = {
        ari: {
            // 1타 — 낮게 감았다가 팔을 활짝 열며 가른다
            1: [[42, 'C1', -12, 0, 1.08, .86, -.12, 0, 'o'], [98, 'A', 26, 0, 1.17, .92, .16, .03, 'o', 1], [142, 'A', 36, 0, 1.06, .98, .16, .05, 'o'], [212, 'C4', 26, 0, 1.03, .96, .05, .02, 's'], [330, 'C0', 0, 0, 1, 1, 0, 0, 'b']],
            // 2타 — 높이 들었다가 아래로 내리긋는다
            2: [[42, 'C2', -4, 9, .90, 1.13, -.12, -.05, 'o'], [98, 'C4', 28, 0, 1.18, .86, .10, .06, 'o', 1], [142, 'C4', 38, 0, 1.07, .93, .09, .04, 'o'], [212, 'C3', 24, 0, 1, 1, .02, 0, 's'], [330, 'C0', 0, 0, 1, 1, 0, 0, 'b']],
            // 3타 — 웅크려 튀어 올라 온몸으로 찌른다
            3: [[38, 'D0', -20, 0, 1.12, .80, -.14, 0, 'o'], [92, 'M5', 0, 30, .92, 1.10, .10, -.28, 'o', 1], [132, 'C3', 50, 0, 1.14, .93, .14, .04, 'i', 1], [200, 'C3', 66, 0, 1, 1, .11, .02, 'o'], [290, 'C4', 38, 0, 1, 1, .02, 0, 's'], [430, 'C0', 0, 0, 1, 1, 0, 0, 'b']],
            c1: [[58, 'C2', -18, 4, .92, 1.10, -.18, -.08, 'o'], [112, 'C1', -24, 0, 1.12, .78, -.08, 0, 'o'], [182, 'C3', 62, 0, 1.16, .92, .16, .03, 'i', 1], [240, 'C3', 78, 0, 1, 1, .10, 0, 'o'], [370, 'C4', 46, 0, 1, 1, .02, 0, 's'], [480, 'C0', 14, 0, .98, 1.03, 0, 0, 's'], [620, 'C0', 0, 0, 1, 1, 0, 0, 'b']],
            c2: [[48, 'C1', -26, 0, 1.16, .74, -.10, 0, 'o'], [128, 'M5', 2, 54, .94, 1.12, .06, 0, 'o', 1, 1], [182, 'C3', 78, 0, 1.18, .91, .20, .05, 'i', 1], [255, 'C3', 98, 0, 1, 1, .13, 0, 'o'], [410, 'C4', 62, 0, 1, 1, .03, 0, 's'], [560, 'C0', 18, 0, .98, 1.03, -.02, 0, 's'], [740, 'C5', 0, 0, 1, 1, 0, 0, 'b']],
            attack: [[62, 'C1', -18, 0, 1.12, .80, -.12, 0, 'o'], [112, 'C3', 30, 0, 1.22, .88, .12, .02, 'o', 1], [198, 'C3', 50, 0, 1.24, .88, .14, .02, 'o'], [270, 'C3', 38, 0, 1.02, 1, .02, 0, 's'], [400, 'C4', 20, 0, 1, 1, 0, 0, 's'], [550, 'C0', 0, 0, 1, 1, 0, 0, 'b']],
            attack3: [[62, 'C1', -18, 0, 1.12, .80, -.12, 0, 'o'], [112, 'C3', 30, 0, 1.22, .88, .12, .02, 'o', 1], [198, 'C3', 50, 0, 1.24, .88, .14, .02, 'o'], [270, 'C3', 38, 0, 1.02, 1, .02, 0, 's'], [345, 'C2', 6, 6, .94, 1.08, -.10, -.04, 's'], [402, 'A', 34, 0, 1.16, .93, .14, .03, 'i', 1], [470, 'A', 26, 0, 1, 1, .04, 0, 's'], [550, 'C0', 0, 0, 1, 1, 0, 0, 'b']],
            // 실을 던지고 → 온몸으로 뒤로 당긴다
            control: [[58, 'C2', -12, 6, .92, 1.12, -.16, -.05, 'o'], [118, 'A', 32, 0, 1.18, .92, .16, .04, 'o', 1], [165, 'A', 30, 0, 1.02, 1, .08, 0, 's'], [228, 'C1', -34, 0, 1.14, .84, -.30, -.06, 'i', 1], [330, 'C1', -26, 0, 1.02, .97, -.14, -.02, 'o'], [550, 'C0', 0, 0, 1, 1, 0, 0, 'b']],
            guard: [[50, 'C1', -4, 0, 1.12, .78, 0, 0, 'o'], [98, 'C2', 0, 12, .90, 1.17, 0, 0, 'o', 1], [230, 'C2', 0, 0, 1.03, .98, 0, 0, 's'], [360, 'C5', 0, 0, .99, 1.01, 0, 0, 's'], [550, 'C5', 0, 0, 1, 1, 0, 0, 's']],
            burst: [[60, 'C1', 0, 0, 1.18, .72, 0, 0, 'o'], [98, 'C2', 0, 16, .88, 1.18, 0, 0, 'o', 1], [140, 'C1', 0, 0, 1.12, .80, 0, 0, 's'], [180, 'C2', 0, 22, .88, 1.19, 0, 0, 'o', 1], [280, 'C1', 0, 0, 1.20, .70, 0, 0, 's'], [360, 'M5', 0, 58, .94, 1.10, 0, 0, 'o', 1, 1], [420, 'C2', 0, 46, .86, 1.26, 0, 0, 'i', 1], [560, 'C2', 0, 30, .97, 1.05, 0, 0, 's'], [640, 'M6', 0, 6, .96, 1.05, 0, 0, 'i'], [690, 'M7', 0, 0, 1.12, .86, 0, 0, 'o'], [800, 'C5', 0, 0, 1, 1, 0, 0, 'b']],
            hurt: [[28, 'M6', -14, 8, .88, 1.08, -.22, -.20, 'o'], [150, 'M6', -20, 4, .97, 1.03, -.14, -.12, 'o'], [230, 'M7', -12, 0, 1.12, .86, -.04, 0, 'o'], [360, 'C1', 0, 0, 1, 1, 0, 0, 's']],
            skid: [[60, 'D3', 8, 0, 1.06, .94, -.16, 0, 'o'], [150, 'D3', 0, 0, 1, 1, 0, 0, 's']]
        },
        // 포포는 무게가 앞선다 — 옆으로 치고, 퍼 올리고, 찍는다
        popo: {
            1: [[42, 'C1', -14, 0, 1.10, .84, -.14, 0, 'o'], [98, 'A', 26, 0, 1.18, .90, .14, .04, 'o', 1], [142, 'A', 36, 0, 1.07, .95, .14, .04, 'o'], [212, 'C4', 24, 0, 1.02, .97, .03, .02, 's'], [330, 'C0', 0, 0, 1, 1, 0, 0, 'b']],
            2: [[42, 'C4', -10, 0, 1.12, .82, -.04, .05, 'o'], [98, 'C2', 22, 16, .88, 1.17, .06, -.06, 'o', 1], [148, 'C2', 28, 22, .94, 1.09, 0, -.12, 'o'], [215, 'C0', 14, 0, 1.06, .93, .02, 0, 'i'], [330, 'C0', 0, 0, 1, 1, 0, 0, 'b']],
            3: [[38, 'C1', -20, 0, 1.14, .78, -.12, 0, 'o'], [92, 'C2', 6, 42, .90, 1.14, .04, -.16, 'o', 1], [132, 'C4', 46, 0, 1.14, .88, .12, .08, 'i', 1], [205, 'C4', 56, 0, 1, 1, .06, .03, 'o'], [300, 'C3', 34, 0, .99, 1.02, 0, 0, 's'], [430, 'C0', 0, 0, 1, 1, 0, 0, 'b']],
            c1: [[58, 'C2', -18, 4, .92, 1.10, -.18, -.10, 'o'], [112, 'C1', -26, 0, 1.14, .76, -.10, 0, 'o'], [182, 'C3', 58, 0, 1.16, .92, .15, .04, 'i', 1], [240, 'C3', 72, 0, 1, 1, .10, 0, 'o'], [370, 'C4', 44, 0, 1, 1, .02, 0, 's'], [480, 'C0', 14, 0, .98, 1.03, 0, 0, 's'], [620, 'C0', 0, 0, 1, 1, 0, 0, 'b']],
            c2: [[48, 'C1', -26, 0, 1.18, .72, -.10, 0, 'o'], [128, 'C2', 6, 72, .92, 1.15, .02, 0, 'o', 1, 1], [182, 'C4', 66, 0, 1.20, .86, .14, .06, 'i', 1], [255, 'C4', 80, 0, 1, 1, .08, 0, 'o'], [410, 'C3', 54, 0, .99, 1.02, 0, 0, 's'], [560, 'C0', 18, 0, .98, 1.03, 0, 0, 's'], [740, 'C5', 0, 0, 1, 1, 0, 0, 'b']],
            attack: [[66, 'C1', -10, 0, 1.16, .76, -.08, 0, 'o'], [120, 'C2', 8, 58, .90, 1.16, .02, -.08, 'o', 1], [165, 'C4', 34, 0, 1.18, .86, .10, .05, 'i', 1], [240, 'C4', 38, 0, 1, 1, .04, 0, 'o'], [400, 'C4', 20, 0, .98, 1.02, 0, 0, 's'], [550, 'C0', 0, 0, 1, 1, 0, 0, 'b']],
            attack3: [[66, 'C1', -10, 0, 1.16, .76, -.08, 0, 'o'], [120, 'C2', 8, 58, .90, 1.16, .02, -.08, 'o', 1], [165, 'C4', 34, 0, 1.18, .86, .10, .05, 'i', 1], [240, 'C4', 38, 0, 1, 1, .04, 0, 'o'], [330, 'C2', 30, 34, .92, 1.12, 0, -.06, 'o'], [382, 'C4', 44, 0, 1.28, .76, .08, .04, 'i', 1], [450, 'C4', 36, 0, 1.02, 1, 0, 0, 's'], [550, 'C0', 0, 0, 1, 1, 0, 0, 'b']],
            // 낮게 뜨고 → 하늘로 퍼 올린다
            control: [[66, 'C4', -14, 0, 1.20, .76, -.04, .06, 'o'], [128, 'C2', 14, 30, .84, 1.24, .02, -.05, 'o', 1], [190, 'C2', 14, 34, .94, 1.08, 0, -.06, 'o'], [330, 'C2', 8, 0, 1.06, .94, 0, 0, 's'], [550, 'C0', 0, 0, 1, 1, 0, 0, 'b']]
        }
    };
    for (const k of ['guard', 'burst', 'hurt', 'skid']) TRACK.popo[k] = TRACK.ari[k];
    // 화면: [흔들림 px, 잦아드는 ms, 위아래 몫, 당겨 보기]
    const KICK = { light: [3, 150, .25, 0], light2: [4, 170, .3, 0], finisher: [8, 240, .35, .012], charged1: [10, 260, .35, .016], charged2: [15, 340, .4, .034], plunge: [9, 300, 1, .016], skill: [8, 250, .5, .012], skill3: [9, 260, .5, .014],
        burst: [16, 420, .6, .045], tick: [2, 90, .4, 0], stagger: [8, 260, .4, .02], hurt: [6, 220, .3, 0], land: [2, 140, 1, 0] };
    const HIT = { light: .55, light2: .65, finisher: .95, charged1: 1.05, charged2: 1.35, plunge: 1, skill: .85, skill3: .9, burst: 1.2, tick: .34, stagger: 1 };
    const BOSS = { light: .12, light2: .15, finisher: .3, charged1: .36, charged2: .5, plunge: .3, skill: .28, skill3: .3, burst: .5, tick: .08, stagger: .6 };

    const body = p => p.body || (p.body = { act: null, wasDash: false, vy: 0, last: null, tail: { d: 0, dv: 0, w: 0, wv: 0 }, ghosts: [] });
    function begin(p, kind, dir = 1) {
        const b = body(p); b.act = { kind, t: 0, from: b.last, dir }; b.ghosts.length = 0;
    }
    const BUSY = { hurt: 1, skid: 1, burst: 1 };
    function tick(p, enemies, dt) {
        const b = body(p), a = b.act;
        if (a) {
            a.t += dt;
            const T = TRACK.ari[a.kind], end = T[T.length - 1][0] / 1000;
            if (a.t >= end || p.climbing || p.lift || p.plunge || p.dodgeT > 0 || (p.hitT > 0 && a.kind !== 'hurt') || (!p.grounded && a.kind !== 'hurt') || (!(p.attackT > 0) && !(p.hitT > 0) && abs(p.vx) > 60)) b.act = null;
        }
        if (b.wasDash && !(p.dodgeT > 0) && p.grounded && !b.act && !(p.attackT > 0) && !p.chargeHeld) begin(p, 'skid');
        b.wasDash = p.dodgeT > 0;
        if (!p.grounded) b.vy = p.vy;
        for (const e of enemies) if (e.jolt && (e.jolt.t += dt) > .45) e.jolt = null;
    }
    // 맞은 쪽: 눌림(멈칫 동안) → 밀리는 쪽으로 늘어남 → 되튐
    function struck(e, tier, dir, boss) {
        const p = (boss ? BOSS : HIT)[tier] ?? .5;
        if (e.jolt && e.jolt.t < .05 && e.jolt.p > p) return;
        e.jolt = { t: 0, dir, p, down: tier === 'plunge', long: !['light', 'light2', 'tick'].includes(tier) };
    }
    function foe(c, e, face, r) {
        const j = e.jolt; if (!j || r.settings.reducedMotion) return;
        const t = j.t * (j.long ? .72 : 1), d = j.dir * face, p = j.p * (e.phase === 'warn' ? .2 : 1);
        const seg = (a, b) => clamp((t - a) / (b - a)), k = t < .02 ? -1 : t < .06 ? -1 + 1.85 * EASE.o(seg(.02, .06)) : t < .15 ? .85 - 1.2 * EASE.s(seg(.06, .15)) : -.35 * (1 - EASE.s(seg(.15, .26)));
        if (t < .02) c.translate((Math.floor(r.clock * 60) % 2 ? 2.4 : -2.4) * p, 0); // 눌린 채 떤다
        if (j.down) { c.scale(1 - .30 * k * p, 1 + .34 * k * p); return; }
        c.transform(1, 0, -d * .30 * p * (t < .15 ? 1 - .35 * seg(.06, .15) : .65 * (1 - EASE.b(seg(.15, .26)))), 1, 0, 0); // 머리가 밀리는 쪽으로
        c.scale(1 + .26 * k * p, 1 - .20 * k * p);
    }
    let shock = null;
    function kick(clock, tier, dir = 1) {
        const K = KICK[tier] || KICK.light, left = shock ? shock.a * exp(-(clock - shock.at) * 1000 / shock.ms * 3) : 0;
        if (left > K[0]) return;
        shock = { at: clock, a: K[0], ms: K[1], v: K[2], z: K[3], dir };
    }
    const age = r => shock && !r.settings.reducedMotion ? (r.clock - shock.at) * 1000 : -1;
    // 때린 쪽으로 먼저 밀렸다가 세 번 안에 잦아든다
    function shake(c, r) {
        const t = age(r); if (t < 0 || t > shock.ms) return;
        const k = exp(-t / shock.ms * 3) * (1 - t / shock.ms), w = cos(t / 1000 * 2 * PI * 13);
        c.translate(shock.dir * shock.a * k * w * (shock.v === 1 ? .25 : 1), shock.a * shock.v * k * (shock.v === 1 ? w : sin(t / 1000 * 2 * PI * 17)));
    }
    function lens(c, r) {
        const t = age(r); if (t < 0 || !shock.z || t > 420) return;
        const k = 1 + shock.z * (t < 45 ? EASE.o(t / 45) : 1 - EASE.s((t - 45) / 375)), at = r.view.toScreen(r.player.x + shock.dir * 60, r.player.y - 60);
        c.translate(at.x, at.y); c.scale(k, k); c.translate(-at.x, -at.y);
    }

    // ── 그리기 ──
    const R = DreamRenderer.prototype, older = R.actor, real = CanvasRenderingContext2D.prototype.drawImage;
    const BOX = { l: 200, r: 190, t: 215, b: 45 };
    const sheets = {}; let pool = []; // one drawing board for each of the four sizes, kept for good; every afterimage is the same size
    const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
    // 그림 이름('C3') → 어느 시트 몇째 장
    function art(self, who, name) {
        const i = +name[1], cape = kind => self.capeFrame?.(kind[0], i, kind[1]) || kind[1];
        if (name === 'A') {
            const im = self.images[who === 'ari' ? 'ariAttack' : 'popoAttack'], h = 132, w = h * im.width / im.height;
            return { im, box: [0, 0, im.width, im.height], at: [-w * .42 + (who === 'ari' ? 28 : 0), -h, w, h], flip: 1, pose: { who, kind: 'attack', frame: 0, pins: window.DREAM_WEAR.pose(who, 'attack', 0) } };
        }
        const src = name[0] === 'M' ? DREAM_MOTION_ART.hero[who] : name[0] === 'D' ? DREAM_ART_V49.sheets[who + 'DashV49'] : DREAM_ART_V44.sheets[who + 'ChargeV44'];
        const key = name[0] === 'M' ? src.key : who + (name[0] === 'D' ? 'DashV49' : 'ChargeV44'), box = cape([name[0] === 'M' ? 'motion' : name[0] === 'D' ? 'dash' : 'charge', src.frames[i]]), [px, py] = src.pivots[i], s = src.scale;
        return { im: self.images[key], box, at: [(box[0] - px) * s, (box[1] - py) * s, box[2] * s, box[3] * s], flip: src.flips?.[i] || 1,
            pose: name[0] === 'M' ? { who, source: 'motion', kind: i < 4 ? 'run' : 'jump', frame: i, pins: src.pins[i] } : name[0] === 'D' ? { who, kind: 'dash', frame: i, pins: src.pins[i] } : { who, kind: 'attack', source: 'charge', frame: i, pins: src.pins[i] } };
    }
    const STILL = { x: 0, y: 0, sx: 1, sy: 1, k: 0, r: 0 };
    function along(a, who) {
        const T = TRACK[who][a.kind], t = a.t * 1000; let i = 0; while (i < T.length - 1 && t > T[i][0]) i++;
        const B = T[i], A = i ? T[i - 1] : null, from = A ? { x: A[2], y: A[3], sx: A[4], sy: A[5], k: A[6], r: A[7] } : a.from || STILL, t0 = A ? A[0] : 0, u = EASE[B[8]](clamp((t - t0) / (B[0] - t0))), m = (p, q) => p + (q - p) * u, d = a.dir;
        return { f: B[1], x: m(from.x, B[2] * d), y: m(from.y, B[3]), sx: m(from.sx, B[4]), sy: m(from.sy, B[5]), k: m(from.k, B[6] * d), r: m(from.r, B[7] * d), ghost: B[9], spin: B[10] ? u : 0 };
    }
    // 지금 이 순간의 자세. null 이면 옛 그리기가 그린다(서 있기 · 걷기 · 매달리기)
    function now(r, p, who) {
        const b = body(p), CH = DREAM_COMBAT.charge;
        if (p.climbing || p.lift) return null;
        if (p.dodgeT > 0) {
            const k = 1 - p.dodgeT / .26, s = sin(PI * min(1, k * 1.15 + .12)) ** .7;
            return { ...STILL, f: 'D' + (k < .10 ? 0 : k < .50 ? 1 : k < .84 ? 2 : 3), x: 6 * s, y: p.grounded ? 5 * sin(PI * k) : 0, sx: 1 + .30 * s, sy: 1 - .15 * s, k: .22 * s, ghost: 1 };
        }
        if (p.plunge) {
            const w = p.plunge.windup;
            if (w > 0) { const k = 1 - w / .12; return k < .5 ? { ...STILL, f: 'M5', y: 10 * k, sx: 1 + .12 * k * 2, sy: 1 - .16 * k * 2, k: 0, r: -.5 * k } : { ...STILL, f: 'C2', y: 14 * k, sx: .90, sy: 1.14, k: -.06, r: -.06, ghost: 1 }; }
            return { ...STILL, f: 'C4', sx: .84, sy: 1.26, k: .04, r: .10, ghost: 1 };
        }
        if (p.plungeLandT > 0 && p.grounded && !(p.attackT > 0) && !p.chargeHeld) {
            const k = 1 - p.plungeLandT / .28, q = k < .12 ? 1 : k < .42 ? 1 - 1.3 * EASE.o((k - .12) / .3) : -.3 * (1 - EASE.s((k - .42) / .58));
            return { ...STILL, f: k < .55 ? 'C4' : 'C5', sx: 1 + .26 * q, sy: 1 - .24 * q };
        }
        if (b.act) return along(b.act, who);
        if (p.chargeHeld && p.chargeT > .15 && p.grounded) {
            const t = p.chargeT, k = clamp((t - .15) / (CH.two - .15)), pop1 = exp(-max(0, t - CH.one) * 14) * (t > CH.one), pop2 = exp(-max(0, t - CH.two) * 12) * (t > CH.two), tr = r.settings.reducedMotion ? 0 : sin(r.clock * 150) * (.3 + 1.5 * k * k);
            return { ...STILL, f: t < CH.two ? 'C1' : 'C2', x: -5 - 13 * k + tr, y: 5 * pop2, sx: 1 + .10 * k + .08 * pop1 - .10 * pop2 * 2, sy: 1 - .13 * k - .08 * pop1 + .14 * pop2 * 2, k: -.04 - .10 * k };
        }
        if (p.attackT > 0) return null;
        if (!p.grounded) {
            const up = clamp(-p.vy / 820, -1, 1), air = p.airJumpT > 0 ? 1 - p.airJumpT / .32 : -1, s = up > 0 ? up * up * .20 : -up * .10;
            const f = air >= 0 && air < .7 ? 'M5' : p.vy < -140 ? 'M4' : p.vy > 140 ? 'M6' : 'M5';
            return { ...STILL, f, sx: 1 - s * .8, sy: 1 + s, k: clamp(p.vx * p.facing / 345) * (up > 0 ? .10 : .02), r: air >= 0 && air < .85 ? EASE.s(air / .85) * 2 * PI : 0, whirl: air >= 0 && air < .85, ghost: air >= 0 && air < .85 };
        }
        const speed = p.motionSpeed || 0;
        if (p.landSquash > 0) {
            const k = 1 - p.landSquash / .18, w = clamp((b.vy - 200) / 900, .35, 1), q = k < .2 ? EASE.o(k / .2) : k < .6 ? 1 - 1.28 * EASE.s((k - .2) / .4) : -.28 * (1 - EASE.s((k - .6) / .4));
            if (speed < 80 || k < .35) return { ...STILL, f: speed > 165 && k > .2 ? 'M' + run(p) : 'M7', sx: 1 + .30 * q * w, sy: 1 - .28 * q * w };
        }
        if (speed > 165) return { ...STILL, f: 'M' + run(p), k: .07, sy: 1 + .02 * sin((p.walkTime || 0) * 2) };
        return null;
    }
    const run = p => Math.floor((p.walkTime || 0) / (PI * 2) * 4) % 4;

    R.actor = function (who, x, y, face = 1, active = false) {
        const r = this.r, p = r.player, b = active && p.body, s = b && now(r, p, who);
        if (!s) { if (b) { b.last = null; settle(b, r, 0, 0); } return older.call(this, who, x, y, face, active); }
        const still = r.settings.reducedMotion, c = this.ctx;
        if (still) Object.assign(s, { x: 0, y: 0, sx: 1, sy: 1, k: 0, r: 0, spin: 0, ghost: 0, whirl: 0 });
        b.last = { x: s.x, y: s.y, sx: s.sx, sy: s.sy, k: s.k, r: s.whirl ? 0 : s.r };
        if (p.dodgeT > 0) face = p.dodgeFacing || face; else if (p.attackT > 0) face = p.attackFacing || face;
        if (b.act && s.x > 0) s.x = min(s.x, room(r, p, y, face)); // 코앞의 어둑이를 몸으로 가리지 않는다
        const a = art(this, who, s.f), at = x + s.x * face, floor = p.groundY ?? y;
        settle(b, r, at * face, y - s.y);
        this.ellipse(at, floor + 3, max(12, (24 - max(0, floor - y + s.y) * .028) * s.sx), 4, '#48455630');
        if (p.chargeHeld) this.glow(at, y - 55, 45 + min(1, p.chargeT / DREAM_COMBAT.charge.two) * 55, p.chargeReady ? '#ffe1a1' : '#bfe5e8');
        // 1) 자세 한 장을 옷·무기까지 따로 그린다
        const m = c.getTransform(), S = min(2.2, max(2, Math.ceil(Math.hypot(m.a, m.b) * 2)) / 2), W = Math.ceil((BOX.l + BOX.r) * S), H = Math.ceil((BOX.t + BOX.b) * S);
        const sheet = sheets[S] || (sheets[S] = canvas(W, H)), g = sheet.getContext('2d'), look = r.state.world.look;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(S, 0, 0, S, BOX.l * S, BOX.t * S);
        this.inkFor?.(g, S, face);
        const paint = () => { g.save(); g.scale(a.flip, 1); g.drawImage(a.im, ...a.box, ...a.at); g.restore(); };
        this.ctx = g;
        try { this.costume(look, a.pose, 'back', paint); paint(); this.costume(look, a.pose, 'front', paint); } finally { this.ctx = c; delete g.drawImage; }
        // 2) 잔상
        if (!still) ghosts(this, c, b, r, s, who, x, y, face, sheet);
        // 3) 눌림·늘어남·기울임을 얹고, 뒤로 흐르는 머리와 망토 쪽만 늦게 따라오게 휜다
        c.save(); place(c, s, at, y - s.y, face);
        this.castFor?.(a.im, a.box, a.at, a.flip, c.getTransform());
        if (p.invincible > 0 && !b.act && !still && p.dodgeT <= 0 && Math.floor(r.clock * 12) % 2 === 0) c.globalAlpha *= .75;
        if (p.hitT > 0 && b.act?.kind === 'hurt' && b.act.t < .05) c.filter = 'brightness(1.4)';
        bend(c, sheet, still ? null : b.tail, S, H);
        if (r.state.rpg.protection) { c.strokeStyle = '#fff0b1aa'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, -64, 46, 77, 0, 0, PI * 2); c.stroke(); }
        c.restore();
        if (p.chargeHeld) gauge(this, c, p, x, y, who);
    };
    function room(r, p, y, face) {
        let gap = 200;
        for (const e of r.enemies) { const d = (e.x - p.x) * face; if (!e.dead && d > 0 && abs(e.y - y) < 110) gap = min(gap, d - (window.DREAM_BOSS?.is(e) || e.type === 'boss' ? 120 : 64)); }
        // 발판 끝에서는 허공에 서 보이지 않게 끝에서 멈춘다
        const deck = DREAM_CONTENT.maps[r.state.map].platforms.find(q => abs(q.y - y) < 5 && p.x > q.x - 12 && p.x < q.x + q.w + 12);
        if (deck) gap = min(gap, (face > 0 ? deck.x + deck.w - p.x : p.x - deck.x) + 6);
        return max(12, gap);
    }
    function place(c, s, x, y, face) {
        c.translate(x, y); c.scale(face, 1);
        if (s.r) { const h = s.whirl ? 62 : 40; c.translate(0, -h); c.rotate(s.r); c.translate(0, h); }
        c.transform(s.sx, 0, -s.k * s.sy, s.sy, 0, 0);
        if (s.spin) { const q = cos(s.spin * 2 * PI); c.scale(sign(q || 1) * max(.28, abs(q)), 1); } // 한 바퀴
    }
    // 머리와 망토의 늦은 따라옴: 몸이 앞으로 나간 빠르기를 용수철 하나가 뒤쫓는다. 멈칫 동안에도 이것만은 흐른다.
    function settle(b, r, x, y) {
        const T = b.tail, dt = clamp(r.clock - (T.at ?? r.clock), 0, .05); T.at = r.clock;
        const vx = dt && T.x !== undefined ? clamp((x - T.x) / dt, -900, 1500) : 0, vy = dt && T.x !== undefined ? clamp((y - T.y) / dt, -900, 900) : 0; T.x = x; T.y = y;
        if (!dt) return;
        const D = clamp(vx / 1100, -.35, 1), W = clamp(vy / 900, -1, 1);
        for (let i = 0; i < 2; i++) { const h = dt / 2; T.dv += ((D - T.d) * 420 - T.dv * 20) * h; T.d += T.dv * h; T.wv += ((-W - T.w) * 300 - T.wv * 15) * h; T.w += T.wv * h; }
    }
    const HEM = -14, SPAN = 120, CUT = 14; // 등 뒤 이만큼부터 · 이 길이를 · 몇 조각으로
    function bend(c, im, T, S, H) {
        const hx = (HEM + BOX.l) * S, top = -BOX.t, tall = BOX.t + BOX.b;
        if (!T || abs(T.d) + abs(T.w) < .02) { real.call(c, im, -BOX.l, top, im.width / S, tall); return; }
        real.call(c, im, hx, 0, im.width - hx, H, HEM, top, (im.width - hx) / S, tall);
        const X = u => HEM - SPAN * u - T.d * 46 * u ** 1.6, Y = u => (T.w * 17 + T.d * -5) * u * u, n = CUT, w = SPAN / n;
        for (let i = 0; i < n; i++) {
            const u0 = i / n, u1 = i === n - 1 ? (HEM + BOX.l) / SPAN : (i + 1) / n, v1 = i === n - 1 ? 1 + (u1 - 1) * .6 : u1, wide = SPAN * (u1 - u0), x1 = X(u0), x0 = X(v1) - (i === n - 1 ? SPAN * (u1 - v1) : 0), y1 = Y(u0), y0 = Y(v1), sx = (HEM - SPAN * u1 + BOX.l) * S;
            c.save(); c.transform((x1 - x0) / wide, (y1 - y0) / wide, 0, 1, x0, y0);
            real.call(c, im, sx, 0, wide * S + 1, H, 0, top, wide + 1 / S, tall); c.restore();
        }
    }
    const TINT = { ari: '#ffd98a', popo: '#8df0d2' };
    function ghosts(self, c, b, r, s, who, x, y, face, sheet) {
        const L = b.ghosts;
        for (const q of L) q.life = 1 - (r.clock - q.at) / .17;
        for (const q of L) if (q.life > 0 && r.clock > q.at) { c.save(); c.globalAlpha *= .42 * q.life ** 1.5; place(c, q.s, q.x, q.y, q.face); real.call(c, q.im, -BOX.l, -BOX.t, BOX.l + BOX.r, BOX.t + BOX.b); c.restore(); }
        b.ghosts = L.filter(q => { if (q.life > 0) return true; pool.push(q.im); return false; });
        if (!s.ghost || r.lite && L.length > 1 || L.length > 4 || r.clock - (b.ghostAt || 0) < .028) return;
        b.ghostAt = r.clock;
        const im = pool.pop() || canvas(429, 286), g = im.getContext('2d');
        g.globalCompositeOperation = 'copy'; g.drawImage(sheet, 0, 0, im.width, im.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = TINT[who]; g.fillRect(0, 0, im.width, im.height);
        b.ghosts.push({ im, s: { ...s }, x: x + s.x * face, y: y - s.y, face, at: r.clock, life: 1 });
    }
    // 발밑의 모으기 눈금 — 옛 그림 그대로
    function gauge(self, c, p, x, y, who) {
        const CH = DREAM_COMBAT.charge, k = min(1, p.chargeT / CH.two), a = -PI / 2 + PI * 2 * CH.one / CH.two, rx = 30 + k * 18;
        c.save(); c.strokeStyle = p.chargeReady ? (p.chargeT > CH.two + .12 ? (who === 'ari' ? '#ffd98a' : '#7fe0c4') : '#fff3c7') : '#c0e6e6'; c.lineWidth = p.chargeT >= CH.one ? 5 : 3;
        c.beginPath(); c.ellipse(x, y - 2, rx, 8, 0, -PI / 2, -PI / 2 + PI * 2 * k); c.stroke();
        c.lineWidth = 3; c.strokeStyle = '#fff3c7'; c.beginPath(); c.moveTo(x + cos(a) * (rx - 6), y - 2 + sin(a) * 4); c.lineTo(x + cos(a) * (rx + 7), y - 2 + sin(a) * 13); c.stroke(); c.restore();
        if (p.chargeT >= CH.one) self.star(x + cos(a) * rx, y - 2 + sin(a) * 8, p.chargeT < CH.one + .15 ? 9 : 5, '#fff3c7');
    }
    R.drawTrail = function () {}; // 옛 대시 잔상 — 이제 잔상은 위 ghosts 하나
    const calm = () => { shock = null; }; // another place: nothing of the last blow is left on the screen
    return { calm, begin, tick, struck, kick, foe, shake, lens, TRACK, KICK, HIT, BOSS };
})();
