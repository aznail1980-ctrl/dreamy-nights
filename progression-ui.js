'use strict';
window.createDreamProgressUI = function(api) {
    const P = window.DREAM_PROGRESS, $ = id => document.getElementById(id), NEED = [0, 2, 4, 8];
    let selected = { branch: 'attack', stage: 1 }, playing = true, confirming = false;
    const paths = { attack: '공격의 길', guard: '보호의 길', control: '제어의 길' };
    const traits = { attack: '세 번째 별빛', guard: '다시 일어설 용기', control: '한 걸음의 기회' };
    // One line and two numbers. The traits' numbers are the ones the fight code uses; every other number is read from DREAM_PROGRESS.
    const TRAIT = { attack: ['세 번째 공격이 더 세고 멀리 닿아요.', ['위력', '+1'], ['거리', '+45']], guard: ['마음이 적을 때 피해를 한 번 절반으로 줄여요.', ['피해', '절반'], ['쉬는 시간', '25초']], control: ['대시한 바로 뒤의 첫 공격이 더 멀리 닿아요.', ['거리', '+45'], ['대시 뒤', '1.8초']] };
    const LINE = {
        ari: { attack: ['앞쪽으로 긴 별빛을 이어서 보내요.', '나간 별빛이 되돌아오며 한 번 더 정화해요.'], control: ['둘레의 어둑이를 내 앞으로 끌어와 묶어요.', '끌어와 묶고, 풀릴 때 매듭이 터져요.'] },
        popo: { attack: ['바닥을 울려 둘레를 한 번에 정화해요.', '울림이 두 겹이 되어 더 멀리 퍼져요.'], control: ['둘레의 어둑이를 공중으로 띄워요.', '더 높이 띄우고, 떨어질 때 쿵 울려요.'] },
        guard: ['밀어내고, 한 번 막아 되받아쳐요.', '두 겹의 보호막으로 두 번 막아요.']
    };
    function facts(s, b, n) {
        if (n === 2) return TRAIT[b];
        const k = P.preview(s, b, n), line = b === 'guard' ? LINE.guard : LINE[s.active][b];
        return [line[n === 3 ? 1 : 0], b === 'guard' ? ['되받기', k.shield.power] : ['위력', k.damage], ['쉬는 시간', k.cooldown + '초']];
    }
    // The numbers that jump out of the worry in the moving picture: [seconds, power, last one].
    function hits(s, b, n) {
        if (n === 2) return [];
        const k = P.preview(s, b, n), list = k.ticks.map(([t, power]) => [t || .04, power, false]);
        if (k.bind) list.push([k.bind.pull ? .9 : .8, k.bind.power, true]); else if (b === 'attack') list[list.length - 1][2] = true;
        return list;
    }
    const title = (s, b, n) => n === 2 ? traits[b] : P.names[s.active][b] + (n === 3 ? ' · 깊은 꿈빛' : '');
    function open(focus) {
        if (!api.state || !['play', 'modal'].includes(api.mode)) return;
        const DW = window.DREAM_WINDOWS, { at, pill } = window.DREAM_WINDOW_UI;
        if (!document.querySelector('#modal[data-kind="growth"]:not(.hidden)')) { confirming = false; playing = true; DW.play(.6); }
        const { F, SX } = DW.size(), s = api.state, g = s.growth, info = P.info(s), safe = P.safe(s, api.player), { branch: b, stage: n } = selected;
        const known = P.learned(s, b, n), why = P.reason(s, b, n), using = (k, i) => i === 2 ? g.passives.includes(k) : g.active === k, name = title(s, b, n), [line, one, two] = facts(s, b, n);
        const state = (k, i) => P.learned(s, k, i) ? (using(k, i) ? '사용 중' : '배웠어요') : !P.reason(s, k, i) ? '배울 수 있음' : info.level < NEED[i] ? `Lv. ${NEED[i]} 필요` : i > 1 && !P.learned(s, k, i - 1) ? '앞 단계 필요' : '포인트 필요';
        const button = F ? '기술 단추' : 'S 단추', off = safe ? '' : ' disabled';
        let act, note;
        if (!known) { act = why ? '<button type="button" class="gold" id="growthLearn" disabled>아직 배울 수 없어요</button>' : '<button type="button" class="gold press" id="growthLearn">배우기 · 1포인트</button>'; note = why || (n === 1 && g.active === 'base' ? `배우면 바로 ${button}에서 쓸 수 있어요.` : '성장 포인트 1개로 배워요.'); }
        else if (n === 2) {
            const on = using(b, 2), full = !on && g.passives.length > 1;
            act = `<button type="button" class="gold press" id="growthPassive"${full ? ' disabled' : off}>${on ? '이 특성 빼기' : '자동 특성으로 사용'}</button>`;
            note = !safe ? '특성 바꾸기는 항구·몽글 마을·야영지에서 할 수 있어요.' : on ? '자동으로 발동하고 있어요.' : full ? '자동 특성은 두 개까지예요. 하나를 먼저 빼 주세요.' : '배운 특성이에요.';
        }
        else { act = using(b, n) ? '<button type="button" class="gold" id="growthEquip" disabled>지금 쓰는 기술</button>' : `<button type="button" class="gold press" id="growthEquip"${off}>이 기술 사용하기</button>`; note = using(b, n) ? `${button}로 쓰고 있어요.` : safe ? '배운 기술이에요.' : '기술 바꾸기는 항구·몽글 마을·야영지에서 할 수 있어요.'; }
        const words = `<div${at({ left: F ? SX : 76, top: F ? 55 : 104, width: F ? 310 : 600, i: 1 })}><p class="jua sh way" style="color:${{ attack: '#ffcf6b', guard: '#7fe3d2', control: '#c9a6ff' }[b]}">${paths[b]} · ${n}단계${n === 2 ? ' 자동 특성' : ''}</p><h1 class="jua big s${name.length > 9 ? ' long' : ''}">${name}</h1><p class="sh desc">${line}</p><div class="stat">${[one, two].map(([label, value]) => `<div>${label}<b class="num">${value}</b></div>`).join('')}</div><p class="sh burst"><b>${F ? '공명기' : 'F · 공명기'} ${P.names[s.active].burst}</b> 공명이 가득 차면 세 번 정화해요.</p></div>`;
        const tools = `<div class="row0"${at({ right: F ? SX : 40, top: F ? 62 : 96, i: 3 })}>${pill('id="growthMotion"', playing ? (F ? '멈추기' : '동작 멈추기') : F ? '보기' : '동작 보기')}${pill('id="growthBase"', g.active === 'base' ? (F ? '기본 쓰는 중' : '기본 꿈빛 쓰는 중') : F ? '기본 꿈빛' : '기본 꿈빛 쓰기', { off: !safe || g.active === 'base' })}${pill('id="growthReset"', F ? '다시 배우기' : '무료로 다시 배우기', { off: !safe || !g.nodes.length })}</div>`;
        const away = safe ? '' : `<p class="sh safe"${at({ right: F ? SX : 46, top: F ? 110 : 150, i: 3 })}>기술 바꾸기와 다시 배우기는<br>항구·몽글 마을·야영지에서 할 수 있어요.</p>`;
        const tiles = `<div class="tiles" role="group" aria-label="기술 아홉"${at({ left: F ? SX : 0, right: F ? SX : 0, bottom: F ? 12 : 26, i: 2 })}>${P.branches.flatMap((k, bi) => [1, 2, 3].map(i => `<button type="button" id="growthNode-${k}${i}" class="tile ${P.learned(s, k, i) ? 'known' : P.reason(s, k, i) ? 'lock' : 'can'}${k === b && i === n ? ' sel' : ''}" data-growth-node="${k}:${i}" aria-pressed="${k === b && i === n}" aria-label="${paths[k]} ${i}단계, ${title(s, k, i)}, ${state(k, i)}" style="--c:${{ attack: '#ffcf6b', guard: '#7fe3d2', control: '#c9a6ff' }[k]}${i === 1 && bi ? `;margin-left:${F ? 10 : 22}px` : ''}"><span class="ic" aria-hidden="true" style="background-position:${(bi + (s.active === 'popo' ? 3 : 0)) * 20}% ${(i - 1) * 50}%"></span><span class="t">${F ? '' : `<b>${i === 3 ? '깊은 꿈빛' : title(s, k, i)}</b>`}<small>${state(k, i)}</small></span></button>`)).join('')}</div>`;
        const next = info.available < 1 && info.nextPoint ? ` · 다음 포인트는 Lv. ${info.nextPoint}` : '';
        const action = `<div class="act"${at(F ? { left: SX, bottom: 98, i: 3 } : { left: 70, bottom: 206, i: 3 })}>${act}<p class="sh" id="growthStatus" role="status" tabindex="-1"><span class="pt">남은 포인트 <b class="num">${info.available}</b>${next}</span>${note}</p></div>`;
        const ask = confirming ? `<div class="ask" role="dialog" aria-label="다시 배우기 확인"><h2>쓴 ${g.nodes.length}포인트를 모두 돌려받을까요?</h2><p>배운 기술과 자동 특성이 풀려요. 레벨 · 경험치 · 장비 · 펫은 그대로예요. 마음, 공명, 쉬는 시간은 회복되지 않아요.</p><div class="row0"><button type="button" class="gold press" id="growthConfirm">포인트 돌려받기</button>${pill('id="growthCancel"', '그대로 둘게요')}</div></div>` : '';
        DW.show(api, 'growth', '기술', words + tools + away + tiles + action + ask, { focus: focus && '#' + focus, redraw: () => open(), scene: { h: s.active, b, n, play: playing, hits: hits(s, b, n) }, key(e) { if (e.code === 'Escape' && confirming) { confirming = false; open('growthReset'); return true; } } });
        const nodes = [...document.querySelectorAll('[data-growth-node]')];
        nodes.forEach((el, i) => {
            el.onclick = () => { const [k, j] = el.dataset.growthNode.split(':'); selected = { branch: k, stage: +j }; playing = true; confirming = false; DW.play(.12); open(el.id); };
            el.onkeydown = e => { const to = { ArrowLeft: i - 1, ArrowRight: i + 1 }[e.key]; if (nodes[to]) { e.preventDefault(); e.stopPropagation(); nodes[to].focus(); } };
        });
        const commit = (action, focusId) => { if (action()) { api.changed(); api.save(); api.refresh(); api.sound('note'); } open(focusId); };
        const on = (id, run) => { if ($(id)) $(id).onclick = run; };
        on('growthLearn', () => { commit(() => P.learn(s, b, n), 'growthStatus'); if (P.learned(s, b, n)) { DW.play(.35); api.learned(document.querySelector('.dw .pt b'), $('growthNode-' + b + n)); } });
        on('growthEquip', () => commit(() => P.equip(s, b, 'active', api.player), 'growthStatus'));
        on('growthPassive', () => commit(() => P.equip(s, b, 'passive', api.player), 'growthPassive'));
        on('growthBase', () => commit(() => P.equip(s, 'base', 'active', api.player), 'growthStatus'));
        on('growthReset', () => { confirming = true; open('growthConfirm'); });
        on('growthConfirm', () => { confirming = false; commit(() => P.reset(s, api.player), 'growthStatus'); });
        on('growthCancel', () => { confirming = false; open('growthReset'); });
        on('growthMotion', () => { playing = !playing; DW.play(); open('growthMotion'); });
    }
    return { open };
};
