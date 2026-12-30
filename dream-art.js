'use strict';
/* Pictures: what the first screen needs comes first, the rest follows behind. A place opens only when its own pictures are here (game.js loop). */
window.createDreamArt = (C, keys, images) => {
    const homes = new Map(), here = new Set(), asked = new Map(), open = new Set(), sleep = ms => new Promise(r => setTimeout(r, ms));
    const known = new Set(keys), home = (key, map) => { if (known.has(key)) homes.set(key, (homes.get(key) || new Set()).add(map)); };
    // A picture belongs to the places that show it. One that belongs nowhere is wanted from the start.
    C.maps.forEach((m, i) => {
        home(m.backdrop, i);
        for (const e of m.enemies) for (const id of [e.variant, e.type]) { home(DREAM_MOTION_ART.creatures[id]?.key, i); home(DREAM_PURIFICATION.forms[id]?.key, i); home(id + 'V415', i); }
    });
    for (const key of keys) if (/^w2/.test(key) && !homes.has(key)) C.maps.forEach((m, i) => m.world === 2 && home(key, i));
    for (const key of keys) images[key] = new Image();
    const of = map => keys.filter(k => homes.get(k)?.has(map));

    function get(key) {
        if (!asked.has(key)) asked.set(key, new Promise(done => {
            const im = images[key];
            im.onload = () => {
                const size = window.DREAM_EQUIPMENT.bodySizes[key];
                if (size && (im.width !== size[0] || im.height !== size[1])) {
                    const body = images[key] = document.createElement('canvas');
                    [body.width, body.height] = size;
                    body.getContext('2d').drawImage(im, 0, 0, ...size);
                }
                here.add(key); done(true);
            };
            im.onerror = () => { setTimeout(() => asked.delete(key), 2000); done(false); }; // may be asked for again
            im.src = window.DREAM_ART_V49.files[key] || 'assets/' + key + '.webp';
        }));
        return asked.get(key);
    }
    return {
        of, late: homes,
        // Everything without a home, and the places named. Gives the number that failed.
        async first(maps, progress) {
            const list = [...new Set([...keys.filter(k => !homes.has(k)), ...maps.flatMap(of)])]; let n = 0;
            const ok = await Promise.all(list.map(k => get(k).then(good => { if (good) progress(++n, list.length); return good; })));
            return ok.filter(x => !x).length;
        },
        // The rest, nearest place first, four at a time.
        rest(from) {
            const way = [from]; for (const i of way) for (const e of C.exits[i] || []) if (!way.includes(e.to)) way.push(e.to);
            const list = [...new Set([...way.flatMap(of), ...homes.keys()])];
            for (let i = 0; i < 4; i++) (async () => { for (let k; (k = list.shift());) if (!await get(k)) { list.push(k); await sleep(2100); } })();
        },
        // 1 = this place can be drawn. Less = the share that has come; what is missing goes to the front.
        ready(map) {
            if (open.has(map)) return 1;
            const need = of(map), n = need.filter(k => here.has(k)).length;
            if (n === need.length) { open.add(map); return 1; }
            need.forEach(get); return n / need.length;
        }
    };
};
