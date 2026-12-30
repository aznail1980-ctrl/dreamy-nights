'use strict';
/* The bench of the bag: make one thing stronger, or take many apart. Numbers and rules live in gear-system.js. */
window.createDreamGearUI = ({ C, G, api, state, icon, stats }) => {
    const U = window.DREAM_BENCH, r = () => state().rpg;
    let picked = '', grade = 'all', mode = 'upgrade', marked = new Set(), asking = false, note = '';
    const names = { attack: '정화 위력', skill: '꿈빛 파동', hp: '최대 마음', speed: '이동 속도', resonance: '공명 획득', dodge: '대시 대기 감소' };
    const fmt = (k, v) => ['speed', 'resonance'].includes(k) ? Math.round(v * 1000) / 10 + '%' : k === 'dodge' ? v + '초' : v;
    const unlocked = () => !!(state().flags.metLumen || state().flags.completed), inUse = g => Object.values(r().equippedUids).includes(g.uid);
    const item = g => C.items[g.itemId], late = '항구에서 루멘 반장을 만나면 다듬을 수 있어요.';
    const save = sound => { state().hp = Math.min(state().hp, api.maxHP()); api.save(); api.refresh(); if (sound) api.sound(sound); };
    // Worn first, then the strongest.
    const rank = g => ['low', 'common', 'rare', 'unique'].indexOf(item(g).grade);
    const sorted = () => [...r().gear].sort((a, b) => inUse(b) - inUse(a) || b.level - a.level || rank(b) - rank(a));
    const cell = (g, more) => ({ id: g.uid, icon: icon(item(g).icon, 96), tag: g.level ? '+' + g.level : '', grade: item(g).grade, mark: inUse(g) ? 'check' : g.locked ? 'lock' : '', label: `${G.name(g)}, ${C.grades[item(g).grade].name}${inUse(g) ? ', 쓰는 중' : ''}${g.locked ? ', 잠금' : ''}`, ...more });
    const lines = (now, then) => Object.keys(names).filter(k => now[k] || then?.[k]).map(k => U.row(names[k], '+' + fmt(k, now[k] || 0), then && '+' + fmt(k, then[k] || 0))).join('');
    const lock = g => { g.locked = !g.locked; save('equip'); };

    function open(uid, next) {
        if (['upgrade', 'dismantle'].includes(next)) mode = next;
        if (api.mode !== 'play' && !(api.mode === 'modal' && ['bag', 'npc', 'characterDetail', 'gearWorkshop', 'regionWorkshop', 'cook'].includes(api.modalKind))) return;
        if (api.modalKind !== 'gearWorkshop' || next) { asking = false; note = ''; if (mode === 'upgrade') marked.clear(); }
        if (uid && G.find(r(), uid)) { picked = uid; grade = 'all'; }
        marked = new Set([...marked].filter(id => !G.protection(r(), G.find(r(), id))));
        const list = sorted().filter(g => grade === 'all' || item(g).grade === grade), off = mode === 'dismantle';
        const g = list.find(x => x.uid === picked) || (off ? null : list[0]); picked = g?.uid || '';
        const html = U.filters('grade', [['all', '전체'], ...Object.entries(C.grades).map(([id, v]) => [id, U.knots(id, U.phone() ? 5 : 7, true) + v.name])], grade)
            + U.cells(off ? 'mark' : 'pick', '장비', list.map(x => cell(x, off ? { sel: marked.has(x.uid), dim: !!G.protection(r(), x) } : { sel: x === g })), '이 등급의 장비가 없어요.', 12) + U.purse(state().light, r().fragments);
        U.show(api, 'gearWorkshop', off ? '장비 분해' : '장비 강화', {
            ...(off ? apart(g) : better(g)), html, sub: off ? 'off' : 'up', redraw: () => open(), back: () => asking && !(asking = false) && (open(), true)
        });
    }
    function better(g) {
        if (!g) return { detail: '<h1>장비를 골라요</h1>', scene: { h: state().active, n: 5 } };
        const max = g.level >= G.maxLevel, need = max ? 0 : G.costs[g.level], short = need - r().fragments, it = item(g);
        const no = max ? '이미 가장 높은 단계예요.' : !unlocked() ? late : short > 0 ? `잔해물이 ${short}개 모자라요. 안 쓰는 장비를 분해하면 모여요.` : '';
        const detail = `${U.kind(it.grade)}${U.named(it.name, g.level ? '+' + g.level : '')}${lines(G.stats(g), max ? null : G.stats({ ...g, level: g.level + 1 }))}
            ${max ? '' : U.cost('<img src="assets/item-dust.webp" alt="">', '꿈빛 잔해물', r().fragments, need)}${U.why(no)}${U.gold('forgeUpgrade', max ? '다 다듬었어요' : '강화하기', !!no)}
            <div class="row0">${inUse(g) ? U.now('쓰는 중') : U.pill('id="forgeEquip"', '이 장비 쓰기')}${U.pill('id="forgeLock"', U.mark('lock') + (g.locked ? '잠금 풀기' : '잠그기'), { on: g.locked })}</div>
            <p class="sm sh">실패하거나 부서지지 않아요. 끼고 있는 장비도 바로 다듬을 수 있어요.</p>`;
        return {
            hold: icon(it.icon, 366), detail, scene: { h: state().active, n: 5, lit: g.level, grade: it.grade }, on: { pick: id => { picked = id; open(); }, grade: id => { grade = id; open(); } },
            click: {
                forgeUpgrade() { if (U.busy() || !unlocked() || !G.upgrade(r(), g.uid, g.level)) return; save(); U.make(api, { blows: true, star: it.slot === 'weapon' && state().active === 'popo', say: '강화 성공!', done() { api.sound('clear'); open(); } }); },
                forgeEquip() { if (G.equip(r(), g.uid)) save('equip'); open(); }, forgeLock() { lock(g); open(); }
            }
        };
    }
    function apart(g) {
        const review = G.quote(r(), [...marked]), pile = [...marked].map(id => G.find(r(), id)), reason = g && G.protection(r(), g), few = pile.slice(-7);
        const say = reason ? { '장착 중인 장비예요.': '쓰고 있는 장비예요.', '잠근 장비예요.': '잠가 둔 장비예요.' }[reason] || reason : '';
        const detail = `<p class="kind">고른 장비 ${pile.length}개</p><h1>받을 잔해물 <small class="num">${review.ok ? review.reward : 0}</small></h1>
            ${g ? `<div class="stt"><span>${G.name(g)}</span><b class="num">${reason ? U.mark('lock') : '+' + G.yieldOf(g)}</b></div>` : ''}<p class="read sh">${say || note || '분해할 장비를 여러 개 골라요. 강화에 쓴 잔해물의 절반도 돌려받아요.'}</p>
            ${U.why(!unlocked() ? late : '')}${U.gold('forgeReview', '분해하기', !unlocked() || !review.ok)}
            <div class="row0">${U.pill('id="forgeSelectLow"', '저급·일반 모두')}${U.pill('id="forgeClear"', '다시 고르기', { off: !pile.length })}${g && (!reason || g.locked) ? U.pill('id="forgeLock"', g.locked ? '잠금 풀기' : '잠그기', { on: g.locked }) : ''}</div>`;
        return {
            hold: few.length ? `<div class="pile p${few.length}">${few.map(x => icon(item(x).icon, 150)).join('')}</div>` : `<div class="pile p0">${icon('dust', 220)}</div>`, detail,
            over: asking ? U.ask('이 장비들을 분해할까요?', `<p>장비 ${pile.length}개가 사라지고 꿈빛 잔해물 ${review.reward}개를 받아요. 되돌릴 수 없어요.</p><ul class="list">${pile.map(x => `<li>${icon(item(x).icon, 36)}<span>${G.name(x)}</span><b class="num">+${G.yieldOf(x)}</b></li>`).join('')}</ul>`, U.gold('forgeConfirm', pile.length + '개 분해하기') + U.pill('id="forgeCancel"', '그만두기')) : '',
            scene: { h: state().active }, focus: asking ? '#forgeCancel' : undefined,
            on: { mark: id => { const x = G.find(r(), id); picked = id; note = ''; if (!G.protection(r(), x)) marked.has(id) ? marked.delete(id) : marked.add(id); api.sound('tap'); open(); }, grade: id => { grade = id; open(); } },
            click: {
                forgeSelectLow() { for (const x of r().gear) if (['low', 'common'].includes(item(x).grade) && !G.protection(r(), x)) marked.add(x.uid); picked = ''; note = marked.size ? '' : '분해할 저급·일반 장비가 없어요.'; open(); },
                forgeClear() { marked.clear(); picked = ''; open(); }, forgeLock() { lock(g); open(); },
                forgeReview() { if (unlocked() && review.ok) { asking = true; open(); } }, forgeCancel() { asking = false; open(); },
                forgeConfirm() {
                    asking = false;
                    if (!unlocked() || !G.dismantle(r(), review)) { note = '장비가 바뀌었어요. 다시 골라 주세요.'; return open(); }
                    save(); open(); // the list is right at once; the light follows
                    U.make(api, { say: `잔해물 +${review.reward}`, done() { marked.clear(); picked = ''; api.sound('clear'); open(); } });
                }
            }
        };
    }
    return { open, lines, sorted, cell, lock, save, unlocked };
};
