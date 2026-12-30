'use strict';
/* What stays on screen while you play: the keeper, the patrol in one line, four doors, round buttons, blows in a row, one line of words, a great worry's health.
   Numbers come from game.js updateHUD (ten times a second); everything that moves is drawn here every frame. No save data is touched. */
window.createDreamHud = function (api) {
    const $ = id => document.getElementById(id), TAU = Math.PI * 2, clamp = x => Math.max(0, Math.min(1, x)), seg = (t, a, b) => clamp((t - a) / (b - a)), oc = x => 1 - (1 - x) ** 3;
    const css = (e, o) => { for (const k in o) if (e.style[k] !== o[k]) e.style[k] = o[k]; }, text = (e, v) => { if (e.textContent !== v) e.textContent = v; };
    const hud = $('hud'), box = hud.firstElementChild, at = s => box.querySelector(s), cast = window.DREAM_CAST;
    const E = { me: at('.me'), top: at('.top'), pad: at('.pad'), stick: $('moveStick'), beam: at('.beam'), lens: $('activePortrait'), face: at('.lens canvas'), ring: $('resonanceFill'), quest: $('questCard'), light: at('.light'), combo: at('.combo'), say: $('speech'), talker: at('.say canvas'), ask: $('interactHint'), boss: $('bossHud'), bar: at('.bb'), trail: at('.tr') };
    const COLOR = { ari: ['#ffb62e', '#fff3b8', '#ffc13a'], popo: ['#3fd0b4', '#e4fff5', '#4fdcbf'] };
    let L = { k: 1, F: false }, safe = [0, 0], T = 0, hero = '';
    let hp = null, hurt = 9, full = 0, laugh = 9, ready = { skill: 9 }, was = {}, combo = 0, ct = 9, light = null, gain = 0, lt = 9;
    let line = null, waiting = null, notes = [], got = null, q = { title: '', n: 0, goal: 0 }, open = 0, pop = 9, stamp = null, boss = null, bossT = 0, later = null, card = { right: 0, bottom: 0 }, cardT = 0, nudge = -9;

    function fit(ui, stage) {
        L = ui;
        const s = side => parseFloat(stage.getPropertyValue('--safe-' + side)) || 0;
        safe = [s('left') / L.k, s('top') / L.k];
        stage.setProperty('--hk', L.k); stage.setProperty('--hf', L.F ? '13px' : '19px');
        box.classList.toggle('ph', L.F);
        box.style.setProperty('--sx', (L.F ? Math.max(8, L.SX - Math.max(s('left'), s('right')) / L.k) : 36) + 'px');
        hp = null;
    }

    /* ── one line of words: a spoken line comes first, notices wait their turn ── */
    const enough = (s, hold) => Math.max(1.6, Math.min(hold, 2.2), .9 + s.length * .07);
    // fits: asked again when a band has held the line back; a how-to that would now come in the middle of a fight is let go.
    function say(words, hold = 2.2, who = api.state?.active, fits = null) {
        const next = { text: words, fits, hold: enough(words, hold), t: 0, who: who === '포포' ? 'popo' : who === '아리' ? 'ari' : who };
        if (api.busy) { waiting = next; return; } // after the band
        if (line?.text === words) return;
        if (line?.note && line.t < .5) notes.unshift(line); // once it was seen it does not come back
        line = next;
    }
    function note(words, hold = 2.2) {
        const i = api.interaction; if (i && !E.ask.classList.contains('hidden') && i.label === words.replace(/\.$/, '')) { nudge = T; return; } // the sign says so already: it hops
        if (line?.text === words || notes.some(x => x.text === words)) return;
        notes.push({ text: words, hold: enough(words, hold), t: 0, age: 0, who: api.state?.active, note: true });
        if (notes.length > 5) notes.shift();
    }
    let held = false;
    function words(dt) {
        const busy = api.busy;
        if (busy && line?.note && line.t >= .5) line = null;
        if (!busy) notes = notes.filter(n => (n.age += dt) < 6); // what it told of is long over
        if (!busy && waiting) { line = waiting; waiting = null; }
        if (held && !busy && line?.fits && !line.fits()) line = null;
        held = busy;
        if (!busy && !line && !(L.F && (got || api.shine)) && notes.length) { line = notes.shift(); line.t = 0; }
        if (line && !busy && (line.t += dt * (notes.length ? 1.5 : 1)) >= line.hold) line = null;
        // An old hand's reminder waits until no boss, no foe nearby and no sign to talk asks for the eye.
        if (later && !busy && !line && !api.boss && !api.foeNear && !api.interaction) { say(later.words); later.told(); later = null; }
        E.say.hidden = !line || busy;
        if (!line || busy) return;
        cast.face(E.talker, line.who, hurt < .9 ? E.face.emo : /[!！]/.test(line.text) ? 'joy' : 'smile');
        text($('speechText'), line.text);
        const p = api.calm ? 1 : oc(seg(line.t, 0, .24)), o = seg(line.t, line.hold - .14, line.hold);
        css(E.say, { opacity: String(p * (1 - o)), translate: L.F ? `0 ${(p - 1) * 10}px` : `${(p - 1) * 40}px 0` });
    }

    /* ── what a friend gave ── the same corner as the line of words; when both are there the cards step aside. At most three lines, the finest first. */
    const cards = document.createElement('div'); cards.className = 'gots'; cards.setAttribute('role', 'status'); cards.hidden = true; box.append(cards);
    function gave(rows) {
        if (!got) got = { rows: [], t: 0, html: '' };
        for (const x of rows) { const same = got.rows.find(o => o.id === x.id); if (same) same.count += x.count; else got.rows.push(x); }
        got.rows.sort((a, b) => b.rank - a.rank); got.t = Math.min(got.t, .3); got.stay = [1.4, 2, 2, 2.6][got.rows[0].rank] + Math.min(2, got.rows.length - 1) * .4;
        const room = L.F ? 2 : 3, more = got.rows.length - room + 1; // a third line on a phone would lie over the keeper
        got.html = got.rows.slice(0, more > 1 ? room - 1 : room).map((x, i) => `<div class="${x.rank && !i ? 'gear' : ''}">${x.icon}<span><b>${x.name}${x.count > 1 || !x.rank ? ` <em class="num">+${x.count}</em>` : ''}</b>${i ? '' : x.kind}</span></div>`).join('') + (more > 1 ? `<div><span><b>그 밖에 ${more}가지</b></span></div>` : '');
        if (cards.innerHTML !== got.html) cards.innerHTML = got.html;
    }
    function gifts(dt) {
        if (got && (got.t || !L.F || E.say.hidden && !api.band) && (got.t += dt) > got.stay + .15) got = null; // a phone has room for one of them at a time
        cards.hidden = !got?.t; if (!got?.t) return;
        const p = api.calm ? 1 : oc(seg(got.t, 0, .3)), aside = E.say.hidden ? 0 : (E.say.offsetHeight + (L.F ? 6 : 12)) * -1;
        css(cards, { opacity: String(Math.min(1, p * 1.6) * (1 - seg(got.t, got.stay, got.stay + .15))), translate: `${-70 * (1 - p)}px ${aside}px` });
    }

    /* ── the patrol ── */
    const quiet = () => Math.min(hurt, ct); // seconds since the last blow, given or taken
    function quest(next) {
        if (stamp) { stamp.next = next; return; }
        if (next.title !== q.title) { if (next.title) open = 3; }
        else if (next.n > q.n) pop = 0;
        q = next;
        $('questTitle').textContent = q.title;
        const html = (q.note ? `<em>${q.note}</em>` : '') + (q.goal > 1 ? `${q.n} <small>/ ${q.goal}</small>` : '');
        if ($('questCount').innerHTML !== html) $('questCount').innerHTML = html;
        E.quest.dataset.title = q.title;
        E.quest.setAttribute('aria-label', `현재 목표: ${q.title}${q.goal > 1 ? ` · ${q.n} / ${q.goal}` : ''} · ${$('nextAction').textContent} · 수첩 열기`);
    }
    // A finished patrol: the number jumps, the band tells its name, then the line turns gold and asks for the stamp.
    function done(title, goal, wait) {
        E.quest.classList.remove('done');
        open = 0; stamp = { t: -wait, gold: 0, next: null, title, goal };
    }
    function patrol(dt) {
        const hidden = !E.boss.classList.contains('hidden'), calm = quiet() > 2.5;
        pop += dt; if (!hidden && !api.band) open -= dt;
        let show = hidden || api.band ? 0 : 1;
        if (stamp) {
            if (stamp.t <= 0 && stamp.t + dt > 0) { q = { title: stamp.title, n: stamp.goal, goal: stamp.goal }; $('questTitle').textContent = q.title; $('questCount').innerHTML = q.goal > 1 ? `${q.n} <small>/ ${q.goal}</small>` : ''; pop = 0; }
            stamp.t += dt;
            if (!stamp.gold) {
                show *= 1 - seg(stamp.t, 1.4, 1.55);
                if (stamp.t > 1.7 && !api.busy) { stamp.gold = .001; E.quest.classList.add('done'); $('questTitle').textContent = '수첩에서 꿈도장을 찍어주세요'; pop = 0; }
            } else {
                stamp.gold += dt; show *= oc(seg(stamp.gold, 0, .25));
                if (stamp.gold > 6 || $('rewardDot').classList.contains('hidden')) { const next = stamp.next; stamp = null; E.quest.classList.remove('done'); if (next) { quest(next); if (L.F) open = Math.min(open, 1.5); } } // a phone's next line is short: back to the way sooner
            }
        }
        // At rest the way is written out; in a fight only the name stays. On a phone the way takes the place of the name.
        E.quest.classList.toggle('open', calm && !stamp); E.quest.classList.toggle('way', calm && open <= 0 && !stamp);
        css(E.quest, { opacity: String(show), visibility: show ? 'visible' : 'hidden' });
        // The corner that names and signs in the world keep out of (renderer.js plate).
        if ((cardT -= dt) <= 0) { cardT = .15; const left = L.F ? safe[0] + parseFloat(box.style.getPropertyValue('--sx')) + 6 : 44; card = { right: Math.max(left + (L.F ? 232 : 320), show ? left + E.quest.offsetWidth + 8 : 0), bottom: L.F ? 140 + safe[1] : show ? 166 + E.quest.offsetHeight + 4 : 160 }; }
        css($('questCount'), { scale: String(pop < .35 && !api.calm ? 1 + .7 * Math.sin(pop / .35 * Math.PI) : 1) });
    }

    /* ── the keeper ── */
    function keeper(dt, s, p) {
        if (hero !== s.active) {
            hero = s.active; hp = null;
            const [low, high] = COLOR[hero], stops = $('hudRing').children;
            stops[0].setAttribute('stop-color', low); stops[1].setAttribute('stop-color', high);
            at('#attackControl img').src = `assets/item-${hero === 'ari' ? 'wand' : 'hammer'}.webp`;
            E.lens.setAttribute('aria-label', (hero === 'ari' ? '아리' : '포포') + ' · 캐릭터 창 열기');
        }
        const max = api.maxHP(), row = $('hearts');
        if (row.children.length !== max + 1) { row.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15.500 2 12 2 7.800 2 4.800 4.300 3 6.800 3 9 3 11 4.300 12 6.400 13 4.300 15 3 17.200 3 19.700 3 22 4.800 22 7.800c0 4.200-3 7.700-10 13.200Z"/></svg>' + '<i></i>'.repeat(max); hp = null; }
        row.style.setProperty('--cell', (L.F ? Math.min(9, 88 / max - 2) : Math.min(18, 160 / max - 4)) + 'px');
        if (hp !== null && s.hp < hp) hurt = 0;
        hp = s.hp; hurt += dt;
        [...row.children].slice(1).forEach((e, i) => {
            const on = i < s.hp, lost = i === Math.ceil(s.hp) && hurt < .45, name = on ? 'f' : lost && Math.floor(hurt * 16) % 2 === 0 ? 'lost' : '';
            if (e.className !== name) e.className = name;
            css(e, { translate: lost && !api.calm ? `0 ${-6 * Math.sin(hurt / .45 * Math.PI)}px` : '0 0' });
        });
        const res = clamp(s.rpg.resonance / 100), charged = res >= 1;
        if (!charged && full > 0) laugh = 0;
        full = charged ? full + dt : 0; laugh += dt;
        E.ring.setAttribute('stroke-dashoffset', TAU * 57 * (1 - res));
        css(E.beam, { opacity: String(Math.min(1, full * 3)), rotate: api.calm ? '0deg' : T * 95 % 360 + 'deg' });
        css(E.lens, { scale: charged && full < .4 && !api.calm ? String(1 + .12 * Math.sin(full / .4 * Math.PI)) : '1', filter: charged ? 'drop-shadow(0 0 14px #ffd35e)' : 'none' });
        E.face.emo = hurt < .9 ? (hero === 'ari' ? 'pout' : 'uneasy') : charged ? 'joy' : laugh < 1.6 ? 'laugh' : p.chargeHeld && p.chargeT > .15 ? 'focus' : 'smile';
        cast.face(E.face, hero, E.face.emo);
        // resonance button: a grey star with a filling ring, then a star of rays
        const b = $('burstControl'), ring = b.querySelector('.ring');
        b.classList.toggle('hot', charged); b.classList.toggle('off', !charged);
        css(b, { boxShadow: charged ? `inset 0 0 0 3px #0b1c30,0 ${L.F ? 3 : 6}px 0 #5d4022,0 0 ${(26 + 10 * Math.sin(T * 5)) * (L.F ? .6 : 1)}px ${L.F ? 4 : 6}px #ffcf4acc` : '' });
        css(b.querySelector('.rays'), { opacity: charged ? '1' : '0', rotate: api.calm ? '0deg' : T * 40 % 360 + 'deg' });
        css(ring, { background: charged ? 'none' : `conic-gradient(${COLOR[hero][2]} ${res * 360}deg,#0000 0)` });
        flash(b, charged && !api.calm ? full % 1.4 : 9);
    }
    const flash = (b, t) => css(b.querySelector('.pop'), { opacity: t < .45 ? String(1 - t / .45) : '0', scale: String(1 + .42 * oc(clamp(t / .45))) });
    function buttons(dt, p) {
        const cool = (id, left, max, number) => {
            const e = $(id).querySelector('.cool'); e.hidden = left <= 0;
            if (left > 0) { css(e, { background: `conic-gradient(#0000 ${360 - clamp(left / max) * 360}deg,#050c1ed0 0)` }); text(e, number ? String(Math.ceil(left)) : ''); }
        };
        const c = api.cooldowns, skill = api.skill;
        cool('skillControl', c.skill, skill.cooldown, true); cool('dodgeControl', c.dodge, api.dash);
        ready.skill = was.skill > 0 && c.skill <= 0 ? 0 : ready.skill + dt; was.skill = c.skill; flash($('skillControl'), ready.skill);
        const place = `${(skill.index[0] + (hero === 'popo' ? 3 : 0)) * 20}% ${skill.index[1] * 50}%`;
        css($('skillControl').querySelector('.ic'), { backgroundPosition: place });
        const a = $('attackControl'), charge = p.chargeHeld ? clamp(p.chargeT / api.chargeFull) : 0;
        css(a.querySelector('.ring'), { background: charge > .08 ? `conic-gradient(${p.chargeReady ? '#ffe04a' : '#fff3cf'} ${charge * 360}deg,#0000 0)` : 'none' });
        a.classList.toggle('hot', p.chargeReady);
        css(a, { boxShadow: p.chargeReady ? `inset 0 0 0 3px #0b1c30,0 ${L.F ? 3 : 6}px 0 #5d4022,0 0 ${(24 + 8 * Math.sin(T * 14)) * (L.F ? .6 : 1)}px ${L.F ? 4 : 6}px #ffe04acc` : '' });
    }
    function found(dt, s) {
        const now = api.lightShown(s.light);
        if (light !== null && now > light) { gain = lt < 1.5 ? gain + now - light : now - light; lt = lt < 1.5 ? .15 : 0; text(E.light.firstElementChild, '+' + gain); }
        light = now; lt += dt; text($('lightCount'), String(now));
        const on = E.boss.classList.contains('hidden') ? 1 : 0;
        css(E.light, { opacity: String(on * seg(lt, 0, .15) * (1 - seg(lt, 1.3, 1.5))), translate: api.calm ? '0 0' : `${-14 * (1 - oc(seg(lt, 0, .22)))}px 0` });
    }
    function blows(dt) {
        const n = api.combo; if (n !== combo) { if (n > combo) ct = 0; combo = n; } ct += dt;
        const on = combo >= 3 && ct < 1.6; E.combo.hidden = !on; if (!on) return;
        text(E.combo.firstElementChild, String(combo));
        css(E.combo, { transform: `rotate(-5deg) scale(${api.calm ? 1 : 1 + .35 * (1 - oc(seg(ct, 0, .16)))})`, opacity: String(1 - seg(ct, 1.35, 1.6)) });
        css(E.combo.lastElementChild, { scale: `${1 - ct / 1.6} 1` });
    }
    function worry(dt) {
        const e = api.boss; if (!e) { boss = null; return; }
        if (boss?.e !== e) { boss = { e, shown: e.hp, hp: e.hp, since: 9, stage: e.bossStage || 1, broke: 9, wait: api.met ? .7 : .4 }; bossT = 0; }
        bossT += dt; boss.since += dt; boss.broke += dt;
        if (e.hp < boss.hp) boss.since = 0; boss.hp = e.hp;
        boss.shown = Math.max(e.hp, boss.shown + (e.hp - boss.shown) * (1 - Math.exp(-dt * (boss.since > .45 ? 6 : .4))));
        if ((e.bossStage || 1) > boss.stage) { boss.stage = e.bossStage; boss.broke = 0; }
        const gap = ['recover', 'transition'].includes(e.phase);
        css(E.boss, { opacity: String(oc(seg(bossT, 0, boss.wait))) });
        css($('bossFill'), { transform: `scaleX(${e.hp / e.max})` }); css(E.trail, { transform: `scaleX(${boss.shown / e.max})` });
        E.bar.style.setProperty('--edge', gap ? '#ffe04a' : '#e2bf78'); css(E.bar, { filter: gap ? `drop-shadow(0 0 ${8 + 4 * Math.sin(T * 9)}px #ffd35e)` : 'none' });
        [...at('.stg').children].forEach((s, i) => { s.classList.toggle('off', i < boss.stage - 1); css(s, { scale: i === boss.stage - 2 && boss.broke < .4 && !api.calm ? String(1 + 1.2 * (1 - boss.broke / .4)) : '1' }); });
    }
    // The sign to talk stands over the one you can talk to.
    function ask() {
        const i = api.interaction; if (!i || E.ask.classList.contains('hidden')) return;
        const o = i.x === undefined ? i.exit || i.device || i.object || i.obj : i, tall = i.type === 'npc' ? 182 : i.type === 'portal' ? 190 : 150, s = api.toScreen(o.x, (o.y ?? 651) - tall);
        const half = E.ask.firstElementChild.offsetWidth / 2, left = L.F ? L.SX : 36, clear = L.F ? Math.max(left + 240, card.right) : left + 560;
        let x = Math.max(left + half, Math.min(L.W - left - half, s.x)), under = x - half < clear;
        // Under the patrol line; on a low phone that would cover the keeper, so there it stands beside the line.
        if (under && L.F && api.toScreen(0, (o.y ?? 651) - 115).y < 180) { x = clear + half; under = false; }
        css(E.ask, { translate: `${x - safe[0]}px ${Math.max(under ? L.F ? 190 : 286 : L.F ? 150 : 250, s.y - (L.F ? 6 : 14) + (api.calm ? 0 : Math.sin(T * 3) * 3) - (T - nudge < .3 ? 12 * Math.sin((T - nudge) / .3 * Math.PI) : 0)) - safe[1]}px` });
    }

    // The button under a pressed key goes down with it.
    const KEY = { KeyA: 'attackControl', KeyJ: 'attackControl', Space: 'jumpControl', KeyD: 'dodgeControl', ShiftLeft: 'dodgeControl', ShiftRight: 'dodgeControl', KeyS: 'skillControl', KeyK: 'skillControl', KeyF: 'burstControl', KeyQ: 'snackButton', KeyH: 'snackButton' };
    addEventListener('keydown', e => { if (api.mode === 'play' && KEY[e.code]) $(KEY[e.code]).classList.add('dn'); });
    addEventListener('keyup', e => { if (KEY[e.code]) $(KEY[e.code]).classList.remove('dn'); });
    const up = () => box.querySelectorAll('.dn').forEach(e => e.classList.remove('dn'));
    addEventListener('blur', up);

    function frame(dt) {
        const mode = api.mode, s = api.state;
        if (!s || !['play', 'scene', 'dialogue'].includes(mode)) { if (mode !== 'play') up(); return; }
        T += dt;
        const t = api.sceneT, away = mode === 'scene' ? 1 - oc(seg(t, 0, .25)) + oc(seg(t, 2.3, 2.6)) : 1;
        for (const e of [E.me, E.top, E.pad, E.stick, E.ask]) css(e, { opacity: String(away) });
        if (mode === 'dialogue') return;
        keeper(dt, s, api.player); buttons(dt, api.player); found(dt, s); worry(dt);
        if (mode !== 'play') { E.say.hidden = cards.hidden = true; css(E.quest, { opacity: '0' }); return; }
        words(dt); gifts(dt); patrol(dt); blows(dt); ask();
    }
    return {
        fit, frame, say, note, gave, hint: (words, told) => { later = { words, told }; }, quest, done, unfold: () => { open = 3; },
        get hurt() { return hurt; }, get quiet() { return quiet(); },
        get card() { return card; },
        get got() { return got ? (L.F ? 62 + safe[1] + cards.offsetHeight + (E.say.hidden ? 0 : E.say.offsetHeight + 6) : 0) : 0; },
        get says() { return !E.say.hidden; },
        get reading() { return !!(line || waiting || notes.length); }, get speaking() { return !!(line && !line.note || waiting); },
        hush(keep) { line = waiting = null; if (!keep) later = null; if (!keep) notes = []; E.say.hidden = true; },
        clear() { this.hush(); got = null; cards.hidden = true; hp = light = null; lt = hurt = laugh = ct = pop = 9; full = 0; stamp = null; boss = null; q = { title: '', n: 0, goal: 0 }; E.quest.classList.remove('done'); }
    };
};
