'use strict';
// Moments drawn over the world with page elements and the browser's own animation: rewards flying to
// their place, the one wide band, the dream stamp, a skill's first name, a boss's entrance.
// Nothing here changes the save. Numbers in the save are final before anything flies.
window.createDreamMoments = function ({ $, settings, game }) {
    const IN = 'cubic-bezier(.22,1,.36,1)', POP = 'cubic-bezier(.34,1.56,.64,1)', PULL = 'cubic-bezier(.55,.06,.68,.19)';
    const stage = $('stage'), sky = $('world'), calm = () => settings.reducedMotion;
    const layer = document.createElement('div');
    layer.id = 'moments';
    layer.setAttribute('aria-hidden', 'true');
    stage.append(layer);
    const node = (cls, text = '', parent = layer) => { const n = document.createElement('div'); n.className = cls; n.textContent = text; parent.append(n); return n; };
    const play = (el, frames, ms, easing = IN, delay = 0) => el.animate(frames, { duration: ms, delay, easing, fill: 'backwards' });
    const pop = (el, k = 1.12, ms = 160) => { if (!calm()) play(el, [{ scale: 1 }, { scale: k }, { scale: 1 }], ms, POP); };

    // Centre of a page element, or of a point in the world, in stage units.
    function at(el) {
        const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect(), k = s.width / stage.offsetWidth;
        return { x: (r.left + r.width / 2 - s.left) / k, y: (r.top + r.height / 2 - s.top) / k, w: r.width / k, h: r.height / k };
    }
    function inWorld(x, y) {
        const c = at(sky), v = game.view, k = c.w / v.W, p = v.toScreen(x, y);
        return { x: c.x - c.w / 2 + p.x * k, y: c.y - c.h / 2 + p.y * k };
    }

    let flying = 0;
    // Lights leave `from` and dive into `el`. land(share) is called for each one that arrives.
    function fly(from, el, { n = 1, color = '#fff3cf', size = 9, gap = .05, land = () => {} } = {}) {
        if (calm() || !el.offsetParent || flying + n > (game.touch ? 12 : 24)) { land(1); return; }
        const to = at(el);
        for (let i = 0; i < n; i++) {
            const dot = node('flight'), cx = (from.x + to.x) / 2 + (i % 2 ? 1 : -1) * (20 + i * 14), cy = Math.max(10, Math.min(from.y, to.y) - 90);
            dot.style.cssText = `width:${size * 4}px;height:${size}px;--light:${color};offset-path:path("M${from.x} ${from.y}Q${cx} ${cy} ${to.x} ${to.y}")`;
            flying++;
            const a = dot.animate([{ offsetDistance: '0%', opacity: 0 }, { opacity: 1, offset: .08 }, { offsetDistance: '100%', opacity: 1 }], { duration: 550, delay: i * gap * 1000, easing: PULL, fill: 'both' });
            a.onfinish = () => { if (!dot.isConnected) return; dot.remove(); flying = Math.max(0, flying - 1); land(1 / n); };
        }
    }

    // Small clock for things that follow each other; it stops while a window is open.
    let later = [];
    const after = (t, run) => later.push({ t, run });

    // The numbers on screen wait for the lights; the save already has them.
    let owed = 0, held = null;
    function purified(e, { level, light, first, boss, reveal, height }) {
        const start = first || boss ? reveal : .55, from = () => inWorld(e.x, (e.floorY ?? e.y) - height * .5);
        owed += light;
        held = { ...(held || { ...game.progress(), level }), until: start + .75 };
        after(start, () => {
            fly(from(), $('activePortrait'), { n: boss ? 12 : Math.min(6, Math.max(1, light)), gap: boss ? .03 : .05, land: share => { owed = Math.max(0, owed - light * share); game.refresh(); } });
            fly(from(), $('activePortrait'), { n: 3, color: '#bfe8ff' });
        });
    }
    // What the counter and the bar should show right now.
    const lightShown = n => { if (!flying && !later.length) owed = 0; return Math.round(n - owed); };
    const progressShown = now => held ? held.level < now.level && held.full ? { level: held.level, fill: 1 } : held : now;

    function levelUp(to, text, small) {
        const wait = held ? held.until : 0;
        if (held) after(wait, () => { if (held) held.full = true; game.refresh(); });
        after(wait + (held ? .5 : 0), () => band({
            kind: 'level', big: '레벨 ' + to, small, text, hold: 2.05,
            show() {
                held = null;
                game.refresh();
                game.levelLight();
                pop($('levelText'), 1.3, 300);
                if (!calm()) {
                    play($('xpFill').parentElement, [{ filter: 'brightness(3)' }, { filter: 'none' }], 120);
                    play($('hearts'), [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], 400, IN, 340);
                }
            }
        }));
    }

    // One wide band at a time: the place's name first, then a level. A fight makes levels wait.
    const box = $('zoneSplash'), seen = {};
    let bands = [], now = null, rest = 0;
    function band(b) { bands.push({ waited: 0, ...b }); if (b.kind === 'zone') bands.unshift(bands.pop()); }
    function zone(name, night) {
        const t = performance.now(), again = t - (seen[name] ?? -1e9) < 60000;
        seen[name] = t;
        bands = bands.filter(b => b.kind !== 'zone');
        if (now?.kind === 'zone') hideBand();
        if (!again) band({ kind: 'zone', small: night, big: name, hold: 2.3 });
    }
    function showBand(b) {
        now = b;
        b.left = b.hold;
        box.className = 'news ' + b.kind;
        box.querySelector('.k').textContent = b.small;
        box.querySelector('.w').textContent = b.big;
        b.show?.();
    }
    function hideBand() {
        if (!now) return;
        now = null;
        rest = .15;
        box.className = 'news hidden';
    }
    // Talk or a window took the screen: a band that had only just begun comes back afterwards.
    function interrupt(drop) {
        const b = now;
        hideBand();
        if (drop) bands = bands.filter(x => x.kind !== 'zone');
        else if (b && b.left > b.hold * .6) { b.show = null; bands.unshift(b); }
    }
    function tickBands(dt) {
        if (now) {
            now.left -= dt;
            if (now.left <= .18) box.classList.add('leaving');
            if (now.left <= 0) hideBand();
            return;
        }
        if ((rest -= dt) > 0) return;
        const next = bands[0];
        if (!next || game.shine) return; // what a friend is giving first
        if (next.kind === 'zone' || !game.fighting) return showBand(bands.shift());
        if ((next.waited += dt) > 8) { bands.shift(); next.show?.(); game.notice(next.text); }
    }

    // A patrol is finished where you stand; the stamp itself waits in the journal. The band waits for the last light.
    const questDone = (name, wait) => after(wait + 1.5, () => { band({ kind: 'quest', small: '의뢰 완료', big: name, text: '의뢰 완료 · ' + name, hold: 1.9, show() { pop($('journalButton'), 1.25, 200); } }); });
    // The learned skill lights up in the tree it was bought from.
    function learned(from, medal, link) {
        if (calm() || !medal) return;
        fly(from, medal, { color: '#ffd98a' });
        play(medal, [{ filter: 'grayscale(1) brightness(.6)', scale: 1 }, { filter: 'none', scale: 1.14, offset: .6 }, { filter: 'none', scale: 1 }], 250, POP, 550);
        const halo = node('learn-ring', '', medal);
        halo.innerHTML = '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="28" pathLength="1"/></svg>';
        play(halo.querySelector('circle'), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 400, IN, 550).onfinish = () => play(halo, [{ opacity: 1 }, { opacity: 0 }], 200).onfinish = () => halo.remove();
        if (link) play(link, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], 300, IN, 750);
    }
    // Real time on purpose: the world slows down around the name.
    let calling = false;
    function callName(name, color, side) {
        calling = true;
        const n = node('skill-call', name);
        n.style.setProperty('--skill', color);
        const x = side * 160, off = side * (720 + 120), done = () => { n.remove(); calling = false; };
        if (calm()) { n.style.translate = `calc(-50% + ${x}px) 0`; play(n, [{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .8 }, { opacity: 0 }], 650).onfinish = done; return; }
        const to = (px, more) => ({ translate: `calc(-50% + ${px}px) 0`, ...more });
        n.animate([to(off, { opacity: 1, easing: IN }), to(x, { opacity: 1, offset: .185, easing: 'linear' }), to(x + side * 14, { opacity: 1, offset: .77, easing: 'cubic-bezier(.4,0,1,1)' }), to(x + side * 14, { opacity: 0 })], { duration: 650 }).onfinish = done;
    }

    // Camera push shared by the first purification and a boss's entrance.
    let near = null;
    const closeUp = (x, y, k, ms, hold) => { if (!calm()) near = { x, y, k, ms, hold, t: 0 }; };
    function tickNear(dt) {
        const n = near, t = (n.t += dt * 1000), back = t - n.ms - n.hold;
        const share = t < n.ms ? 1 - (1 - t / n.ms) ** 5 : back < 0 ? 1 : 1 - ease(Math.min(1, back / n.ms));
        game.push = { x: n.x, y: n.y, k: 1 + (n.k - 1) * share };
        if (back >= n.ms) stopNear();
    }
    function stopNear() { near = game.push = null; }
    let scene = null;
    const ease = k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
    function entrance(boss, { name, small, done }) {
        scene = { t: 0, boss, done, from: game.camera, to: game.cameraAt(boss.x, .62), parts: [] };
        if (calm()) game.camera = scene.to;
        Object.assign(scene, { name, small }); // drawn by dream-marks.js
        scene.parts.push(node('scene-skip', game.touch ? '화면을 누르면 넘어가요' : '아무 단추나 누르면 넘어가요'));
    }
    function tickScene(dt) {
        const s = scene, was = s.t;
        s.t += dt;
        const hit = t => was < t && s.t >= t;
        if (!calm()) game.camera = s.from + (s.to - s.from) * (s.t < 2.2 ? ease(Math.min(1, Math.max(0, (s.t - .15) / .7))) : 1 - ease(Math.min(1, (s.t - 2.2) / .4)));
        if (hit(.9)) { game.roar(s.boss, true); closeUp(s.boss.x, s.boss.y - 130, 1.08, 400, 900); }
        if (hit(2.2)) s.parts.forEach(p => p.classList.add('leaving'));
        if (s.t >= 2.6) endScene();
    }
    function endScene() {
        if (!scene) return;
        const s = scene;
        scene = null;
        stopNear();
        s.parts.forEach(p => p.remove());
        game.camera = s.from;
        game.roar(s.boss, false);
        s.done();
    }

    return {
        purified, levelUp, zone, interrupt, questDone, learned, callName, closeUp, inWorld, at, entrance, pop, after,
        lightShown, progressShown,
        get showing() { return !!now || calling || !!bands[0] && bands[0].kind !== 'level'; },
        get band() { return !!now; },
        get intro() { return scene; },
        skip: () => { if (scene && scene.t > .3) endScene(); },
        tick(dt, mode) {
            if (near && ['scene', 'play', 'dialogue'].includes(mode)) tickNear(dt);
            if (mode === 'scene') { if (scene) tickScene(dt); return; }
            if (mode !== 'play' && mode !== 'dialogue') return;
            const due = later.filter(x => (x.t -= dt) <= 0);
            later = later.filter(x => x.t > 0);
            for (const x of due) x.run();
            if (held && (held.until -= dt) <= 0 && !held.full) held = null;
            if (mode === 'play') tickBands(dt);
        },
        clear() {
            layer.replaceChildren();
            calling = false;
            scene = null;
            stopNear();
            flying = owed = 0; held = null; later = []; bands = [];
            hideBand();
        }
    };
};
