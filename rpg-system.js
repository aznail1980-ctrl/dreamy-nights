'use strict';
window.createDreamRPG = function (api) {
    const G = window.DREAM_GEAR;
    const C = window.DREAM_CONTENT, $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const labels = { equipment: '장비', supply: '소모품', material: '재료', story: '이야기', costume: '꾸미기' }, slots = { weapon: '정화 도구', charm: '가슴 장식', keepsake: '기억 부적' };
    const extraFlags = ['cookedFirst', 'letterRead', 'readyForBoss', 'journalReturned', 'herbsDelivered', 'replyDelivered', 'beaconsRewarded', 'metBaker', 'metPost', 'bakerGift', 'bossRecovered', 'ovenInvitationRead', 'ovenParcelPacked', 'ovenRouteReady'];
    let selection = '', bagTab = 'equipment', bagNote = '', mini = null, ware = 'cookie', wares = 1, gifts = [], giftTime = 0, shone = -99, comboTime = 0, combo = 0;
    const state = () => api.state, own = id => state()?.rpg.inventory[id] || 0;
    const U=window.DREAM_BENCH,regionUI=window.createDreamRegionUI({C,api,state,own,add,take,icon});
    const equipmentUI=window.createDreamEquipmentUI({C,api,state,stats,icon});
    const gearUI=window.createDreamGearUI({C,G,api,state,icon});
    const petUI=window.createDreamPetUI({api,state,own,take});
    Object.assign(U.go,{bag:()=>bag(),up:()=>gearUI.open('','upgrade'),off:()=>gearUI.open('','dismantle'),make:()=>regionUI.workshop(),cook:()=>cook(false)});
    function initialize(s) {
        gifts = [];
        extraFlags.forEach(f => s.flags[f] = false);
        s.version = 2;
        s.rpg = { inventory: { baton: 1, rookieBadge: 1, cookie: 3 }, equipment: { weapon: 'baton', charm: 'rookieBadge', keepsake: null }, accepted: [], gathered: [], opened: [], beacons: [], resonance: 0, protection: 0, stats: { hits: 0, bestCombo: 0, perfectDodges: 0, cooked: 0 } };
        G.initialize(s.rpg);
        DREAM_PETS.initialize(s);
        return s;
    }
    function migrate(s, raw) {
        const r = s.rpg, source = raw.rpg;
        if (raw.version === 1 || !source) {
            r.inventory.cookie = Math.round(s.snacks);
            for (const e of C.maps.flatMap(m => m.enemies)) {
                if (!s.killed.includes(e.id))
                    continue;
                for (const [id, n] of drops(e.type))
                    r.inventory[id] = (r.inventory[id] || 0) + n;
            }
            s.claimed = s.claimed.map(i => [0, 1, 2, 4, 7, 9][i]).filter(Number.isInteger);
            if (s.flags.metLumen) {
                r.inventory.compass = 1;
                r.accepted.push('beacons');
            }
            if (s.flags.completed) {
                for (const f of ['cookedFirst', 'letterRead', 'readyForBoss', 'journalReturned', 'bossRecovered'])
                    s.flags[f] = true;
                Object.assign(r.inventory, { oldLetter: 1, warehouseKey: 1, oldJournal: 1, captainBadge: 1 });
            }
            else if (s.killed.includes('boss1')) {
                s.flags.bossRecovered = true;
                r.inventory.oldJournal = 1;
            }
        }
        else {
            if (source.inventory && typeof source.inventory === 'object') {
                r.inventory = {};
                for (const id of Object.keys(C.items)) {
                    const qty = source.inventory[id];
                    if (Number.isFinite(qty) && qty > 0)
                        r.inventory[id] = clamp(Math.floor(qty), 0, 999);
                }
            }
            if (!r.inventory.baton)
                r.inventory.baton = 1;
            for (const slot of Object.keys(slots)) {
                const id = source.equipment?.[slot];
                r.equipment[slot] = typeof id === 'string' && C.items[id]?.slot === slot && r.inventory[id] > 0 ? id : null;
            }
            if (!r.equipment.weapon)
                r.equipment.weapon = 'baton';
            for (const [key, valid] of [['accepted', Object.keys(C.sideQuests)], ['gathered', C.objects.filter(o => o.kind === 'herb').map(o => o.id)], ['opened', C.objects.filter(o => o.kind === 'chest').map(o => o.id)], ['beacons', C.objects.filter(o => o.kind === 'beacon').map(o => o.id)]])
                if (Array.isArray(source[key]))
                    r[key] = [...new Set(source[key].filter(id => valid.includes(id)))];
            for (const key of ['resonance', 'protection'])
                if (Number.isFinite(source[key]))
                    r[key] = clamp(source[key], 0, key === 'resonance' ? 100 : 1);
            for (const key of Object.keys(r.stats))
                if (Number.isFinite(source.stats?.[key]))
                    r.stats[key] = clamp(Math.floor(source.stats[key]), 0, 999999);
            for (const f of extraFlags)
                s.flags[f] = raw.flags?.[f] === true;
        }
        let bridgeValid=s.flags.completed;
        for(const step of C.chapterBridge?.steps||[]){s.flags[step.flag]=!!(bridgeValid&&s.flags[step.flag]);bridgeValid=s.flags[step.flag];}
        G.initialize(r,source);
        DREAM_PETS.initialize(s,raw);
        s.snacks = r.inventory.cookie || 0;
        return s;
    }
    function stats() {
        const r = state()?.rpg;
        let result = { attack: 0, skill: 0, hp: 0, speed: 0, dodge: 0, resonance: 0 };
        if (r)
            for (const id of Object.values(r.equipment)) {
                if (!id || !r.inventory[id])
                    continue;
                for (const [k, v] of Object.entries(G.stats(G.equipped(r,C.items[id].slot)||{itemId:id,level:0})))
                    result[k] += v;
            }
        const a=state()?.growth?.attributes;
        if(a){result.hp+=a.heart||0;result.attack+=(2+result.attack)*(a.power||0)*.125;result.skill+=(7+result.skill)*(a.focus||0)*.05;}
        return result;
    }
    function add(id, qty = 1, notify = true) {
        if (!C.items[id] || qty <= 0)
            return;
        const r = state().rpg;
        if(G.isGear(id))G.add(r,id,qty);
        else r.inventory[id] = clamp(own(id) + qty, 0, 999);
        if (id === 'cookie')
            state().snacks = r.inventory[id];
        if (notify)
            api.toast(C.items[id].name + ' ×' + qty + ' · 가방에 담았어요');
    }
    function take(id, qty) {
        if (G.isGear(id) || !Number.isInteger(qty) || qty <= 0 || own(id) < qty)
            return false;
        state().rpg.inventory[id] -= qty;
        if (state().rpg.inventory[id] === 0)
            delete state().rpg.inventory[id];
        if (id === 'cookie')
            state().snacks = own(id);
        return true;
    }
    function icon(kind, size = 34) {
        const chapterIcon=window.DREAM_W2_ITEMS?.icon(kind,size);
        if(chapterIcon)return chapterIcon;
        const weaponIcon=window.DREAM_EQUIPMENT.icon(kind,state()?.active||'ari',size);
        if(weaponIcon)return weaponIcon;
        const regionIndex=C.regionIcons?.[kind];
        if(regionIndex!==undefined){
            const spec=window.DREAM_REGION_ART.regionItems,b=spec.frames[regionIndex];
            return `<svg class="item-art" width="${size}" height="${size}" viewBox="${b.join(' ')}" aria-hidden="true"><image href="assets/regionItemsV415.webp" width="${spec.size[0]}" height="${spec.size[1]}"/></svg>`;
        }
        const wearable = window.DREAM_WEAR.icons[kind];
        if (wearable) {
            const asset = window.DREAM_WEAR.items[wearable].asset, spec = window.DREAM_WEAR.assets[asset], b = spec.frames[1];
            return `<svg class="item-art" width="${size}" height="${size}" viewBox="${b.join(' ')}" aria-hidden="true"><image href="${window.DREAM_ART_V49.files[asset] || `assets/${asset}.webp`}" width="${spec.size[0]}" height="${spec.size[1]}"/></svg>`;
        }
        const aliases = { star: 'dust', wing: 'cape' };
        kind = aliases[kind] || kind;
        return `<img class="item-art" src="assets/item-${kind}.webp" width="${size}" height="${size}" alt="" loading="lazy">`;
    }
    // What is carried: gear one by one, snacks, and everything gathered.
    function bag(tab = bagTab, id = selection) {
        if (api.mode === 'modal' && api.modalKind === 'bag' && tab === 'toggle') { api.closeModal(); return; }
        if (api.mode !== 'play' && !(api.mode === 'modal' && ['bag', 'characterDetail', 'regionWorkshop', 'gearWorkshop', 'cook', 'dropGuide'].includes(api.modalKind))) return;
        if (tab === 'toggle' || !['equipment', 'supply', 'material'].includes(tab)) tab = 'equipment';
        if (tab !== bagTab || api.modalKind !== 'bag') bagNote = '';
        bagTab = tab;
        const s = state(), r = s.rpg, gear = tab === 'equipment', kinds = tab === 'material' ? ['material', 'story'] : ['supply'], has = k => C.items[k]?.type === 'supply' && bagNote && k === id; // the last snack eaten stays in sight
        const list = gear ? gearUI.sorted() : Object.keys(C.items).filter(k => kinds.includes(C.items[k].type) && (own(k) > 0 || has(k)));
        const g = gear ? G.find(r, id) || list.find(x => x.itemId === id) || list[0] : null; id = gear ? g?.uid : list.includes(id) ? id : list[0]; selection = id;
        const it = C.items[gear ? g?.itemId : id], redraw = () => bag(tab, id), done = (note, sound = 'equip') => { bagNote = note; s.hp = Math.min(s.hp, api.maxHP()); api.save(); api.refresh(); api.sound(sound); redraw(); };
        const cells = gear ? list.map(x => gearUI.cell(x, { sel: x === g })) : list.map(k => ({ id: k, icon: icon(C.items[k].icon, 96), sel: k === id, tag: C.items[k].type === 'story' ? '' : U.count(own(k)), label: `${C.items[k].name} ${own(k)}개` }));
        let detail = `<h1>아직 비어 있어요</h1><p class="read sh">${tab === 'supply' ? '마들렌의 찬장에서 간식을 사거나, 함께 도시락을 구워요.' : '꿈길을 걸으며 모아 봐요.'}</p>`;
        if (gear && it) {
            const now = G.equipped(r, it.slot), on = now === g;
            detail = `${U.kind(it.grade, slots[it.slot])}${U.named(it.name, g.level ? '+' + g.level : '')}${on ? gearUI.lines(G.stats(g)) : gearUI.lines(G.stats(now), G.stats(g))}
                ${bagNote || !on ? `<p class="read sh">${bagNote || (now ? `쓰면 ‘${G.name(now)}’와 바뀌어요.` : '비어 있는 자리에 바로 쓸 수 있어요.')}</p>` : ''}${on ? U.now('쓰는 중') : U.gold('equipItem', '이 장비 쓰기')}
                <div class="row0">${U.pill('id="bagUpgrade"', '강화')}${U.pill('id="bagLock"', U.mark('lock') + (g.locked ? '잠금 풀기' : '잠그기'), { on: g.locked })}${on && it.slot !== 'weapon' ? U.pill('id="unequipItem"', '벗기') : ''}</div><p class="sm sh">${it.lore}</p>`;
        } else if (it?.type === 'supply') {
            const full = s.hp >= api.maxHP() && (!it.shield || r.protection > 0) && (!it.resonance || r.resonance >= 100), left = own(id);
            detail = `<p class="kind">간식 · ${left}개</p><h1>${it.name}</h1><p class="read sh">${it.effect}</p>${U.row('지금 마음', Number(s.hp.toFixed(1)) + ' / ' + api.maxHP())}${bagNote ? `<p class="read sh">${bagNote}</p>` : ''}
                ${U.why(!left ? '다 먹었어요.' : full ? '지금은 충분해요. 간식은 그대로 있어요.' : '')}${U.gold('useItem', /tea/i.test(id) ? '마시기' : '먹기', !left || full)}<p class="sm sh">${it.lore}</p>`;
        } else if (it) {
            const parts = C.regionRecipes.filter(x => x.cost[id]), baked = ['moonFlour', 'honey'].includes(id);
            detail = `<p class="kind">${it.type === 'story' ? '이야기 속 물건' : '재료 · ' + own(id) + '개'}</p><h1>${it.name}</h1><p class="read sh">${it.effect}</p><p class="sm sh">${it.lore}</p>${parts.length || baked ? `<div class="row0">${parts.length ? U.pill('id="materialRecipes"', '이 재료로 만들기') : ''}${baked ? U.pill('data-sub="cook"', '도시락 굽기') : ''}</div>` : ''}`;
        }
        U.show(api, 'bag', '가방', {
            sub: 'bag', hold: it ? icon(it.icon, 366) : '', detail, redraw, scene: { h: s.active, grade: gear ? it?.grade : '' },
            html: U.filters('bag-tab', [['equipment', '장비'], ['supply', '간식'], ['material', '모은 물건']], tab) + U.cells('item', '물건', cells, '', 12) + U.purse(s.light, r.fragments) + `<button type="button" class="link odds" id="dropGuide">물건이 나올 확률</button>`,
            on: { 'bag-tab': k => bag(k, ''), item: k => { bagNote = ''; bag(tab, k); } },
            click: {
                dropGuide, materialRecipes: () => regionUI.workshop(id), bagUpgrade: () => gearUI.open(g.uid, 'upgrade'), bagLock() { gearUI.lock(g); redraw(); },
                equipItem() { if (G.equip(r, g.uid)) done('이제 이 장비를 써요.'); },
                unequipItem() { G.unequip(r, it.slot); done('벗어서 가방에 넣었어요.'); },
                useItem() { if (use(id)) { bagNote = `잘 먹었어요. ${own(id)}개 남았어요.`; U.burst(); } redraw(); }
            }
        });
    }
    function dropGuide() {
        const pct = n => (n * 100).toFixed(1), chance = level => C.dropProfile({ level }).gearChance;
        U.show(api, 'dropGuide', '물건이 나올 확률', {
            scene: { h: state().active }, redraw: dropGuide, back: () => (bag(), true), detail: '',
            over: U.ask('물건이 나올 확률', `<p>어둑이가 강할수록 장비가 더 잘, 더 좋은 등급으로 나와요.</p><table class="odds"><thead><tr><th>어둑이</th><th>장비가 나올 확률</th><th>저급</th><th>일반</th><th>레어</th><th>유니크</th></tr></thead><tbody>${C.lootBands.map(b => `<tr><td>Lv. ${b.min}~${Math.min(b.max, 9)}</td><td>${pct(chance(b.min))}~${pct(chance(Math.min(b.max, 9)))}%</td>${Object.values(b.weights).map(v => `<td>${v}%</td>`).join('')}</tr>`).join('')}<tr><td>먼지대장</td><td>100%</td><td>0%</td><td>0%</td><td>70%</td><td>30%</td></tr></tbody></table><p class="sm">등급은 장비가 나왔을 때의 비율이에요. 재료는 따로 나와요. 편지 조각처럼 이야기에 꼭 필요한 것은 정해진 어둑이에게서 반드시 나와요.</p>`, U.gold('backToBag', '가방으로')),
            click: { backToBag: () => bag() }
        });
    }
    function use(id) {
        const item = C.items[id];
        if (item?.type !== 'supply' || own(id) < 1)
            return false;
        const s = state();
        if (s.hp >= api.maxHP() && (!item.shield || s.rpg.protection > 0) && (!item.resonance || s.rpg.resonance >= 100)) {
            api.toast('지금은 이 간식의 힘이 충분히 남아 있어요.');
            return false;
        }
        take(id, 1);
        s.hp = Math.min(api.maxHP(), s.hp + (item.heal || 0));
        if (item.shield)
            s.rpg.protection = 1;
        if (item.resonance)
            gainResonance(item.resonance, 1);
        api.sound('heal');
        api.toast(item.name + ' · 마음을 든든하게 채웠어요');
        api.save();
        api.refresh();
        return true;
    }
    function quickHeal() {
        const id = ['cookie','shoreBiscuit','lunch','canalCake','tea','bloomTea',...Object.keys(C.items).filter(id=>C.items[id].type==='supply')].find(id=>own(id)>0);
        if (id)
            use(id);
        else
            api.toast('간식이 없어요. 마들렌을 만나거나 수첩 보상을 받아주세요.');
    }
    function drops(type) {
        return { sand: [['dreamDust', 2], ['moonFlour', 1]], crab: [['dreamDust', 3], ['honey', 1]], box: [['dreamDust', 3], ['thread', 1], ['page', 1]], boss: [['dreamDust', 10]] }[type] || [];
    }
    function petProgress(kind,id) {
        const s=state(),wasReady=s.pets.egg?.warmth>=8,pet=DREAM_PETS.active(s),wasGrown=pet&&DREAM_PETS.grown(pet);
        const help=DREAM_PETS.progress(s,kind,id);
        if(help)api.petReaction?.();
        if(help==='tideOtter'&&s.hp<api.maxHP()){s.hp=Math.min(api.maxHP(),s.hp+1);api.floatText('작은 친구의 응원 · 마음 +1',api.player.x,api.player.y-175,'#c5f5de');}
        if(help==='leafFox'){gainResonance(6);api.floatText('새잎의 응원 · 공명 +6',api.player.x,api.player.y-175,'#d8efae');}
        if(help==='glowNewt'&&s.rpg.fragments<100000000){s.rpg.fragments++;api.floatText('반짝! 잔해물 +1',api.player.x,api.player.y-175,'#eddbff');}
        if(s.pets.egg?.warmth>=8&&!wasReady)api.toast('알이 움직여요! 캐릭터 수첩 → 작은 꿈 친구들에서 만나봐요. · P',4);
        else if(pet&&!wasGrown&&DREAM_PETS.grown(pet))api.toast(pet.name+'이 어른 모습으로 자랐어요! · P',4);
    }
    function rewardKill(enemy, revealDelay = 0) {
        revealDelay=Math.max(0,Math.min(3,Number(revealDelay)||0));
        petProgress('enemy',enemy.id);
        if (window.DREAM_W2_PATROL?.record(state(), enemy)) api.toast('선택 순찰 · ' + window.DREAM_W2_PATROL.label(state()), 4);
        // The first stamp gives the shore baton; until then it must not turn up on the sand.
        const rewards = C.rollDrops(enemy, state().map).filter(([id]) => id !== 'shoreBaton' || state().claimed.includes(0));
        for (const [id, n] of rewards) add(id, n, false);
        if (!rewards.length) return;
        const rows = rewards.map(([id, count]) => ({ id, count, rank: C.items[id].slot ? RANK[C.items[id].grade] || 1 : 0 })).sort((a, b) => b.rank - a.rank);
        gifts.push({ rows, rank: rows[0].rank, icon: C.items[rows[0].id].icon, grade: C.items[rows[0].id].grade, name: C.items[rows[0].id].name, from: (C.regionCreatures?.[enemy.variant] || C.creatures[enemy.type])?.name || '', x: enemy.x, y: enemy.floorY ?? enemy.y, map: state().map, age: -revealDelay, look: 0, fly: null });
    }
    // What a freed friend gives: it rises on a thread of dream, stays a moment and bends over to the keeper. The bag had it at the blow; only this picture waits.
    // One great thing at a time, the finest show once in 20 seconds. Play never waits for it: a blow, or a foe about to strike, sends it on its way at once; the finest is seen for .8 of a second first.
    const RANK = { rare: 2, unique: 3 }, HOLD = [.85, .85, 1.05, 1.5], FLY = .35;
    const up = l => l.age > 0 && l.fly === null;
    function hurryGifts() {
        for (const l of gifts) if (up(l)) {
            l.brief = true;
            if (l.look === 3 && l.age < .8) continue;
            if (l.look) api.quiet?.('gear', .12);
            l.fly = 0;
        }
    }
    function moveGifts(dt) {
        giftTime += dt;
        for (const l of gifts) if (l.map !== state().map) Object.assign(l, { map: state().map, age: 1, look: 0, fly: 1 }); // left behind: only the card comes along
        const born = [];
        for (const l of gifts) { const was = l.age; l.age += dt; if (was <= 0 && l.age > 0) { if (api.band) l.age = 0; else born.push(l); } } // not under a band of words
        for (const l of born.sort((a, b) => b.rank - a.rank)) {
            const great = gifts.find(o => o.look && up(o) && Math.abs(o.x - l.x) < 700);
            if (great && great.look >= l.rank) { great.rows.push(...l.rows); l.fly = 1; l.rows = null; continue; } // the rest of a crowd goes on its card
            const look = api.mode !== 'play' || l.rank < 2 ? 0 : l.rank === 3 && giftTime - shone < 20 ? 2 : l.rank, other = gifts.find(o => o.look && up(o) && o !== l);
            if (!look || other && other.look >= look) continue;
            if (other) other.fly = 0;
            l.look = look; if (look === 3) shone = giftTime;
            api.sound(look === 3 ? 'gearUnique' : 'gearRare');
        }
        if (gifts.some(up) && api.enemies.some(e => !e.dead && Math.abs(e.x - api.player.x) < 700 && (e.windup > 0 || e.action === 'strike' || e.phase === 'warn')) || gifts.some(l => l.brief && up(l) && l.age >= .8)) hurryGifts();
        let come = false;
        for (const l of gifts) {
            if (l.fly === null) { if (l.age > 0 && l.age >= HOLD[l.look]) l.fly = 0; continue; }
            if ((l.fly += dt / FLY) < 1) continue;
            if (!l.rows) continue;
            come = true;
            api.got?.(l.rows.map(({ id, count, rank }) => { const it = C.items[id]; return { id, count, rank, name: it.name, icon: icon(it.icon, 70), kind: rank ? U.kind(it.grade, slots[it.slot]) : '' }; }));
        }
        if (come) { api.fx(api.player.x, api.player.y - 65, 'pickup'); api.sound('loot'); }
        gifts = gifts.filter(l => !(l.fly >= 1));
    }
    function gainResonance(n, times = 1 + stats().resonance) {
        const r = state().rpg, before = r.resonance;
        r.resonance = clamp(before + n * times, 0, 100);
        if (before < 100 && r.resonance >= 100) api.sound('gaugeFull');
    }
    function hit(gauge) {
        comboTime = 2.5;
        combo++;
        hurryGifts();
        state().rpg.stats.hits++;
        state().rpg.stats.bestCombo = Math.max(state().rpg.stats.bestCombo, combo);
        gainResonance(gauge);
    }
    function perfectDodge() {
        state().rpg.stats.perfectDodges++;
        gainResonance(24);
        api.floatText('찰나의 회피!', api.player.x, api.player.y - 210, '#ffe6a7');
        api.sound('dodgePerfect');
    }
    function absorb() {
        if (state().rpg.protection) {
            state().rpg.protection = 0;
            api.toast('도시락의 온기가 한 번 지켜줬어요!');
            api.sound('note');
            api.save();
            return true;
        }
        return false;
    }
    function teamBurst() {
        if (state().rpg.resonance < 100) {
            api.toast('정화·찰나의 회피로 꿈빛 공명을 채워주세요.');
            return;
        }
        state().rpg.resonance = 0;
        api.player.invincible = 1.2;
        api.player.attackT = .5; api.player.attackFacing = api.player.facing;
        window.DREAM_BODY.begin(api.player, 'burst');
        state().hp = Math.min(api.maxHP(), state().hp + 1);
        const burstFeedback = window.DREAM_COMBAT.profile(state(), 'burst');
        api.fx(api.player.x, api.player.y, 'burst', { feedback: burstFeedback });
        api.slowMotion(.45, .6);
        api.cast(window.DREAM_PROGRESS.burst, burstFeedback, stats().skill);
        api.say((window.DREAM_PROGRESS?.names[state().active].burst||'공명 정화')+'—!', 3, state().active === 'ari' ? '아리' : '포포');
        api.save();
    }
    function objective() {
        const i = api.activeQuest();
        if (i < 0)
            return null;
        const q = C.quests[i];
        return { map: q.map, x: q.targetX || C.npcs[q.npc]?.x || null, npc: q.npc || null };
    }
    function accepted(id) {
        return state().rpg.accepted.includes(id);
    }
    function accept(id) {
        if (!accepted(id))
            state().rpg.accepted.push(id);
        api.save();
    }
    function npcMark(id) {
        const q = objective();
        if(C.chapterBridge?.next(state())?.npc===id)return '!';
        if (q?.npc === id)
            return '!';
        const s = state();
        if (id === 'madeleine' && accepted('herbs') && !s.flags.herbsDelivered && own('herb') >= 3)
            return '✓';
        if (id === 'post' && accepted('mail') && !s.flags.replyDelivered && own('postcard'))
            return '✓';
        if (id === 'lumen' && accepted('beacons') && !s.flags.beaconsRewarded && s.rpg.beacons.length >= 3)
            return '✓';
        return '…';
    }
    function npc(id) {
        const s = state();
        if (!C.npcs[id])
            return;
        if (id !== 'lumen' && !s.flags.metLumen) {
            C.dialogue.beforeBriefing = [[id, '새로 온 꿈 지킴이들이구나! 먼저 루멘 반장님을 만나보렴.\n등대 불빛이 약해져서 너희를 기다리고 계셔.']];
            api.dialogue('beforeBriefing');
            return;
        }
        if (id === 'lumen' && !s.flags.metLumen) {
            api.dialogue('town', () => {
                s.flags.metLumen = true;
                add('compass', 1, false);
                api.memory('pomi');
                accept('beacons');
                api.save();
                // The recorded world primer (three lines) follows the first meeting.
                api.dialogue('worldPrimer', () => {
                    api.guide('먼저 마들렌 아주머니께 도시락을 부탁하러 가자!');
                    api.toast(window.matchMedia?.('(pointer:coarse)').matches ? '새 기술을 배울 수 있어요 · 왼쪽 위 얼굴 → 기술' : '새 기술을 배울 수 있어요 · U', 4);
                });
            });
            return;
        }
        if (id === 'madeleine' && !s.flags.metBaker) {
            s.flags.metBaker = true;
            if (!s.flags.cookedFirst && !s.flags.bakerGift) {
                s.flags.bakerGift = true;
                add('moonFlour', Math.max(0, 2 - own('moonFlour')), false);
                add('honey', Math.max(0, 1 - own('honey')), false);
            }
            accept('herbs');
            api.dialogue('bakerFirst', () => npcMenu(id));
            api.save();
            return;
        }
        if (id === 'post' && !s.flags.metPost) {
            s.flags.metPost = true;
            accept('mail');
            api.dialogue('postFirst', () => npcMenu(id));
            api.save();
            return;
        }
        npcMenu(id);
    }
    function choice(id, title, subtitle, enabled = true) {
        return `<button type="button" class="opt press" data-npc-action="${id}"${enabled ? '' : ' disabled'}><span><b>${title}</b><small>${subtitle}</small></span></button>`;
    }
    function npcMenu(id) {
        const s = state(), n = C.npcs[id];
        let choices = choice('petNursery','작은 꿈 친구들을 만나고 싶어요.','꿈의 알 선택 · 부화 · 펫 성장') + choice('gearWorkshop','기억 수선대를 이용할게요.','남는 장비 분해 · 꿈빛 잔해물로 장비 강화') + choice('regionWorkshop','지역 재료로 만들고 싶어요.','순찰 간식 3종 · 항구 기념 장비 3종'), message = n.greeting;
        const bridge=C.chapterBridge?.next(s);
        if(bridge?.npc===id)choices=choice('ovenContinue',bridge.label,'첫 밤의 후일담 · 몽글 오븐 마을 출항 준비')+choices;
        if(s.flags.ovenRouteReady)message='“몽글 오븐 마을로 출항할 준비가 끝났어요. 루멘의 출항 메뉴 또는 항구 맨 아래층 왼쪽 몽글 항로 포털에서 떠날 수 있어요.”';
        if (id === 'lumen') {
            if(s.flags.ovenRouteReady && C.exits[2].some(e=>e.to===10))choices=choice('mongleDepart','몽글 오븐 마을로 출항하기','준비 완료 · 몽글 선착장으로 이동')+choices;
            if (s.flags.letterRead && !s.flags.readyForBoss)
                choices += choice('truth', '반장님, 이 편지를 봐주세요.', '뒤뚱이 이어 붙인 편지의 주인을 만나요.');
            if (own('oldJournal') && !s.flags.journalReturned)
                choices += choice('returnJournal', '다녀왔어요. 일지를 찾았어요.', '먼지대장에게서 찾은 반장의 첫 마음.');
            choices += choice('repair', '꿈배턴을 고쳐주세요.', own('stellarBaton') ? '이미 수선한 꿈배턴이 가방에 있어요.' : `꿈가루 ${own('dreamDust')}/8 · 꿈실 ${own('thread')}/2`, !own('stellarBaton') && own('dreamDust') >= 8 && own('thread') >= 2);
            if (!s.flags.beaconsRewarded)
                choices += choice('lamps', '길등을 모두 밝혔어요.', `밝힌 길등 ${s.rpg.beacons.length}/3 · 작은 등불 부적`, s.rpg.beacons.length >= 3);
            choices += choice('rest', '잠시 쉬어도 될까요?', '마음 전체 회복 · 무료');
            if (s.flags.completed)
                choices += choice('after', '그날 밤 이야기를 더 듣고 싶어요.', '다음 꿈길에 대해 이야기해요.');
        }
        else if (id === 'madeleine') {
            choices += choice('cook', '도시락을 같이 만들어요.', `달빛 밀가루 ${own('moonFlour')}/2 · 바람꽃 꿀 ${own('honey')}/1`, own('moonFlour') >= 2 && own('honey') >= 1);
            choices += choice('tea', '따뜻한 차 한 잔 부탁해요.', `반짝 별잎 ${own('herb')}/1 · 꿈빛 5`, own('herb') >= 1 && s.light >= 5);
            if (!s.flags.herbsDelivered)
                choices += choice('herbs', '별잎을 모아왔어요.', `별잎 ${own('herb')}/3 · 응원 리본과 차 2잔`, own('herb') >= 3);
            choices += choice('wardrobe', '새 순찰 옷을 만들고 싶어요.', '탐험 재료로 옷 만들기 · 꾸미기 C');
            choices += choice('shop', '간식을 챙겨갈게요.', '모은 꿈빛으로 쿠키와 요리 재료를 준비해요.');
        }
        else {
            if (!s.flags.letterRead)
                choices += choice('letter', '이 편지를 이어주실래요?', `편지 조각 ${own('page')}/3 · ${s.flags.archiveRead?'골목 2조각 + 기록실 1조각':'기록실의 마지막 기록을 먼저 읽어요'}`, own('page') >= 3 && s.flags.archiveRead);
            if (!s.flags.replyDelivered)
                choices += choice('mail', '전하지 못한 답장을 찾았어요.', own('postcard') ? '해변에서 찾아낸 답장이 가방에 있어요.' : '첫잠 해변 오른쪽 끝, 오래된 상자를 찾아요.', own('postcard') > 0);
            if (s.flags.letterRead)
                message = '“마음은 늦게라도 전할 수 있어요. 반장님에게도 꼭 보여주세요.”';
        }
        window.DREAM_WINDOWS.size();
        window.DREAM_WINDOWS.show(api, 'npc', n.name, `<div class="talker l"><p class="kind">${n.role}</p><h1>${n.name}</h1><p class="jua say">${message}</p></div><div class="opts r" role="group" aria-label="${n.name}에게 부탁하기">${choices}</div>`, { scene: { h: s.active, who: id, bg: 'town' }, redraw: () => npcMenu(id) });
        document.querySelectorAll('[data-npc-action]').forEach(b => b.onclick = () => npcAction(id, b.dataset.npcAction));
    }
    function npcAction(id, action) {
        const s = state();
        if(action==='mongleDepart'){if(id==='lumen'&&s.flags.ovenRouteReady)api.departToMongle?.();return;}
        if(action==='petNursery')return petUI.open();
        if(action==='gearWorkshop')return gearUI.open();
        if(action==='regionWorkshop')return regionUI.workshop();
        if(action==='ovenContinue'){
            const step=C.chapterBridge?.next(s);
            if(!step||step.npc!==id)return;
            api.closeModal();
            api.dialogue(step.scene,()=>{
                if(s.flags[step.flag])return;
                s.flags[step.flag]=true;
                if(!own(step.item))add(step.item,1,false);
                api.save();api.refresh();
                api.say(C.chapterBridge.next(s)?.label||'출항 준비 완료! 잠의 항구 왼쪽 몽글 항로 포털에서 출발하자.');
            });
            return;
        }
        if (action === 'truth' && !s.flags.readyForBoss && own('oldLetter')) {
            api.closeModal();
            api.dialogue('captainTruth', () => {
                s.flags.readyForBoss = true;
                add('warehouseKey');
                add('captainBadge');
                api.save();
                api.refresh();
            });
        }
        else if (action === 'returnJournal' && !s.flags.journalReturned && own('oldJournal')) {
            api.closeModal();
            api.dialogue('journalHome', () => {
                s.flags.journalReturned = true;
                api.save();
                api.say('항구 오른쪽 끝 꿈종으로 가자. 이제 우리가 불을 켤 차례야.');
            });
        }
        else if (action === 'repair' && !own('stellarBaton') && own('dreamDust') >= 8 && own('thread') >= 2) {
            take('dreamDust', 8);
            take('thread', 2);
            add('stellarBaton');
            api.sound('equip');
            api.save();
            npcMenu(id);
        }
        else if (action === 'rest') {
            s.hp = api.maxHP();
            api.save();
            api.toast('항구에서 마음을 든든하게 채웠어요.');
            npcMenu(id);
        }
        else if (action === 'letter' && !s.flags.letterRead && s.flags.archiveRead && own('page') >= 3) {
            take('page', 3);
            add('oldLetter', 1, false);
            s.flags.letterRead = true;
            api.closeModal();
            api.dialogue('restoredLetter');
            api.save();
        }
        else if (action === 'herbs' && !s.flags.herbsDelivered && own('herb') >= 3) {
            take('herb', 3);
            s.flags.herbsDelivered = true;
            add('herbRibbon', 1, false);
            add('tea', 2, false);
            api.closeModal();
            api.dialogue('herbsDone');
            api.save();
        }
        else if (action === 'mail' && !s.flags.replyDelivered && own('postcard')) {
            take('postcard', 1);
            s.flags.replyDelivered = true;
            add('windShoes', 1, false);
            s.light += 30;
            api.closeModal();
            api.dialogue('mailDone');
            api.save();
        }
        else if (action === 'lamps' && !s.flags.beaconsRewarded && s.rpg.beacons.length >= 3) {
            s.flags.beaconsRewarded = true;
            add('lanternCharm', 1, false);
            s.light += 40;
            api.closeModal();
            api.dialogue('lampsDone');
            api.save();
        }
        else if (action === 'tea' && own('herb') >= 1 && s.light >= 5) {
            take('herb', 1);
            s.light -= 5;
            add('tea', 1);
            api.save();
            npcMenu(id);
        }
        else if (action === 'wardrobe')
            api.wardrobe();
        else if (action === 'shop')
            shop();
        else if (action === 'cook')
            cook();
        else if (action === 'after') {
            api.closeModal();
            api.dialogue('after');
        }
        api.refresh();
    }
    function shop() {
        const s = state(), prices = { cookie: 10, moonFlour: 5, honey: 8, fragment: 10 }, dust = ware === 'fragment', price = prices[ware], have = id => id === 'fragment' ? s.rpg.fragments : own(id);
        const thing = id => id === 'fragment' ? { name: '꿈빛 잔해물', icon: 'dust', effect: '장비를 한 단계 더 다듬을 때 써요.' } : C.items[id], it = thing(ware), most = Math.max(1, Math.min(99, Math.floor(s.light / price), dust ? 99 : 999 - own(ware)));
        wares = clamp(wares, 1, most);
        const no = s.light < price ? `꿈빛이 ${price - s.light} 모자라요.` : !dust && own(ware) >= 999 ? '더 담을 자리가 없어요.' : '';
        U.show(api, 'shop', '마들렌의 찬장', {
            hold: icon(it.icon, 366), scene: { h: s.active, bg: 'town', who: 'madeleine', up: .06 }, redraw: shop, focus: undefined,
            html: `<div class="ptitle l"><h1>마들렌의 찬장</h1></div>${U.purse(s.light, s.rpg.fragments)}<div class="tiles wares"${window.DREAM_WINDOW_UI.at({ i: 3 })}>${Object.entries(prices).map(([id, n]) => `<button type="button" class="tile press${id === ware ? ' sel' : ''}" data-ware="${id}" aria-pressed="${id === ware}"><i>${icon(thing(id).icon, 84)}</i><span class="t"><span>${thing(id).name}</span><small class="num">꿈빛 ${n}</small></span></button>`).join('')}</div>`,
            detail: `<p class="kind">지금 ${have(ware)}개</p><h1>${it.name}</h1><p class="read sh">${it.effect}</p><div class="qty">${U.pill('data-qty="-1"', '−', { off: wares <= 1, label: '하나 빼기' })}<b class="num">${wares}개</b>${U.pill('data-qty="1"', '+', { off: wares >= most, label: '하나 더' })}</div>${U.why(no)}${U.gold('buyWare', `꿈빛 ${price * wares} · 사기`, !!no)}`,
            on: { ware: id => { ware = id; wares = 1; shop(); }, qty: d => { wares += +d; shop(); } },
            click: { buyWare() {
                const n = wares, name = it.name;
                if (U.busy() || s.light < price * n || (dust ? s.rpg.fragments + n > 100000000 : own(ware) + n > 999)) return;
                s.light -= price * n;
                if (dust) s.rpg.fragments += n; else add(ware, n, false);
                wares = 1; api.save(); api.refresh(); api.sound('loot'); U.burst(); shop();
            } }
        });
    }
    // now = false: opened from the bag, so nothing starts by itself.
    function cook(now = true) {
        const s = state(), flour = own('moonFlour'), honey = own('honey'), here = s.map === 2 && s.flags.metBaker;
        const no = !s.flags.metBaker ? '항구에서 마들렌을 만나면 함께 구울 수 있어요.' : !here ? '잠의 항구에서 마들렌과 구워요.' : flour < 2 ? `달빛 밀가루가 ${2 - flour}개 모자라요.` : honey < 1 ? '바람꽃 꿀이 1개 모자라요.' : '';
        if (now === true && !no) mini = { kind: 'cook', time: 0, round: 0, results: [], done: false };
        else if (api.modalKind !== 'cook' || now === false) mini = null;
        const m = mini?.kind === 'cook' ? mini : null, hits = m ? m.results.filter(Boolean).length : 0, redraw = () => cook(null);
        const step = !m ? ['함께 구워요', '바늘이 밝은 칸에 왔을 때 눌러요. 조금 서툴러도 도시락은 완성돼요.', '굽기 시작'] : m.done ? [hits === 3 ? '반짝반짝, 완벽한 도시락!' : '따뜻한 도시락 완성!', hits === 3 ? '정성이 통해서 두 개나 구웠어요!' : '한 개를 구웠어요.', '가방에 담기'] : [['반죽을 살살 섞어요', '별 모양을 꾹 찍어요', '노릇하게 구워요'][m.round], '별이 밝은 칸에 왔을 때 눌러요.', ['살살 섞기', '별 모양 찍기', '오븐에서 꺼내기'][m.round]];
        U.show(api, 'cook', '별빛 순찰 도시락', {
            sub: 'cook', hold: icon('lunch', 366), redraw, focus: '#cookPress', scene: { h: s.active, who: s.flags.metBaker ? 'madeleine' : '', n: 3, lit: m ? m.results : 0, needle: m && !m.done ? () => .5 + Math.sin(m.time * 2.4) * .45 : null },
            detail: `<p class="kind">${m && !m.done ? `${m.round + 1} / 3` : '별빛 순찰 도시락'}</p><h1 id="cookStep">${step[0]}</h1><p class="read sh">${step[1]}</p>${m?.done ? '' : U.cost(icon('flour', 46), '달빛 밀가루', flour, 2) + U.cost(icon('honey', 46), '바람꽃 꿀', honey, 1)}${m ? '' : U.why(no)}${U.gold('cookPress', step[2], !m && !!no)}${m?.done ? '' : '<p class="sm sh">재료는 완성할 때 써요. 그만두면 그대로 남아요.</p>'}`,
            click: { cookPress: () => m ? pressCook() : cook() }
        });
    }
    function pressCook() {
        if (api.modalKind !== 'cook' || mini?.kind !== 'cook') return;
        if (mini.done) {
            const first = mini.first, two = mini.results.every(Boolean);
            mini = null; api.closeModal();
            if (!first) api.toast(two ? '정성 보너스 · 도시락 2개를 담았어요!' : '도시락을 가방에 담았어요.');
            return;
        }
        const good = Math.abs(Math.sin(mini.time * 2.4) * .45) < .19;
        mini.results.push(good); mini.round++; mini.time = 0;
        api.sound(good ? 'note' : 'tap');
        if (mini.round >= 3) {
            if (!take('moonFlour', 2) || !take('honey', 1)) { api.toast('재료가 부족해요.'); mini = null; return cook(null); }
            mini.done = true; mini.first = !state().flags.cookedFirst;
            state().rpg.stats.cooked++; state().flags.cookedFirst = true;
            add('lunch', mini.results.every(Boolean) ? 2 : 1, false);
            if (mini.first) api.owe('cooked'); // however the window is closed
            api.save(); api.refresh(); api.sound('clear');
        }
        if (good) U.burst();
        cook(null);
    }
    function ritual() {
        if (!state().flags.journalReturned) {
            api.toast('반장의 일지를 돌려드리면 꿈종이 깨어나요.');
            return;
        }
        if (state().flags.completed) {
            api.ending();
            return;
        }
        const next=api.activeQuest();
        if(next>=0&&C.quests[next].flag!=='completed'){api.toast('아직 남은 첫 순찰 의뢰: '+C.quests[next].name+' · 수첩에서 확인해요.',4);return;}
        window.DREAM_SMALL.stars(api, '함께 켜는 등대', ['', '첫인사', ' → ', '함께 나눈 한 끼', ' → ', '돌아오는 집', ''], [['moon', '처음의 달'], ['star', '온기의 별'], ['home', '등대의 집']], () => {
            state().flags.completed = true;
            state().rpg.resonance = 100;
            api.owe('relight');
            api.save();
        }, { kind: 'ritual', say: ['첫 기억, 처음 건넸던 인사를 떠올려요.', '두 번째 기억, 함께 나눈 한 끼를 떠올려요.', '마지막 기억, 모두 함께 돌아갈 집을 떠올려요.', '세 기억이 하나로 이어졌어요!', '서두르지 않아도 괜찮아요. 반짝이는 기억부터 울려주세요.'] });
    }
    function interactObject(obj) {
        const r = state().rpg;
        if (api.isWorldObject(obj)) {
            api.worldInteract(obj);
            return;
        }
        if (obj.kind === 'herb') {
            if (r.gathered.includes(obj.id))
                return;
            r.gathered.push(obj.id);
            add('herb', 1);
            api.fx(obj.x, obj.y - 22, 'pickup');
            api.sound('loot');
        }
        if (obj.kind === 'chest') {
            if (r.opened.includes(obj.id))
                return;
            r.opened.push(obj.id);
            if (obj.id === 'chestBeach') {
                add('postcard', 1);
                add('dreamDust', 4, false);
            }
            else {
                add('cookie', 2);
                add('dreamDust', 4, false);
            }
            api.sound('chest');
            api.spark(obj.x, obj.y - 28, 30, '#ffe4a0', 180);
        }
        if (obj.kind === 'beacon') {
            if (r.beacons.includes(obj.id))
                return;
            r.beacons.push(obj.id);
            state().light += 10;
            api.toast('길등 ' + r.beacons.length + '/3 · 돌아오는 길이 밝아졌어요');
            api.sound('note');
            api.ring(obj.x, obj.y - 100, 140, '#ffe2ab');
        }
        if (obj.kind === 'altar') {
            ritual();
            return;
        }
        api.save();
        api.refresh();
    }
    function nearest() {
        const p = api.player, map = state().map, possible = [];
        if (true)
            for (const [id, n] of Object.entries(C.npcs))
                if (n.map === map && Math.abs(n.x - p.x) < 115 && Math.abs(n.y - p.y) < 70)
                    possible.push({ type: 'npc', id, x: n.x, y: n.y, label: n.name + '과 이야기하기' });
        for (const obj of C.objects) {
            if (obj.map !== map || Math.abs(obj.x - p.x) > 90 || Math.abs(obj.y - p.y) > 55)
                continue;
            // The night can be lived again only right at the bell; the lift stands beside it.
            if (obj.kind === 'altar' && state().flags.completed && Math.abs(obj.x - p.x) > 50) continue;
            const r = state().rpg;
            if (obj.kind === 'herb' && r.gathered.includes(obj.id) || obj.kind === 'chest' && r.opened.includes(obj.id) || obj.kind === 'beacon' && r.beacons.includes(obj.id))
                continue;
            possible.push({ type: 'object', obj, x: obj.x, y: obj.y, label: { herb: '별잎 채집하기', chest: '오래된 상자 열기', beacon: '돌아오는 길 밝히기', altar: state().flags.completed ? '그날 밤 다시 떠올리기' : '꿈종에 기억 모으기' }[obj.kind] || api.worldLabel(obj) });
        }
        return possible.sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0] || null;
    }
    function handleInteraction(interaction) {
        if (interaction.type === 'npc') {
            npc(interaction.id);
            return true;
        }
        if (interaction.type === 'object') {
            interactObject(interaction.obj);
            return true;
        }
        return false;
    }
    function recoverJournal(wait = 0) {
        state().flags.bossRecovered = true;
        add('oldJournal', 1, false);
        api.memory('journal', true);
        api.owe('bossRecovered', wait);
        api.save();
    }
    // The three favours, for the notebook.
    function sides() {
        const s = state();
        return Object.entries(C.sideQuests).map(([id, q]) => ({ id, ...q, done: !!s.flags[q.flag], known: accepted(id), ...{ herbs: { n: Math.min(own('herb'), 3), all: 3, count: '모은 별잎' }, mail: { n: own('postcard') ? 1 : 0, all: 1, count: '찾은 답장' }, beacons: { n: s.rpg.beacons.length, all: 3, count: '밝힌 길등' } }[id] }));
    }
    function update(dt) {
        if (mini?.kind === 'cook' && !mini.done && api.modalKind === 'cook' && api.mode === 'modal') {
            mini.time += dt; window.DREAM_WINDOWS.play(); // the needle moves even with 'less motion': it is the game itself
        }
        if (api.mode === 'play') {
            comboTime -= dt;
            if (comboTime <= 0)
                combo = 0;
        }
        // Inventory was granted at impact. Only this disposable presentation waits for purification.
        if (api.mode === 'play' || api.mode === 'dialogue') moveGifts(dt);
        const s = state();
        if (!s?.rpg)
            return;
        $('guardBadge').classList.toggle('hidden', !s.rpg.protection);
    }
    function key(e) {
        if (api.modalKind === 'cook' && e.code === 'Space' && !e.repeat) {
            e.preventDefault();
            $('cookPress').click();
            return true;
        }
        return false;
    }
    function view() {
        return { loot: gifts.filter(l => l.age > 0 && l.map === state().map), npcMarks: Object.fromEntries(Object.keys(C.npcs).map(id => [id, npcMark(id)])) };
    }
    return { get shining() { return gifts.some(l => l.look && up(l)); }, combo: () => comboTime > 0 ? combo : 0, breakCombo() { combo = comboTime = 0; hurryGifts(); }, pets:petUI.open, petProgress, gearWorkshop: gearUI.open, details: equipmentUI.details, initialize, migrate, stats, add, take, own, bag, use, quickHeal, icon, rewardKill, gainResonance, hit, perfectDodge, absorb, teamBurst, nearest, handleInteraction, recoverJournal, sides, update, key, view, npc, ritual };
};
