'use strict';
/* Making things out of what was gathered: snacks and keepsakes of the harbour. */
window.createDreamRegionUI = function ({ C, api, state, own, add, take, icon }) {
    const U = window.DREAM_BENCH;
    let picked = '';
    function craft(id) {
        const recipe = C.regionRecipes.find(r => r.id === id);
        if (!recipe || state().map !== 2 || !state().flags.metLumen) return false;
        if (C.items[id].type === 'equipment' && own(id) > 0) return false;
        if (own(id) >= 999 || Object.entries(recipe.cost).some(([key, n]) => own(key) < n)) return false;
        for (const [key, n] of Object.entries(recipe.cost)) take(key, n);
        add(id, 1, false); api.save(); api.refresh(); return true;
    }
    // Who carries it: the names of the worries that drop it.
    const from = id => id === 'moonFlour' || id === 'honey' ? '마들렌의 찬장' : id === 'seaGlass' ? '조수종 소라게 · 파도 상자' : Object.values(C.regionCreatures).filter(c => c.material === id).map(c => c.name).slice(0, 2).join(' · ');
    function workshop(uid) {
        if (C.regionRecipes.some(r => r.id === uid || r.cost[uid])) picked = C.regionRecipes.find(r => r.id === uid || r.cost[uid]).id;
        const r = C.regionRecipes.find(r => r.id === picked) || C.regionRecipes[0], it = C.items[r.id], parts = Object.entries(r.cost), enough = parts.map(([id, n]) => own(id) >= n), i = enough.indexOf(false);
        const made = it.type === 'equipment' && own(r.id) > 0, name = id => C.items[id].name, tail = w => (w.charCodeAt(w.length - 1) - 44032) % 28 > 0 ? '이' : '가';
        const no = made ? '이미 만들었어요.' : !state().flags.metLumen ? '항구에서 루멘 반장을 만나면 만들 수 있어요.' : state().map !== 2 ? '잠의 항구에서 만들 수 있어요.' : own(r.id) >= 999 ? '더 담을 자리가 없어요.' : i >= 0 ? `${name(parts[i][0])}${tail(name(parts[i][0]))} ${parts[i][1] - own(parts[i][0])}개 모자라요.` : '';
        U.show(api, 'regionWorkshop', '제작', {
            sub: 'make', hold: icon(it.icon, 366), scene: { h: state().active, n: parts.length, lit: made ? parts.length : enough }, redraw: () => workshop(),
            html: U.cells('recipe', '만들 것', C.regionRecipes.map(x => { const it = C.items[x.id], n = own(x.id), keep = it.type === 'equipment'; return { id: x.id, icon: icon(it.icon, 96), sel: x === r, tag: !keep && n ? U.count(n) : '', mark: keep && n ? 'check' : '', dim: !Object.entries(x.cost).every(([id, k]) => own(id) >= k) && !(keep && n), label: it.name }; })) + U.purse(state().light, state().rpg.fragments),
            detail: `<p class="kind">${it.type === 'equipment' ? '항구 기념품 · 한 번만 만들어요' : '순찰 간식'}</p><h1>${it.name}</h1><p class="read sh">${it.effect}</p>${parts.map(([id, n]) => U.cost(icon(C.items[id].icon, 46), name(id), own(id), n, from(id))).join('')}${U.why(no)}${U.gold('craftMake', '만들기', !!no)}`,
            on: { recipe: id => { picked = id; workshop(); } },
            click: { craftMake() { if (U.busy() || !craft(r.id)) return; U.make(api, { say: '완성!', done() { api.sound('clear'); workshop(); } }); } }
        });
    }
    return { craft, workshop };
};
