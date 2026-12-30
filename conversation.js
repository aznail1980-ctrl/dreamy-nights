'use strict';
/* A talk: a slanted band of words below, the big figures of those who speak above it. The keepers stand on the left, the one they meet on the right.
   story-scene.js and world2-story-art.js put their pictures behind it; then the figures step aside. */
window.createDreamConversation = function ({ settings, images }) {
    const $ = id => document.getElementById(id), root = $('dialogue'), canvas = root.querySelector('.talk-cast'), c = canvas.getContext('2d');
    const X = window.DreamExpressions, CAST = window.DREAM_CAST, HEROES = ['ari', 'popo'];
    const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), oc = x => 1 - (1 - x) ** 3;
    // Whole pictures of the others: middle, feet, height of the body, how tall they stand beside a keeper, turned, chin. Everyone else is a bust with feelings.
    const WHOLE = { lumen: ['npcLumen', 283, 845, 840, 1.05, true, 300], madeleine: ['npcBaker', 287, 844, 840, .98, false, 268], post: ['npcPost', 312, 714, 690, .9, false, 378] };
    const CHIN = { ari: 715, popo: 482 };
    const TURN = ['bongsun', 'croi', 'baguette']; // painted looking right
    let letters = [], shown = 0, wait = 0, last = false, current = null, cues = [], figures = [], time = 0, since = 0, L = { W: 1440, H: 810, F: false, SX: 36 }, drawn = '', leaving = 0;
    const still = () => settings.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;

    function measure() {
        L = window.DREAM_WINDOWS.size();
        const box = root.getBoundingClientRect(), wide = Math.min(2200, Math.round(box.width * Math.min(2, devicePixelRatio || 1)));
        root.classList.toggle('ph', L.F);
        const w = wide || 1440, h = Math.round(w * L.H / L.W);
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        drawn = '';
    }
    addEventListener('resize', () => { if (current) requestAnimationFrame(measure); });

    /* ── who stands where ── */
    function stage(who, active, cast) {
        const heroes = HEROES.filter(h => h === active || cast.includes(h)), front = HEROES.includes(who) ? who : active;
        const near = cast.slice(0, current.index + 1).reverse().concat(cast.slice(current.index)), other = near.find(w => !HEROES.includes(w) && w !== 'narrator' && w !== 'spark');
        const want = [...heroes.filter(h => h !== front), front, ...(other ? [other] : [])];
        for (const f of figures) if (!want.includes(f.who)) f.gone ??= 0;
        for (const w of want) if (!figures.some(f => f.who === w && f.gone === undefined)) figures.push({ who: w, right: w === other, t: 0, on: w === who ? 1 : 0, emo: 'smile' });
        for (const f of figures) {
            if (f.gone !== undefined) continue;
            f.back = heroes.length > 1 && f.who !== front && !f.right;
            const lx = L.F ? L.SX + 82 : 205;
            f.to = f.right ? L.W - (L.F ? L.SX + 96 : 228) : heroes.length < 2 ? lx + (L.F ? 0 : 20) : lx + (f.back ? (L.F ? -62 : -120) : L.F ? 22 : 48);
            f.x ??= f.to;
        }
        figures.sort((a, b) => (b.back ? 1 : 0) - (a.back ? 1 : 0));
    }
    // A chin never sinks under the edge of the words.
    const stand = (y, s, foot, chin) => Math.min(y, L.H - (L.F ? 124 : 220) + (foot - chin) * s);
    // The picture of one figure: [canvas or image, its box, middle, feet, height, turned]
    function picture(f, dim) {
        const HH = L.H * (L.F ? 1.16 : 1.08), y = L.H * (L.F ? 1.36 : 1.3), q = L.F ? .5 : 1;
        if (HEROES.includes(f.who)) {
            const im = CAST.person(f.who, f.emo, q, f.back && f.who === 'popo', dim), b = CAST.BODY[f.who];
            return im && { im, box: [0, 0, im.width, im.height], q, cx: b.cx, foot: b.foot, s: HH / b.h, y: stand(y, HH / b.h, b.foot, CHIN[f.who]) };
        }
        const bust = X.frames[f.who === 'madeleine' && current.expressionWho || f.who], whole = !bust && WHOLE[f.who];
        const im = images[bust ? bust.key : whole?.[0]]; if (!im?.complete || !im.naturalWidth) return null;
        if (whole) return { im: dim ? CAST.dim(f.who, im) : im, box: [0, 0, im.naturalWidth, im.naturalHeight], q: 1, cx: whole[1], foot: whole[2], s: HH * whole[4] / whole[3], y: stand(y, HH * whole[4] / whole[3], whole[2], whole[6]), turn: whole[5] };
        const n = bust.emotions[f.emo] ?? bust.emotions.smile ?? 0, { box, anchor } = bust.frames[n], tall = Math.max(...bust.frames.map(v => v.box[3]));
        return { im: dim ? CAST.dim(f.who + n, im, box) : im, box: dim ? [0, 0, box[2], box[3]] : box, q: 1, cx: anchor[0] - box[0], foot: box[3], s: L.H * (L.F ? .66 : .62) / tall,
            y: L.H - (f.who === 'yeasty' ? (L.F ? 124 : 236) : L.F ? 96 : 196), turn: TURN.includes(f.who) };
    }
    function paint() {
        const k = canvas.width / L.W;
        c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, L.W, L.H);
        const enter = Math.max(...figures.filter(f => f.gone === undefined).map(f => oc(seg(f.t, 0, .42))), 0), g = c.createLinearGradient(0, L.H * .4, 0, L.H);
        g.addColorStop(0, 'rgba(8,14,40,0)'); g.addColorStop(1, `rgba(8,14,40,${.6 * enter})`); c.fillStyle = g; c.fillRect(0, 0, L.W, L.H);
        for (const f of figures) {
            const p = picture(f, false); if (!p) { drawn = ''; continue; }
            const away = f.gone === undefined ? 1 - oc(seg(f.t, 0, .42)) : f.gone / .22 * .3, hop = f.who === current.who && !still() ? Math.sin(seg(since, 0, .3) * Math.PI) * (L.F ? 5 : 12) : 0;
            const s = p.s * (.955 + .045 * f.on), breathe = still() ? 1 : 1 + Math.sin(time * 2.1 + f.to) * .003, a = f.gone === undefined ? seg(f.t, 0, .16) : 1 - f.gone / .22;
            c.save(); c.translate(f.x + (f.right ? 1 : -1) * L.W * .3 * away, p.y - hop); c.scale(p.turn ? -s : s, s * breathe);
            const put = (im, box) => c.drawImage(im, ...box, -p.cx, -p.foot, box[2] / p.q, box[3] / p.q);
            c.globalAlpha = a; put(p.im, p.box);
            if (f.on < .995) { const d = picture(f, true); c.globalAlpha = a * (1 - f.on); if (d) put(d.im, d.box); }
            c.restore();
        }
    }
    function figuresStep(dt) {
        for (const f of figures) {
            f.t += still() ? 9 : dt; if (f.gone !== undefined) f.gone += still() ? 9 : dt;
            const ease = still() ? 1 : 1 - Math.exp(-dt * 10.5), on = f.who === current.who ? 1 : 0;
            f.on += (on - f.on) * ease; f.x += (f.to - f.x) * ease;
            f.emo = f.who === current.who ? current.feeling : 'smile';
        }
        figures = figures.filter(f => f.gone === undefined || f.gone < .22);
        const now = still() ? figures.map(f => f.who + f.emo + f.on).join() : String(time);
        if (canvas.hidden || now === drawn) return;
        drawn = now; paint();
    }

    /* ── words ── */
    function updateFeeling() {
        current.feeling = X.choose(cues, shown);
        const has = HEROES.includes(current.who) || X.frames[current.expressionWho || current.who];
        root.dataset.expression = current.expression = has ? current.feeling : '';
        if (!has) current.expression = null;
    }
    function syncVoice() {
        const on = !!settings.voice, b = $('voiceToggle');
        b.classList.toggle('off', !on);
        b.setAttribute('aria-pressed', String(on));
        b.setAttribute('aria-label', on ? '음성 끄기' : '음성 켜기');
        b.title = on ? '음성 켜짐 · 누르면 끄기' : '음성 꺼짐 · 누르면 켜기';
    }
    function updateButton() {
        updateFeeling();
        const typing = shown < letters.length;
        root.classList.toggle('last', last && !typing);
        $('dialogueNext').firstElementChild.textContent = last && !typing ? '대화 마치기' : '다음';
        $('dialogueNext').setAttribute('aria-label', typing ? '지금 대사 전체 보기' : last ? '대화 마치기' : '다음 대사');
    }
    // The letters still to come keep their place, so the line never moves while it is written.
    function write() {
        $('dialogueInk').textContent = letters.slice(0, shown).join('');
        $('dialogueRest').textContent = letters.slice(shown).join('');
    }
    function finish() {
        shown = letters.length;
        write();
        updateButton();
    }
    function render({ who, name, line, index, at = index, total, active, key, expressionWho, picture: covered, cast = [who] }) {
        const first = !current || !index;
        clearTimeout(leaving); root.classList.remove('leaving');
        current = { who, line, index, total, key, expressionWho, expression: null };
        cues = X.timeline(key, at, line); // at = its number in its own scene; index = its place in this talk
        root.dataset.speaker = who;
        root.dataset.side = who === 'narrator' || who === 'spark' ? 'narrator' : HEROES.includes(who) ? 'left' : 'right';
        root.classList.toggle('tale', !!covered);
        if (first) { figures = []; time = 0; }
        measure();
        canvas.hidden = !!covered; if (covered) figures = []; else stage(who, active, cast);
        since = 0;
        $('dialogueSpeaker').textContent = name;
        $('dialogueMeasure').textContent = line;
        // Announce the complete utterance once; visual letter updates are hidden from assistive technology.
        $('dialogueAccessible').textContent = name + '. ' + line;
        $('dialoguePage').textContent = `${index + 1} / ${total}`;
        last = index === total - 1;
        letters = Array.from(line.normalize('NFC'));
        shown = first ? 0 : Math.min(2, letters.length);
        wait = first ? -.3 : 0; // the band comes up first
        write();
        syncVoice();
        if (still()) finish(); else updateButton();
        figuresStep(0);
    }
    function update(dt) {
        if (!current) return;
        time += dt; since += dt;
        if (shown < letters.length) {
            wait += dt;
            while (shown < letters.length) {
                const delay = !shown ? 0 : /[.!?…\n]/.test(letters[shown - 1]) ? .105 : .022;
                if (wait < delay) break;
                wait -= delay; shown++;
            }
            write();
            updateFeeling();
            if (shown >= letters.length) updateButton();
        }
        figuresStep(dt);
    }
    // The last picture stays while the band goes down; the world is already playing.
    function close() {
        current = null;
        if (still()) return;
        root.classList.add('leaving'); leaving = setTimeout(() => root.classList.remove('leaving'), 180);
    }
    return { render, update, finish, syncVoice, close, typing: () => shown < letters.length,
        inspect: () => current ? { ...current, typing: shown < letters.length } : null };
};
