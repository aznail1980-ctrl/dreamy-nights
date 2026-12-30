/*! © 2026 Aznail (김광석). Protected first-party material; see LICENSE.txt. */
'use strict';
(() => {
    const C = window.DREAM_CONTENT, AIR = window.DREAM_AIR, GROUND = 651, SAVE_KEY = window.DREAM_W2_PREVIEW ? (window.DREAM_W2_PREVIEW.saveKey || 'dreamy-nights-w2-preview-'+window.DREAM_W2_PREVIEW.map) : 'dreamy-nights-chapter-one-v1', SETTINGS_KEY = 'dreamy-nights-settings-v1';
    const $ = id => document.getElementById(id), clamp = (n, a, b) => Math.max(a, Math.min(b, n));
    const imageKeys = [...new Set([...Object.keys(window.DREAM_ART_V49.files), ...(window.DREAM_ART_V44?.imageKeys || []), 'wearBeretV42', 'wearCrownV42', 'wearSatchelV42', 'wearBowV42', 'wearCreamScarfV42', 'wearTideScarfV42', 'wearCapeV42', 'ariWalkV41', 'popoWalkV41', 'ariClimbV41', 'popoClimbV41', 'popoFrontV41', 'chestClosedV41', 'chestOpenV41', 'crateV41', 'parcelV41', 'heroAriSprite', 'heroPopoSprite', ...C.remaster.icons.map(k => 'item-' + k), 'ari', 'ariSide', 'ariBody', 'ariLegBack', 'ariLegFront', 'ariAttack', 'popo', 'popoSide', 'popoAttack', 'sand', 'crab', 'box', 'boss', 'sky', 'sea', 'harbor', 'grass', 'platform', 'npcLumen', 'npcBaker', 'npcPost'])];
    let orientationBlocked = false, orientationGate, artWaiting = false;
    let sessionStarted = false, moments, titleScene, rpg, world, remaster, controls, journey, opening, growthUI, world2, panel;
    // W x H = the stage. wide: the new picture (fills the window, closer camera). A phone keeps the old one until DREAM_SCENE_PHONE.
    let W = 1440, H = 810, wide = false, footY = GROUND, slowFrames = 0, autoLite = false, pace = 16, paceBefore = 0;
    let cameraY = 0, zoom = 1, push = null, dialogueKey = '', autoClimb = 0;
    let hud = { u: 1, F: false, top: 0, rise: 0 }, images = {}, renderer, mode = 'loading', modalKind = '', beforeModal = 'play', state, player, enemies = [], particles = [], texts = [], waves = [], rings = [], camera = 0, clock = 0, lastTime = 0, uiTime = 0, saveTime = 0, hitstop = 0, transition = 0, autoWalk = false, interaction = null, dialogue = null, dialogueIndex = 0, dialogueDone = null, lastQuest = -1, dialogueBefore = 'play';
    const art = window.createDreamArt(C, imageKeys, images);
    let impacts = [];
    let toastTimer = 0, toastNow = null, storyT = 0, countHold = 0, xpFill = 0, saveUnavailable = false, replaying = false, lastFocus = null, companion = { x: 100, y: GROUND }, pet = { x: 40, y: GROUND - 60 };
    const keys = new Set(), cooldowns = { attack: 0, skill: 0, tag: 0, dodge: 0 };
    const DASH_COOLDOWN = 1.05;
    let casts = [], slowT = 0, slowRate = 1, skillSeen = null, skillState = null;
    let dodgeCooldownDuration = DASH_COOLDOWN, menuBackdropDirty = true, lastDrawMode = null;
    const settings = { voice: true, sound: true, volume: .24, musicVolume:.55, effectsVolume:.85, voiceVolume:1, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, largeText: false, quality: 'auto' };
    try {
        const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
        if (raw && typeof raw === 'object') {
            for (const k of ['sound', 'soundChosen', 'voice', 'reducedMotion', 'largeText', 'compassTold'])
                if (typeof raw[k] === 'boolean')
                    settings[k] = raw[k];
            for(const k of ['musicVolume','effectsVolume','voiceVolume'])if(Number.isFinite(raw[k]))settings[k]=clamp(raw[k],0,1);
            if (['auto', 'high', 'lite'].includes(raw.quality)) settings.quality = raw.quality;
            if (Number.isFinite(raw.volume))
                settings.volume = clamp(raw.volume, 0, 1);
        }
    }
    catch {
    }
    window.DREAM_SOUND_POLICY.initialize(settings);
    const audio = new window.DreamAudioEngine({settings,getScene:()=>({mode,theme:C.maps[state?.map||0].theme,musicTheme:C.maps[state?.map||0].musicTheme,hero:state?.active||'ari',clock,playerX:player?.x||0,...soundScene()})});
    // What the music and the sea should know about the moment.
    function soundScene() {
        const talk = mode === 'dialogue', W = window.DREAM_SOUNDS.waves, map = C.maps[state?.map || 0];
        return { night2: state?.map >= 10, hush: talk ? conversation.hush() : 1, score: talk && conversation.score() || bossScore(map), waves: talk && conversation.waves() || (['play', 'dialogue', 'scene'].includes(mode) && map.theme === 'beach' && state.map < 10 ? W.beach : 0) };
    }
    function bossScore(map) {
        if (mode === 'title' || !map.enemies.some(isBossFoe)) return '';
        const boss = enemies.find(isBossFoe);
        if (!boss || boss.dead) return boss?.purification ? 'clean' : 'after';
        if (mode === 'scene') return 'rise';
        if (!state.flags[boss.type === 'boss' ? 'bossIntroduced' : 'bossTwoMet']) return 'before';
        return clock - (boss.staggeredAt ?? -9) < 2.3 ? 'open' : boss.phase === 'warn' ? 'warn' : 'fight';
    }
    function defaultState() {
        const s = remaster.initialize(world.initialize(rpg.initialize({ version: 3, map: 0, x: 185, hp: 6, active: 'ari', xp: 0, light: 0, snacks: 3, killed: [], memories: [], claimed: [], visited: [0], flags: { introSeen: false, firstMemory: false, metLumen: false, bossIntroduced: false, completed: false, walkHint: false, chargeHint: false, skillHint: false, jumped: false, pomiRescue: false, bossTwoMet: false, shortStart: false, lightAsked: false, attackHint: false, plungeHint: false, skillUsed: false, burstUsed: false }, story: '', time: 0 })));
        window.DREAM_WORLD2?.initialize(s);
        window.DREAM_W2_PREVIEW?.initialize(s);
        return window.DREAM_PROGRESS.initialize(s);
    }
    // A talk that is promised but not heard yet. Its name stays in the save until the last line, so a reload brings it back.
    const OWED = {
        firstMemory: () => {},
        askLight: () => { state.flags.lightAsked = true; },
        bossIntro: () => {},
        bossRecovered: () => { found('journal'); say('멈춤 창에서 항구로 돌아가자. 일지를 루멘에게 직접 전해주자!'); },
        relight: () => showEnding(),
        cooked: () => {}
    };
    function owe(key, wait = 0) {
        state.story = key;
        storyT = wait;
    }
    const unasked = () => state.flags.shortStart && state.flags.introSeen && !state.flags.lightAsked && !state.flags.metLumen;
    // One thing at a time, right before it is needed or where nothing can interrupt it. What was missed never holds back the next.
    let burstTold = null;
    function teach() {
        const F = state.flags, touch = !!controls?.touch, reading = panel.reading || moments.showing; // a hint never covers the line before it
        if (F.metLumen || state.map > 1 || state.story || moments.showing) return;
        const nearest = () => Math.min(9999, ...enemies.filter(e => !e.dead && Math.abs(e.y - player.y) < 150).map(e => Math.abs(e.x - player.x)));
        const near = nearest(), alone = () => nearest() > 450, calm = !reading && near > 450, inCalm = (flag, text) => { F[flag] = true; guide(text, 5, undefined, () => alone() || (F[flag] = false)); }; // let go: said at the next calm
        if (state.map === 0) {
            if (!F.attackHint && !F.firstMemory) {
                if (near < 520) { F.attackHint = true; guide(touch ? '정화 버튼으로 걱정을 털어 줘!' : 'A로 걱정을 털어 줘!'); }
            } else if (player.x > 3300 && player.y > 600 && burstTold !== state) { // the four on the sand below
                if (!panel.speaking && player.grounded && near < 430 && // a found thing may wait, this may not
                     (!F.burstUsed || state.rpg.resonance >= 100)) {
                    burstTold = state;
                    rpg.gainResonance(100, 1);
                    guide(touch ? '공명 버튼! 모은 빛을 한꺼번에!' : 'F! 모은 빛을 한꺼번에!');
                }
            } else if (F.firstMemory && !F.skillHint && !F.skillUsed && !panel.speaking && player.grounded && near > 300 && near < 430) { // from farther away the first one falls short
                F.skillHint = true;
                state.growth.skillCD = 0;
                guide(touch ? '스킬 버튼! 둘을 한 번에 정화해 봐!' : 'S! 둘을 한 번에 정화해 봐!');
            } else if ((F.skillHint || F.skillUsed || player.x > 2700) && !F.walkHint && calm && player.grounded) {
                inCalm('walkHint', touch ? '점프는 두 번! 공중에서 한 번 더 눌러 봐.' : 'Space로 점프! 공중에서 한 번 더 눌러 봐.');
            }
        } else if (F.firstMemory && !F.chargeHint && calm) {
            inCalm('chargeHint', touch ? '정화 버튼을 길게 눌렀다 놓아 봐. 모은 정화가 크게 퍼져!' : 'A를 길게 눌렀다 놓아 봐. 모은 정화가 크게 퍼져!');
        } else if (player.x > 460 && !F.plungeHint && calm) {
            inCalm('plungeHint', touch ? '뛰어올라 정화 버튼! 아래 어둑이를 내려찍어.' : '뛰어올라 A! 아래 어둑이를 내려찍어.');
        }
        // After the four are free it is quiet, and the small light can be asked. Who ran past them asks in the next place.
        if (unasked() && player.grounded && (state.map === 1 || F.firstMemory && enemies.filter(e => C.firstCrowd.includes(e.id)).every(e => e.dead))) owe('askLight', state.map ? .6 : 3.55);
    }
    function validateSave(raw) {
        if (!raw || ![1, 2, 3, 4].includes(raw.version) || !Number.isInteger(raw.map) || raw.map < 0 || raw.map >= C.maps.length)
            return null;
        const s = defaultState(), ids = C.maps.flatMap(m => m.enemies.map(e => e.id));
        for (const k of ['xp', 'light', 'snacks', 'time'])
            if (Number.isFinite(raw[k]))
                s[k] = clamp(raw[k], 0, k === 'snacks' ? 9 : 1e7);
        s.map = raw.map;
        s.x = clamp((Number(raw.x) || 185) * (raw.version < 4 ? C.remaster.scale : 1), 90, C.maps[s.map].width - 90);
        s.hp = clamp(Number(raw.hp) || 6, .5, 12);
        s.active = raw.active === 'popo' ? 'popo' : 'ari';
        for (const [k, valid] of [['killed', ids], ['memories', C.memories.map(m => m.id)], ['claimed', C.quests.map((_, i) => i)], ['visited', C.maps.map((_, i) => i)]]) {
            if (Array.isArray(raw[k]))
                s[k] = [...new Set(raw[k].filter(x => valid.includes(x)))];
        }
        if (raw.flags && typeof raw.flags === 'object')
            for (const k of Object.keys(s.flags))
                s.flags[k] = raw.flags[k] === true;
        if (Object.hasOwn(OWED, raw.story))
            s.story = raw.story;
        if (!s.visited.includes(s.map))
            s.visited.push(s.map);
        s.y = raw.version === 4 && Number.isFinite(raw.y) ? clamp(raw.y, Math.min(31,...C.maps[s.map].platforms.map(p=>p.y)), GROUND) : GROUND;
        const migrated=remaster.initialize(world.migrate(rpg.migrate(s, raw), raw), raw);
        const gearHP=['weapon','charm','keepsake'].reduce((n,slot)=>n+(DREAM_GEAR.stats(DREAM_GEAR.equipped(s.rpg,slot)).hp||0),0);
        window.DREAM_PROGRESS.initialize(s, raw);
        const limit=Math.min(8,6+Math.floor((window.DREAM_PROGRESS.level(s)-1)/3))+gearHP+(s.growth.attributes.heart||0);
        s.hp=clamp(Number(raw.hp)||6,.5,limit);
        window.DREAM_WORLD2?.initialize(s, raw);
        return migrated;
    }
    function loadSave() {
        let raw = null, s = null;
        try {
            raw = localStorage.getItem(SAVE_KEY);
            s = validateSave(JSON.parse(raw || 'null'));
        }
        catch {
        }
        // A save this version cannot read is kept once under its own name before a new one takes its place.
        if (raw && !s)
            try {
                if (!localStorage.getItem(SAVE_KEY + '-broken')) localStorage.setItem(SAVE_KEY + '-broken', raw);
            }
            catch {
            }
        return s;
    }
    function save() {
        if (!sessionStarted || !state || state.hp <= 0)
            return;
        const previousLevel = level();
        window.DREAM_PROGRESS.sync(state);
        growthNotice(previousLevel);
        state.x = clamp(player?.x || state.x, 90, C.maps[state.map].width - 90);
        state.y = player?.grounded ? player.y : (player?.groundY ?? GROUND);
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify(state));
        }
        catch {
            if (!saveUnavailable) {
                saveUnavailable = true;
                toast('이 브라우저에서는 자동 저장을 사용할 수 없어요.');
            }
        }
    }
    function saveSettings() {
        try {
            localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
        }
        catch {
        }
        applySettings();
    }
    function setSound(enabled) {
        settings.sound=!!enabled;
        settings.soundChosen=true;
        window.DREAM_SOUND_POLICY.respectDeviceMute();
        if(settings.sound)audio.unlock();
        saveSettings();
    }
    // The audio engine suspends background playback without overwriting the user preference.
    function applySettings() {
        $('stage').classList.toggle('reduced-motion', settings.reducedMotion);
        $('stage').classList.toggle('large-text', settings.largeText);
        document.querySelectorAll('.sound-toggle').forEach(b => {
            const words = b.querySelector('span');
            if (words) words.textContent = settings.sound ? '소리 켬' : '소리 끔';
            else b.textContent = settings.sound ? '♫' : '♪';
            b.setAttribute('aria-pressed', String(settings.sound));
            b.title = settings.sound ? '소리 끄기' : '소리 켜기';
            b.setAttribute('aria-label',b.title);
            b.style.opacity = settings.sound || words ? '1' : '.55';
        });
        audio.volume();
        if(!settings.sound)remaster?.stopVoice();
        opening?.syncSound();
    }
    function fit() {
        menuBackdropDirty=true;
        const padding = getComputedStyle(document.body);
        const coarse = matchMedia('(pointer:coarse)').matches;
        const safe = window.DREAM_MOBILE_SURFACE.insets();
        const view = window.DREAM_ORIENTATION.viewport(coarse);
        wide = !coarse || window.DREAM_SCENE_PHONE;
        const layout = window.dreamViewport({ width: view.width, height: view.height,
            coarse, fill: !coarse,
            left: parseFloat(padding.paddingLeft) || 0, right: parseFloat(padding.paddingRight) || 0,
            top: parseFloat(padding.paddingTop) || 0, bottom: parseFloat(padding.paddingBottom) || 0 });
        document.documentElement.style.setProperty('--viewport-height', view.height + 'px');
        $('shell').style.width = layout.width + 'px';
        $('shell').style.height = layout.height + 'px';
        $('stage').style.height = layout.stageHeight + 'px';
        $('stage').style.width = layout.stageWidth + 'px';
        $('stage').style.transform = `scale(${layout.scale})`;
        $('stage').style.setProperty('--touch-size', layout.touchSize + 'px');
        $('stage').style.setProperty('--stage-height', layout.stageHeight + 'px');
        $('stage').style.setProperty('--stage-width', layout.stageWidth + 'px');
        const canvas = $('world'), full = wide && !layout.portrait, before = W + H / 1e4 + hud.rise;
        [W, H] = full ? [layout.stageWidth, layout.stageHeight] : [1440, 810];
        canvas.style.cssText = full && coarse ? 'inset:0;width:100%;height:100%;transform:none' : '';
        const sharp = full && !lite() ? Math.min(DREAM_QUALITY.sharp, Math.max(1, layout.scale * devicePixelRatio)) : 1, size = [Math.round(W * sharp), Math.round(H * sharp)];
        if (canvas.width !== size[0] || canvas.height !== size[1]) [canvas.width, canvas.height] = size;
        const ui = window.DREAM_WINDOWS.size(), shown = full ? W : Math.max(layout.stageWidth, layout.stageHeight * 16 / 9);
        hud = { u: ui.k * W / shown, F: ui.F, sx: ui.F ? ui.SX : 36, top: full ? 0 : (shown * H / W - layout.stageHeight) / ui.k };
        // On a phone the ground stands just over the stick (its top is 142 px up).
        const ground = (148 + (coarse ? safe.bottom / layout.scale : 0) / ui.k) * hud.u;
        hud.rise = ui.F ? Math.max(0, ground - 159) : 0;
        DREAM_CAMERA.foot = ui.F ? 1 - ground / H : .76;
        if (player && before !== W + H / 1e4 + hud.rise) lookNow();
        $('stage').dataset.layout = layout.portrait ? 'portrait' : layout.coarse ? 'landscape' : 'desktop';
        for (const side of ['left','right','top','bottom']) $('stage').style.setProperty('--safe-'+side,(coarse ? safe[side]/layout.scale : 0)+'px');
        panel?.fit(ui, $('stage').style);
        orientationGate?.sync(coarse && view.height > view.width);
    }
    function show(id, on = true) {
        $(id).classList.toggle('hidden', !on);
    }
    function maxHP() {
        return Math.min(8, 6 + Math.floor((level() - 1) / 3)) + (rpg?.stats().hp || 0);
    }
    function level() {
        return window.DREAM_PROGRESS.level(state);
    }
    function growthNotice(before) {
        if (level() <= before) return;
        state.hp = maxHP();
        const skill = window.DREAM_PROGRESS.info(state).available;
        moments.levelUp(level(), '레벨 ' + level() + ' · 마음이 가득 찼어요', '마음이 가득 찼어요 · ' + (skill ? '스킬' : '능력') + ' 포인트 +1');
    }
    // While playing, everything is one line of words (dream-hud.js). Over a window the notice has its own place.
    function toast(text, duration = 3) {
        if (matchMedia('(pointer:coarse)').matches) text = text.replace('공명 버튼 또는 F로', '공명 버튼으로').replace(/ · [A-Z]$/, ''); // no keys on a phone
        if (!['modal', 'title', 'opening', 'ending'].includes(mode)) return panel.note(text, duration);
        if (toastNow === text && toastTimer > 0) return;
        toastNow = text;
        toastTimer = duration;
        $('toast').textContent = text;
        $('toast').className = 'note hidden';
        void $('toast').offsetWidth; // starts the entrance again
        show('toast');
    }
    function tickToast(dt) {
        if (toastTimer <= 0) return;
        toastTimer -= dt;
        if (mode === 'play') { panel.note(toastNow, toastTimer); toastTimer = 0; } // its window is gone
        $('toast').classList.toggle('leaving', toastTimer < .14);
        if (toastTimer <= 0) show('toast', false);
    }
    function clearToasts() {
        toastTimer = 0;
        show('toast', false);
        panel.hush();
    }
    const say = (text, duration = 5, name, fits) => panel.say(text, duration, name, fits);
    const guide = say; // how-to lines
    // A number or a word over one foe. New ones climb over those still fresh; dream-marks.js draws them.
    function mark(foe, text, look = {}) {
        const fresh = texts.filter(t => t.foe === foe && t.max - t.life < .5), last = fresh[fresh.length - 1];
        texts.push({ foe, text, dx: look.word ? 0 : last?.dx === 20 ? -20 : 20, up: fresh.length ? (Math.max(...fresh.map(t => t.up)) + 46) % 230 : 0, life: .95, max: .95, ...look });
    }
    function floatText(text, x, y, color = '#fff4c4', size = 0) {
        texts.push({ text, x, y, life: 1.15, max: 1.15, color, size });
    }
    function spark(x, y, count = 14, color = '#ffe3a0', power = 200) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2, v = power * (.3 + Math.random() * .7);
            particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 45, life: .5 + Math.random() * .7, max: 1.2, r: 2 + Math.random() * 5, color });
        }
    }
    function ring(x, y, r = 150, color = '#fff0af') {
        rings.push({ x, y, r, life: .48, max: .48, color });
    }
    function questCount(i) {
        const q = C.quests[i];
        return q.flag ? Number(state.flags[q.flag]) : q.ids.filter(id => state.killed.includes(id)).length;
    }
    function questComplete(i) {
        return questCount(i) >= C.quests[i].goal;
    }
    function activeQuest() {
        if(state.flags.completed)return -1;
        return C.quests.findIndex((_, i) => !questComplete(i));
    }
    function bossUnlocked() {
        return world.gateOpen('bossReady') && rpg.own('warehouseKey') > 0;
    }
    function currentMap() {
        return C.maps[state.map];
    }
    function memory(id, quiet = false) { // quiet: it is yours now, found() tells you later
        if (state.memories.includes(id))
            return;
        state.memories.push(id);
        if (!quiet) found(id);
        state.light += 10;
        save();
    }
    function found(id) {
        audio.sfx('memory');
        toast('반짝 기억 발견 · ' + C.memories.find(m => m.id === id).name, 3.8);
        spark(player.x, player.y - 100, 35, '#fff1a7');
    }
    const conversation = window.createDreamConversation({settings, images, where: () => { if (!player) return null; const p = view().toScreen(player.x, player.y - 45); return { x: p.x / W, y: p.y / H }; }});
    function setMode(next) {
        mode = next;
        if (next !== 'modal') delete $('stage').dataset.modalKind;
        $('stage').dataset.mode = next;
        $('hud').inert = next !== 'play';
        clearControls();
        autoWalk = false;
        show('hud', ['play', 'dialogue', 'modal', 'fail', 'scene'].includes(next));
    }
    function makePlayer(x) {
        return { x, y: GROUND, vx: 0, vy: 0, facing: 1, grounded: true, coyote: .12, jumpBuffer: 0, invincible: 1, attackT: 0, attackLength: .38, dodgeT: 0, combo: 0, comboT: 0, walkTime: 0, walkBlend: 0, lean: 0, landSquash: 0, groundY: GROUND, pendingStrike: null, stepDistance: 0, attackBuffer: 0, hitT: 0, recoilV: 0, climbDetachT: 0, moveAxis: 0, motionSpeed: 0, chargeHeld: false, chargeT: 0, chargeLevel: 0, chargeReady: false, airJumpUsed: false, airJumpT: 0, plungeUsed: false, plunge: null, plungeLandT: 0, counterT: 0, trail: [], trailT: 0 };
    }
    // Repeat encounters keep their first-clear records for story gates.
    function canRespawnEnemy(e) {
        if(e.type==='boss'||['whipAvalanche','underbakedGhost'].includes(e.variant)||window.DREAM_BOSS?.is(e))return false;
        return !!(e.wild || (e.repeatAfter && (state.flags[e.repeatAfter] || state.flags.w2_completed)));
    }
    function makeEnemies() {
        casts = []; slowT = 0;
        return currentMap().enemies.map(e => ({ ...e, home: e.x, y: e.y ?? GROUND, floorY: e.y ?? GROUND, hp: Math.round(C.creatures[e.type].hp * (e.hpScale || 1)), max: Math.round(C.creatures[e.type].hp * (e.hpScale || 1)), dead: !canRespawnEnemy(e) && state.killed.includes(e.id), fade: 0, hurt: 0, stun: 0, timer: e.type === 'boss' ? 2.2 : 1 + Math.random(), windup: 0, phase: 'rest', phaseT: 2.4, pattern: 0, face: -1, zone: null, elapsed: Math.random() * 4 })).map(e=>window.DREAM_BOSS?.is(e)&&!e.dead?DREAM_BOSS.initialize(e):e);
    }
    // The world corner at the top left of the screen. Every place that needs the edges asks view().
    const view = () => window.dreamView(camera, cameraY, zoom, push, W, H);
    const cameraAt = (x, share) => clamp(x - W / zoom * share, 0, currentMap().width - W / zoom);
    const cameraYAt = y => wide ? Math.max(-650, y - H / zoom * (mode === 'dialogue' ? Math.min(DREAM_CAMERA.talkFoot, DREAM_CAMERA.foot) : DREAM_CAMERA.foot)) : clamp(y - 570 + hud.rise, -650, hud.rise);
    const lite = () => settings.quality === 'lite' || settings.quality === 'auto' && (autoLite || matchMedia('(pointer:coarse)').matches);
    // The great worry being fought right now: both of you stay in the picture.
    const asking = () => !$('interactHint').classList.contains('hidden');
    const rival = () => $('bossHud').classList.contains('hidden') ? null : enemies.find(e => isBossFoe(e) && !e.dead);
    function between() {
        const foe = rival(), room = Math.max(0, W / zoom / 2 - DREAM_CAMERA.heroRoom);
        return foe ? player.x + clamp((foe.x - player.x) / 2, -room, room) : null;
    }
    // How close the camera wants to stand right now (scene-art.js), and how fast it gets there.
    function lens() {
        if (!wide) return ['walk', 1];
        const p = player, still = settings.reducedMotion;
        const kind = !$('bossHud').classList.contains('hidden') ? 'boss'
            : mode === 'dialogue' ? 'talk'
            : impacts.some(v => v.look === 'burst') ? 'burst'
            : !still && p.chargeHeld && p.chargeT > .3 ? 'charge'
            : !still && p.chargeLevel > 0 && p.attackT > 0 ? 'release'
            : p.climbing ? 'climb' : footY < GROUND - 5 ? 'upper' : 'walk';
        const foe = kind === 'boss' && rival();
        return [kind, foe ? clamp(W / (Math.abs(foe.x - p.x) + DREAM_CAMERA.bossRoom), DREAM_CAMERA.bossFar, DREAM_CAMERA.boss) : DREAM_CAMERA[kind]];
    }
    function updateCamera(dt) {
        if (!wide) {
            if (mode !== 'play') return;
            cameraY += (cameraYAt(player.y) - cameraY) * Math.min(1, dt * 5);
            const both = between();
            camera += ((both === null ? cameraAt(player.x + player.vx * .055, .42) : cameraAt(both, .5)) - camera) * Math.min(1, dt * 5.5);
            return;
        }
        const K = DREAM_CAMERA, [kind, target] = lens(), before = zoom;
        zoom += (target - zoom) * Math.min(1, dt * (K.speed[kind] || K.speed.other));
        // Coming closer or stepping back leaves the middle of the screen, and the height of the feet, where they were.
        camera += W / 2 * (1 / before - 1 / zoom);
        cameraY += H * K.foot * (1 / before - 1 / zoom);
        // A hop does not rock the picture: the floor under the feet leads, unless the hero leaves its band.
        footY = player.grounded || player.climbing ? player.y : clamp(footY, player.y, player.y + 130);
        cameraY += (cameraYAt(footY) - cameraY) * Math.min(1, dt * K.y);
        const ahead = Math.abs(player.vx) > 40 ? K.run : K.stand;
        camera += (cameraAt(between() ?? player.x + player.facing * ahead, .5) - camera) * Math.min(1, dt * K.x);
        camera = clamp(camera, 0, currentMap().width - W / zoom);
    }
    // Straight to where it belongs: a new place, or a window of another size.
    function lookNow() {
        zoom = wide ? DREAM_CAMERA[footY < GROUND - 5 ? 'upper' : 'walk'] : 1;
        cameraY = cameraYAt(wide ? footY : player.y);
        camera = wide ? cameraAt(player.x + player.facing * DREAM_CAMERA.stand, .5) : cameraAt(player.x, .4);
    }
    // 'Auto' quality steps down by itself when frames keep coming late. If that brings no speed (a 30 Hz screen, a
    // battery saver), it steps back up and leaves the picture alone from then on.
    function watchFrames(ms) {
        if (!wide || mode !== 'play' || settings.quality !== 'auto' || document.hidden || ms > 400) { slowFrames = 0; return; }
        if (autoLite && !paceBefore || paceBefore < 0) return;
        pace += (ms - pace) * .03;
        slowFrames = autoLite || ms > DREAM_QUALITY.slow ? slowFrames + ms / 1000 : Math.max(0, slowFrames - ms / 1000 * 2);
        if (slowFrames <= DREAM_QUALITY.sec) return;
        slowFrames = 0;
        if (!autoLite) { paceBefore = pace; autoLite = true; }
        else if (pace > paceBefore * .9) { paceBefore = -1; autoLite = false; }
        else { paceBefore = 0; return; }
        fit();
    }
    function enterMap(index, fromRight = false, x = null, y = GROUND) {
        if (state.story && index !== state.map) { storyT = 0; return; } // the talk belongs to this place
        // The light is asked before the harbour hears of it, whichever road leads there; then the road goes on.
        if (index > 1 && unasked()) return startDialogue('askLight', () => { OWED.askLight(); enterMap(index, fromRight, x, y); });
        remaster?.stopVoice();
        state.map = index;
        world2?.sync();
        C.syncHeroItems(state.active);
        state.x = x ?? (fromRight ? C.maps[index].width - 180 : 180);
        player = makePlayer(state.x);
        player.y = y;
        player.groundY = y;
        state.y = y;
        footY = y;
        lookNow();
        companion = { x: player.x - 100, y: GROUND, vx: 0, vy: 0, facing: 1, grounded: true, groundY: GROUND, walkTime: 0, walkBlend: 0, lean: 0, jumpDelay: 0 };
        pet = { x: Math.max(65,player.x - 90), y, vx:0, vy:0, grounded:true, facing:player.facing, walkTime:0, recall:0 };
        enemies = makeEnemies();
        particles = [];
        waves = [];
        rings = [];
        texts = [];
        impacts = [];
        hitstop = 0;
        DREAM_BODY.calm();
        rpg.breakCombo();
        autoWalk = false;
        Object.keys(cooldowns).forEach(k => cooldowns[k] = k === 'skill' ? state.growth.skillCD : 0);
        if (!state.visited.includes(index))
            state.visited.push(index);
        if (index === 2)
            state.hp = maxHP();
        rpg.petProgress('map',index);
        transition = .45;
        if (mode !== 'modal' && state.flags.introSeen) moments.zone(C.maps[index].name, index >= 10 ? '두 번째 밤' : '첫 번째 밤');
        lastQuest = -1;
        countHold = 0;
        panel.unfold();
        updateHUD();
        save();
    }
    function start(fresh = false, hero = 'ari') {
        if (!window.DREAM_W2_PREVIEW && opening && !opening.canStart()) { opening.open(); return; }
        sessionStarted = true;
        audio.unlock();
        state = fresh ? defaultState() : loadSave() || defaultState();
        if (fresh)
            state.active = hero;
        panel.clear();
        show('title', false);
        show('modal', false);
        enterMap(state.map, false, state.x, state.y ?? GROUND);
        setMode('play');
        if (!state.flags.introSeen) {
            state.flags.shortStart = true; // three lines, then the beach; the rest is told on the way (C.told)
            startDialogue('firstStep', () => {
                state.flags.introSeen = true;
                save();
                guide(controls?.touch ? '왼손 스틱으로 움직여 봐!' : '← → 로 움직여 봐!');
            });
        }
        else if (state.killed.includes('boss1') && !state.flags.bossRecovered) {
            rpg.recoverJournal(.5);
        }
        else if (state.story)
            storyT = .5;
        else
            state.flags.metLumen ? settings.compassTold || panel.hint('꿈나침반이 있지? 왼쪽 목표와 오른쪽 지도로 다음 길을 확인해 봐.', () => { settings.compassTold = true; saveSettings(); }) : say('다시 왔구나! 우리 순찰을 계속하자.');
    }
    // Told again whole: the light's voice, the voiced arrival, then a last thought. Skipping any of them ends it.
    function firstNight(onDone) {
        const parts = ['opening-' + state.active, 'intro', 'departure-' + state.active];
        const next = skipped => skipped || !parts.length ? onDone() : startDialogue(parts.shift(), next);
        next();
    }
    function toTitle() {
        remaster?.stopVoice();
        if (state)
            save();
        sessionStarted = false;
        clearToasts();
        setMode('title');
        show('hud', false);
        show('dialogue', false);
        show('modal', false);
        moments.clear();
        panel.clear();
        window.DREAM_WINDOWS.mount('');
        show('title');
        const s = loadSave();
        if (!s) window.DREAM_WINDOWS.warm('character');
        titleScene?.show(!!s, s && brief(s));
    }
    // One record in a few words, for the title and for the card that asks before it is gone.
    const brief = s => ({ hero: s.active, name: `${s.active === 'popo' ? '포포' : '아리'} · Lv. ${window.DREAM_PROGRESS.level(s)}`,
        line: `${C.maps[s.map].name} · 반짝 기억 <em>${s.memories.length} / ${C.memories.length}</em> · 꿈도장 <em>${s.claimed.length} / ${C.quests.length}</em>` });
    function newGame() {
        audio.unlock();
        if (!window.DREAM_W2_PREVIEW && opening && !opening.canStart()) { opening.prime(); titleScene.leave(() => opening.open()); return; }
        const old = loadSave(), choose = () => world.selectHero(hero => start(true, hero));
        // Whoever has an old record but never saw this film sees it once, after saying yes to a new patrol.
        if (old) window.DREAM_SMALL.fresh({ openModal }, { ...brief(old), back: closeModal, go() { closeModal(); if (!window.DREAM_W2_PREVIEW && opening && !opening.inspect().seen) { opening.prime(); opening.open(choose); } else choose(); } });
        else
            world.selectHero(hero => start(true, hero));
    }
    function startDialogue(key, onDone = () => {
    }) {
        dialogueKey = key;
        const told = !replaying && state.flags.shortStart && C.told[key]?.(state.active) || C.dialogue[key].map((_, i) => [key, i]);
        dialogue = told.map(([from, at]) => { const [who, line] = C.dialogue[from][at]; return [who === 'me' || C.remoteScenes.includes(key) && ['ari', 'popo'].includes(who) ? state.active : who, line, from, at]; });
        dialogueIndex = 0;
        dialogueDone = onDone;
        dialogueBefore = sessionStarted ? 'play' : 'title';
        setMode('dialogue');
        if (player) player.pendingStrike = null;
        moments.interrupt();
        panel.hush(true);
        show('dialogue');
        renderDialogue();
        $('dialogueNext').focus({ preventScroll: true });
    }
    function renderDialogue() {
        const [who, line, from, at] = dialogue[dialogueIndex];
        const names = {...window.DREAM_WORLD2_NAMES,ari:'아리',popo:'포포',lumen:'루멘 반장',madeleine:'마들렌',post:'뒤뚱',narrator:'잠의 바다',spark:'작은 빛'};
        conversation.render({who,name:names[who]||who,line,cast:dialogue.map(l=>l[0]),index:dialogueIndex,at,total:dialogue.length,active:state.active,key:from,replay:!sessionStarted||replaying});
        remaster.readVoice(from, at, who, line);
    }
    function nextDialogue(skip = false) {
        if (mode !== 'dialogue')
            return;
        if (!skip && conversation.typing()) { conversation.finish(); return; }
        if (!skip && ++dialogueIndex < dialogue.length) {
            renderDialogue();
            return;
        }
        remaster.stopVoice();
        show('dialogue', false);
        conversation.close();
        const done = dialogueDone;
        dialogue = null;
        dialogueDone = null;
        setMode(dialogueBefore);
        if (player) player.invincible = 1.4;
        const heard = sessionStarted && !replaying && state.story === dialogueKey;
        if (heard) state.story = '';
        done?.(skip);
        if (heard) save();
        if (sessionStarted) updateHUD();
    }
    function showEnding() {
        moments.clear();
        clearToasts();
        ending.open();
        audio.sfx('nightEnd');
        setMode('ending');
    }
    function openModal(kind, title, html) {
        remaster?.stopVoice();
        const wasOpen=!$('modal').classList.contains('hidden');
        clearTimeout(closing); $('modal').classList.remove('closing'); $('modal').inert = false; // window to window: only the contents change
        if (!wasOpen) { lastFocus = document.activeElement; audio.sfx('open'); }
        $('modal').dataset.refresh=String(wasOpen);
        menuBackdropDirty=true;
        if (mode !== 'modal')
            beforeModal = mode;
        modalKind = kind;
        mode = 'modal';
        $('hud').inert = true;
        $('stage').dataset.mode = 'modal';
        $('modal').dataset.kind = kind;
        $('stage').dataset.modalKind = kind;
        clearControls();
        autoWalk = false;
        $('modalTitle').textContent = title;
        $('modalContent').innerHTML = html;
        $('modalContent').scrollTop = 0;
        window.DreamKit?.mount(kind, page => {
            // Route synchronously without hiding/reanimating the paused menu shell.
            if(page===modalKind)return;
            mode=beforeModal;
            ({bag:()=>rpg.bag(),characterDetail:()=>rpg.details(),wardrobe:()=>world.wardrobe(),growth:()=>growthUI.open(),pets:()=>rpg.pets()})[page]?.();
        }, state && beforeModal === 'play' ? window.DREAM_PROGRESS.info(state).available : 0, state?.pets?.egg?.warmth >= 8);
        show('modal');
        $('modal').querySelector('.modal-card').scrollTop = 0;
        $('modalClose').focus({ preventScroll: true });
    }
    // The night goes on at once; the window only fades out over it.
    let closing = 0;
    function closeModal(now = false) {
        const box = $('modal'), gone = () => { box.classList.remove('closing'); box.inert = false; show('modal', false); window.DREAM_WINDOWS.mount(''); };
        clearTimeout(closing); audio.sfx('close');
        if (now === true || beforeModal !== 'play' || settings.reducedMotion || matchMedia('(prefers-reduced-motion:reduce)').matches) gone();
        else { box.classList.add('closing'); box.inert = true; closing = setTimeout(gone, 180); }
        mode = beforeModal;
        $('hud').inert = mode !== 'play';
        $('stage').dataset.mode = mode;
        delete $('stage').dataset.modalKind;
        modalKind = '';
        clearControls();
        lastFocus?.focus?.({ preventScroll: true });
    }
    function pause(page) {
        if (mode === 'modal') return closeModal();
        if (mode !== 'play') return;
        replaying = false;
        save();
        rest.open(page);
    }
    // The four stories, for the title and for a rest. Only what was lived through is open.
    function stories(s = sessionStarted ? state : loadSave()) {
        const art = i => window.DREAM_ART_V49.files[C.maps[i]?.backdrop];
        return [{ key: 'film', name: '첫 영상', line: '잠든 마음에 찾아온<br>작은 꿈빛', art: 'assets/entry-dream-sea.webp', open: true },
            { key: 'first', name: '첫 번째 밤의 시작', line: '작은 빛의 목소리', art: art(0), open: !!s?.flags.introSeen },
            { key: 'relight', name: '첫 번째 밤의 끝', line: '다시 켜진 등대', art: art(2), open: !!s?.flags.completed },
            { key: 'w2-twoApplications', name: '두 번째 밤의 끝', line: '두 장의 신청서', art: art(10), open: !!s?.flags.w2_completed }];
    }
    function replay(key) {
        const resting = sessionStarted;
        closeModal(true);
        replaying = resting;
        if (key === 'film') { opening.open(); return; }
        if (!resting) { state = loadSave(); show('title', false); }
        const done = resting ? () => pause('story') : toTitle;
        key === 'first' ? firstNight(done) : startDialogue(key, done);
    }
    // The four pages are in dream-journal.js.
    function journal(tab = 'missions') {
        const open = mode === 'modal' && modalKind === 'journal';
        if (tab === 'toggle' && open) return closeModal();
        if (mode === 'play' || open) notebook.open(tab === 'toggle' ? 'missions' : tab);
    }
    function fail() {
        const foe = enemies.find(e => isBossFoe(e) && !e.dead && e.bossStage);
        setMode('fail');
        // Whoever leaves from here comes back as 'again' would: a full heart, at the way in or at the last place earned.
        const back = window.DREAM_W2_ROUTES?.retryPoint(state), y = back?.y ?? GROUND;
        state.hp = maxHP();
        Object.assign(player, { x: back?.x ?? 180, y, groundY: y, grounded: true });
        save();
        beforeModal = 'fail';
        window.DREAM_SMALL.fail({ openModal }, { hero: state.active, stage: foe?.bossStage || 0, memories: state.memories.length, freed: state.killed.length, light: state.light, where: back?.label, retry, leave() { state.hp = maxHP(); save(); show('modalClose'); toTitle(); } });
        show('modalClose', false);
    }
    function retry() {
        show('modal', false);
        show('modalClose');
        state.hp = maxHP();
        const checkpoint = window.DREAM_W2_ROUTES?.retryPoint(state);
        enterMap(state.map, false, checkpoint?.x ?? null, checkpoint?.y ?? GROUND);
        setMode('play');
        save();
        say(checkpoint ? checkpoint.label + '에서 다시 시작해요. 찾은 단서는 그대로예요.' : '다시 왔구나! 이번에도 같이 가자.');
    }
    function heal() {
        if (mode === 'play')
            rpg.quickHeal();
    }
    // The shield answers the blow it stops.
    function riposte() {
        const R = window.DREAM_PROGRESS.riposte, feedback = DREAM_COMBAT.withWeight(DREAM_COMBAT.profile(state, 'skill-guard'), 'skill', { push: R.push, draw: false });
        player.skillShield--;
        if (!player.skillShield) player.skillShieldT = 0;
        player.invincible = .45;
        fx(player.x, player.y, 'riposte', { follow: true });
        audio.sfx('playerGuard');
        floatText('되받기!', player.x, player.y - 150, '#c8ffe9', 26);
        rpg.gainResonance(R.gauge);
        state.growth.skillCD = Math.max(0, state.growth.skillCD - R.refund);
        for (const e of enemies) if (!e.dead && Math.abs(e.x - player.x) < R.range && Math.abs(e.y - player.y) < 160) {
            if (isBossFoe(e)) e.poise = (e.poise || 0) + R.poise;
            hit(e, player.shieldPower, 'skill', feedback, null);
        }
        updateHUD();
    }
    function damage(amount = 1, sourceX = player.x + player.facing) {
        if (player.invincible > 0 || player.dodgeT > 0 || mode !== 'play')
            return;
        if (player.skillShield && player.skillShieldT > 0) return riposte();
        if (rpg.absorb()) return;
        if (window.DREAM_PROGRESS.passive(state,'guard') && state.hp <= maxHP() * .4 && state.growth.guardCD <= 0) {
            amount *= .5; state.growth.guardCD = 25;
            floatText('다시 일어설 용기', player.x, player.y - 155, '#c8ffe9');
        }
        state.hp = Math.max(0, state.hp - amount);
        rpg.breakCombo();
        player.invincible = 1.4;
        const away = Math.sign(player.x - sourceX) || -player.facing;
        if (!(player.chargeHeld && player.chargeT >= DREAM_COMBAT.charge.one) && player.pendingStrike?.impact !== 'charged') { // a gathered charge holds through the blow, also once let go
            cancelCharge();
            player.plunge = null;
            player.hitT = .16;
            player.recoilV = player.climbing ? 0 : away * 240;
            player.pendingStrike = null;
            player.attackT = 0;
            if (!player.climbing) player.climbDetachT = .3;
        }
        audio.sfx('hurt');
        fx(player.x, player.y, 'hurt', { follow: true });
        DREAM_BODY.begin(player, 'hurt', away * player.facing < 0 ? 1 : -1); DREAM_BODY.kick(clock, 'hurt', away);
        floatText('잠깐, 숨 고르기', player.x, player.y - 175, '#ffe2df');
        if (state.flags.metLumen && state.hp <= 2 && !state.flags.pomiRescue) {
            state.flags.pomiRescue = true;
            state.hp = Math.min(maxHP(), state.hp + 2);
            toast('포미의 응원 · 기운 내! 마음 +2');
        }
        if (state.hp <= 0)
            fail();
        else save();
        updateHUD();
    }
    function defeat(e) {
        if(e.dead)return;
        e.dead = true;
        const revealDelay=window.DREAM_PURIFICATION.begin(e);
        if (!state.killed.includes(e.id))
            if (!e.wild)
                state.killed.push(e.id);
        rpg.rewardKill(e,revealDelay);
        const c = C.creatures[e.type], oldLevel = level();
        window.DREAM_PROGRESS.gain(state, c.exp);
        state.light += c.light;
        e.purification.first = state.map < 10 && !state.flags.firstMemory;
        const bossDown = isBossFoe(e), height = window.DREAM_MOTION_ART.creatures[e.variant || e.type]?.height || c.size;
        audio.purify(bossDown, settings.reducedMotion);
        texts = texts.filter(t => !t.stay);
        if (!bossDown) texts.push({ text: '정화 완료!', x: e.x, y: (e.floorY ?? e.y) - height - 72, life: 1.47, max: 1.47, stay: .12 });
        moments.purified(e, { level: oldLevel, light: c.light, first: e.purification.first, boss: bossDown, reveal: revealDelay, height });
        if (!e.wild) countHold = 1.25;
        if (e.purification.first) moments.closeUp(e.x, (e.floorY ?? e.y) - height * .5, 1.06, 500, 1500);
        growthNotice(oldLevel);
        if (window.DREAM_BOSS?.is(e)||e.type==='boss') {
            waves = [];
            if (!settings.reducedMotion) hitstop = Math.max(hitstop, .3);
            slowMotion(1.2, .3);
            // Journal and flags are saved now; only the talk waits for the purification to finish.
            if(e.type==='boss')rpg.recoverJournal(revealDelay);
        }
        else if (state.map < 10 && !state.flags.firstMemory) {
            state.flags.firstMemory = true;
            owe('firstMemory', revealDelay + .75);
            memory('pillow', true); // the talk after it tells what was found; here only its sound and light
            audio.sfx('memory');
            spark(player.x, player.y - 100, 35, '#fff1a7');
            if (!state.map) moments.after(1.1, () => moments.zone(C.maps[0].name, '첫 번째 밤')); // the name comes like a title
            // Let the purification scene finish before the dialogue box covers it.
            // The first lights cross the screen by themselves before anyone speaks.
        }
        else if (state.map < 10 && questComplete(activeQuest() === -1 ? C.quests.length - 1 : Math.max(0, lastQuest))) {
            say('잘했어! 수첩에 꿈도장을 찍고 다음 길로 가자.');
        }
        save();
        updateHUD();
    }
    // Every drawing of a blow or skill enters here. look = a name in dream-fx.js.
    // opts: feedback, follow (stay on the hero), target (stay on a foe), dim (a swing that met nothing), life, zoom, range, size
    function fx(x, y, look, opts = {}) {
        const life = opts.life || DREAM_FX.LIFE[look] || .35;
        impacts.push({ x, y, life, max: life, dir: player.facing, floorY: player.y, seed: 1 + Math.random() * 6, dy: y - player.y, ...opts, look });
    }
    const isBossFoe = e => !!window.DREAM_BOSS?.is(e) || e.type === 'boss';
    function slowMotion(seconds, rate) {
        if (!settings.reducedMotion) { slowT = seconds; slowRate = rate; }
    }
    // gauge: resonance for this blow; null = a later piece of a blow already counted.
    function hit(e, power, impact = 'skill', feedback = null, gauge = feedback?.weight?.gauge ?? 0) {
        if (e.dead)
            return;
        const isBoss = isBossFoe(e);
        feedback = feedback || window.DREAM_COMBAT.profile(state, impact);
        // Every number of a blow comes from combat-feedback.js weights.
        const weight = feedback.weight || DREAM_COMBAT.weights.light;
        const open = isBoss && ['recover', 'transition'].includes(e.phase);
        if (open) power *= DREAM_COMBAT.boss.open;
        if (!isBoss && e.boundT > 0 && ['charged', 'plunge'].includes(impact)) {
            power *= DREAM_COMBAT.link;
            mark(e, '이어 치기!', { word: true, color: '#e4d0ff' });
        }
        const charged = impact === 'charged', heavy = impact !== 'light' && !weight.small, finish = e.hp <= power, dir = Math.sign(e.x - player.x) || player.facing;
        if (gauge !== null) rpg.hit(gauge);
        e.hpWas = Math.max(e.hp, clock - (e.hitAt ?? -9) < .5 ? e.hpWas : 0);
        e.hitAt = clock;
        e.hp = Math.max(0, e.hp - power);
        e.hurt = weight.hurt;
        // Nothing stops a boss's clock; that is what lets it answer.
        e.stun = isBoss ? 0 : weight.small ? Math.max(e.stun, weight.stun) : weight.stun;
        e.knockV = dir * (isBoss ? weight.bossPush : weight.push) * 10;
        // Interrupted leaps fall under gravity instead of freezing or snapping to the floor.
        if (!isBoss && e.y < (e.floorY ?? GROUND) - 4) {
            e.airFall = true;
            e.fallVy = 0;
            e.action = 'recover';
            e.actionT = .65;
            e.windup = 0;
        }
        if (!open) e.poise = (e.poise || 0) + power * (isBoss ? weight.poise : 1);
        const threshold = isBoss ? DREAM_COMBAT.boss.poise : 10;
        // A boss shaken in the middle of an attack finishes it first; the opening comes right after.
        if (e.poise >= threshold && !finish && !open && !(isBoss && e.phase !== 'rest')) {
            e.poise = 0;
            e.stun = isBoss ? 0 : .85;
            e.windup = 0;
            e.action = e.airFall ? 'recover' : null;
            if (!e.airFall) e.y = e.floorY ?? GROUND;
            if (isBoss) {
                e.phase = 'recover';
                e.phaseT = 1.6;
                e.action = 'recover';e.actionT=1.6;e.zone=null;
            }
            if (isBoss) {
                const S = DREAM_COMBAT.weights.stagger, h = window.DREAM_MOTION_ART.creatures[e.variant || e.type]?.height || 250;
                fx(e.x, (e.floorY ?? GROUND) - h * .5, 'stagger', { size: h, dir: 1 });
                audio.sfx('bossStagger'); e.staggeredAt = clock;
                if (!settings.reducedMotion) { hitstop = Math.max(hitstop, S.hitstop); DREAM_BODY.kick(clock, 'stagger', dir); DREAM_BODY.struck(e, 'stagger', dir, true); }
            }
            if (!isBoss) mark(e, '걱정이 흔들려요!', { word: true, color: '#ffeac0' });
        }
        hitstop = settings.reducedMotion ? 0 : Math.max(hitstop, weight.hitstop + (finish ? .04 : 0));
        DREAM_BODY.kick(clock, weight.small ? 'tick' : feedback.tier, dir); DREAM_BODY.struck(e, weight.small ? 'tick' : feedback.tier, dir, isBoss);
        // One big drawing per swing; everyone else it touches gets the small one.
        const small = weight.draw === false || impact === 'plunge' || impact === 'skill' || impact === 'charged' && impacts.some(v => v.feedback === feedback);
        fx(e.x, e.y - Math.min(90, C.creatures[e.type].size * .5), small ? 'tick' : feedback.look, { dir, feedback, zoom: impact !== 'light' && feedback.counter ? 1.2 : 0 });
        if (!weight.small && feedback) audio.impact(e.variant || e.type, e.x, feedback, player.grounded);
        mark(e, String(Math.max(1, Math.round(power))), { big: heavy || open });
        if (e.hp <= 0) defeat(e);
    }
    function moveAxis() {
        const keyboard = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
        return keyboard || controls?.axisX() || 0;
    }
    function enemyRadius(e) {
        return clamp(C.creatures[e.type].size * .30, 28, 85);
    }
    function withinMeleeHeight(e) {
        const size = C.creatures[e.type].size;
        return player.y - 105 < e.y - 8 && player.y - 18 > e.y - size * .9;
    }
    function meleeTarget(reach = state.active === 'ari' ? 140 : 130) {
        const moving = Math.abs(moveAxis()) > .15;
        return enemies.filter(e => {
            const dx = e.x - player.x;
            return !e.dead && withinMeleeHeight(e) && Math.abs(dx) < reach + enemyRadius(e)
                && (dx * player.facing >= 0 || (!moving && Math.abs(dx) < 95));
        }).sort((a, b) => {
            const score = e => Math.abs(e.x - player.x) + ((e.x - player.x) * player.facing < 0 ? 32 : 0);
            return score(a) - score(b);
        })[0];
    }
    // One short step into a target that is out of arm's reach, never off a ledge.
    function leanIn(target, weight) {
        if (!target || Math.abs(target.x - player.x) <= 95) return;
        const to = player.x + player.facing * (weight.step + 20);
        if (player.y < GROUND - 5 && !currentMap().platforms.some(p => Math.abs(p.y - player.y) < 5 && to > p.x && to < p.x + p.w)) return;
        player.recoilV = player.facing * Math.sqrt(2500 * weight.step); // recoilV fades by 1250 px/s²
    }
    function attack() {
        if (!player.grounded && !player.climbing && !player.lift) { startPlunge(); return; }
        if (mode !== 'play' || cooldowns.attack > 0 || player.dodgeT > 0 || player.hitT > 0 || player.climbing || player.lift)
            return;
        autoWalk = false;
        if (Math.abs(moveAxis()) > .15) player.facing = Math.sign(moveAxis());
        const counter = player.counterT > 0, C1 = DREAM_COMBAT.counter;
        const target = meleeTarget((state.active === 'ari' ? 140 : 130) + (counter ? C1.reach : 0));
        player.counterT = 0;
        if (target && Math.abs(target.x - player.x) > 10)
            player.facing = Math.sign(target.x - player.x);
        player.chargeLevel = 0;
        player.attackBuffer = 0;
        player.combo = counter ? 3 : player.comboT > 0 ? (player.combo % 3) + 1 : 1;
        player.comboT = counter ? 0 : .95;
        player.attackLength = player.combo === 3 ? .43 : .33;
        player.attackT = player.attackLength;
        player.attackFacing = player.facing;
        DREAM_BODY.begin(player, player.combo);
        cooldowns.attack = player.attackLength;
        // Each swing has a short active interval, and can hit each enemy only once.
        player.pendingStrike = { delay: player.combo === 3 ? .12 : .085, active: .12, combo: player.combo, facing: player.facing, hits: [], started: false, dreamStep: player.dashGift > 0, counter };
        player.dashGift = 0;
        player.pendingStrike.feedback = DREAM_COMBAT.profile(state,player.combo===3?'finisher':player.combo===2?'light-2':'light');
        if (counter) {
            player.pendingStrike.power = DREAM_COMBAT.power('finisher', rpg.stats().attack) * C1.times;
            player.pendingStrike.feedback.counter = true;
            floatText('찰나 반격!', player.x, player.y - 175, '#ffe6a7', 24);
        }
        leanIn(target, player.pendingStrike.feedback.weight);
        audio.combatSwing(player.pendingStrike.feedback);
    }
    function startPlunge() {
        if (mode !== 'play' || cooldowns.attack > 0 || !AIR.begin(player)) return;
        cancelCharge();
        autoWalk = false;
        player.plunge.feedback = DREAM_COMBAT.profile(state,'plunge');
        audio.combatSwing(player.plunge.feedback);
        spark(player.x, player.y - 55, 9, '#fff0c2', 100);
    }
    function resolvePlunge(oldY) {
        const plunge = player.plunge;
        if (!plunge) return;
        const landed = player.grounded, K = DREAM_COMBAT, high = player.y - plunge.startY > K.high.height, wave = high ? K.plunge.high : K.plunge.low;
        for (const e of enemies) {
            if (mode !== 'play') break;
            if (AIR.canHit(player, e, oldY, C.creatures[e.type].size, enemyRadius(e), currentMap().platforms, landed, wave)) {
                plunge.hits.push(e.id);
                player.invincible = Math.max(player.invincible, .2);
                hit(e, K.power(high ? K.high : 'plunge', rpg.stats().attack), 'plunge', plunge.feedback);
                if (landed && !e.dead && !isBossFoe(e)) { e.airFall = true; e.fallVy = -K.plunge.bounce; e.action = 'recover'; e.actionT = .4; }
            }
        }
        if (landed) {
            world2?.strike('plunge');
            player.plunge = null;
            player.plungeLandT = .28;
            player.landSquash = .18;
            cooldowns.attack = Math.max(cooldowns.attack, .28);
            AIR.reset(player);
            audio.combatLanding(plunge.feedback, plunge.hits.length > 0);
            fx(player.x, player.y, 'plunge', { feedback: plunge.feedback });
            DREAM_BODY.kick(clock, plunge.hits.length || high ? 'plunge' : 'land');
        } else if (plunge.age > 2) {
            player.plunge = null;
        }
    }
    function cancelCharge() {
        if (!player) return;
        player.chargeHeld = false;
        player.chargeT = 0;
        player.chargeReady = false;
    }
    function beginCharge() {
        if (!player.grounded && !player.climbing && !player.lift) { startPlunge(); return; }
        if (mode !== 'play' || player.chargeHeld || player.climbing || player.lift) return;
        autoWalk = false;
        player.chargeHeld = true;
        player.chargeT = 0;
        player.chargeReady = false;
    }
    function releaseAttack(cancelled = false) {
        if (keys.has('attack') || controls?.held('attack')) return;
        if (!player?.chargeHeld) return;
        const held = player.chargeT;
        cancelCharge();
        const CH = DREAM_COMBAT.charge, two = held >= CH.two;
        // A short press already swung when the button went down.
        if (held < CH.one || cancelled || mode !== 'play' || player.climbing || player.dodgeT > 0 || player.hitT > 0) return;
        if (!player.grounded && !player.lift) { startPlunge(); return; }
        const reach = CH.reach[two ? 1 : 0], target = meleeTarget(reach);
        if (target && Math.abs(target.x - player.x) > 10) player.facing = Math.sign(target.x - player.x);
        player.chargeLevel = two ? 2 : 1;
        player.combo = 3;
        player.comboT = 0;
        player.attackBuffer = 0;
        player.attackLength = player.chargeLevel === 2 ? .74 : .62;
        player.attackT = player.attackLength;
        player.attackFacing = player.facing;
        cooldowns.attack = player.attackLength;
        DREAM_BODY.begin(player, 'c' + player.chargeLevel);
        player.pendingStrike = {
            delay: .17, active: .17, combo: 3, facing: player.facing, hits: [], started: false,
            reach, power: Math.round(DREAM_COMBAT.power('charged' + player.chargeLevel, rpg.stats().attack)), impact: 'charged'
        };
        player.pendingStrike.feedback = DREAM_COMBAT.profile(state,'charged',{charge:player.chargeLevel});
        leanIn(target, player.pendingStrike.feedback.weight);
        audio.combatSwing(player.pendingStrike.feedback);
    }
    function strike(dt) {
        const swing = player.pendingStrike;
        if (!swing)
            return;
        swing.delay -= dt;
        if (swing.delay > 0)
            return;
        const reach = (swing.reach || (state.active === 'ari' ? 140 : 130)) + (swing.dreamStep ? 45 : 0) + (swing.counter ? DREAM_COMBAT.counter.reach : 0)
            + (swing.combo === 3 && swing.impact !== 'charged' && window.DREAM_PROGRESS.passive(state,'attack') ? 45 : 0);
        const power = (swing.power || DREAM_COMBAT.power(swing.feedback.tier, rpg.stats().attack)) + (swing.combo === 3 && window.DREAM_PROGRESS.passive(state,'attack') ? 1 : 0);
        if (!swing.started) {
            swing.started = true;
            world2?.strike(swing.impact || 'light');
            if (swing.impact === 'charged') {
                DREAM_BODY.kick(clock, 'tick', swing.facing); // only a landed blow shakes hard
            }
        }

        for (const e of enemies) {
            if (mode !== 'play')
                break;
            const dx = (e.x - player.x) * swing.facing, radius = enemyRadius(e);
            if (!e.dead && !swing.hits.includes(e.id) && withinMeleeHeight(e) && dx >= -radius * .5 && dx < reach + radius) {
                swing.hits.push(e.id);
                hit(e, power, swing.impact || (swing.combo === 3 ? 'finisher' : 'light'), swing.feedback);
                if(swing.dreamStep)e.growthSlow=e.type==='boss'?.35:.8;
            }
        }
        // A swing that met nobody still shows its path, faintly.
        if (!swing.drawn) {
            swing.drawn = true;
            if (!swing.hits.length) fx(player.x + swing.facing * 78, player.y - 55, swing.feedback.look, { feedback: swing.feedback, dir: swing.facing, dim: true });
        }
        swing.active -= dt;
        if (swing.active <= 0)
            player.pendingStrike = null;
    }
    // A skill lands in pieces; each piece looks again at who is standing there.
    function startCast(spec, feedback, bonus) {
        if (spec.id === 'burst') audio.burst(0, state.active);
        casts.push({ spec, feedback, bonus, age: 0, next: 0, x: player.x, y: player.y, face: player.facing, touched: new Set() });
        updateCasts(0);
    }
    function updateCasts(dt) {
        for (const cast of casts) {
            const { ticks } = cast.spec;
            cast.age += dt;
            if (cast.spec.id === 'burst' && cast.next === 2 && !cast.hushed && (ticks[2][0] - cast.age) / (slowT > 0 ? slowRate : 1) <= window.DREAM_SOUNDS.breath.before) { cast.hushed = true; audio.breath(); }
            while (mode === 'play' && cast.next < ticks.length && cast.age >= ticks[cast.next][0]) castTick(cast, ticks[cast.next++], cast.next === ticks.length);
        }
        casts = casts.filter(c => c.next < c.spec.ticks.length);
    }
    function castTick(cast, [, power, range = cast.spec.range], last) {
        const { spec } = cast, feedback = last && !spec.bind || power >= 5 && spec.id !== 'burst' ? cast.feedback : DREAM_COMBAT.withWeight(cast.feedback, 'tick', spec.id === 'burst' ? { hitstop: cast.next === 1 ? .12 : .05 } : {});
        if (spec.id === 'burst') audio.burst(cast.next, state.active);
        for (const e of enemies) {
            const dx = e.x - cast.x;
            if (e.dead || Math.abs(dx) >= range || Math.abs(e.y - cast.y) >= 160 || spec.ahead && dx * cast.face < -30) continue;
            const gauge = cast.touched.has(e.id) ? null : cast.feedback.weight.gauge;
            cast.touched.add(e.id);
            hit(e, power + (last && !spec.bind ? cast.bonus : 0), 'skill', feedback, gauge);
            if (spec.bind && !e.dead) bind(e, cast);
        }
    }
    function bind(e, cast) {
        const { bind: b, slow } = cast.spec, big = isBossFoe(e);
        e.boundT = b.sec;
        e.bind = { ...b, slow: big ? .7 : slow, bonus: cast.bonus, feedback: cast.feedback };
        const pull = cast.feedback.hero === 'ari';
        if (impacts.filter(v => v.look === 'skill-control').length < (controls?.touch ? 2 : 4)) fx(e.x, e.y, 'skill-control', { feedback: cast.feedback, target: e, life: pull ? Math.max(.95, b.sec + .23) : .95 });
        if (big) { // too large to hold: its opening lasts longer instead
            if (['recover', 'transition'].includes(e.phase)) e.phaseT = Math.max(e.phaseT, Math.min(e.phaseT + .6, 2.6));
            return;
        }
        e.windup = 0;
        if (b.pull) { e.action = null; e.airFall = e.y < (e.floorY ?? GROUND); e.fallVy = 0; e.knockV = (cast.x + cast.face * b.pull - e.x) * 10; }
        if (b.launch) { e.knockV = 0; e.airFall = true; e.fallVy = -b.launch; e.action = 'recover'; e.actionT = b.sec; }
    }
    function unbind(e) {
        const b = e.bind;
        e.bind = null;
        if (b.pop) {
            if (b.pull) for (const dir of [1, -1]) fx(e.x, e.y - 66, 'light-1', { feedback: b.feedback, dir });
            else fx(e.x, e.floorY ?? GROUND, 'plunge', { feedback: b.feedback, zoom: .7 });
        }
        audio.release(b.feedback);
        hit(e, b.power + b.bonus, 'skill', b.feedback, null);
        if (!e.dead) e.growthSlow = b.slow;
    }
    // A skill that has not been tried yet: the button glows, and closing the window makes it ready.
    function untriedSkill() {
        const spec = window.DREAM_PROGRESS.skill(state);
        return spec.key && !state.growth.cast.includes(spec.key) ? spec.key : '';
    }
    function inviteSkill() {
        const key = window.DREAM_PROGRESS.skill(state).key;
        if (skillState !== state) { skillState = state; skillSeen = key; return; }
        if (skillSeen === key) return;
        skillSeen = key;
        if (!untriedSkill()) return;
        state.growth.skillCD = 0;
        guide(controls?.touch ? '스킬 버튼을 눌러 봐!' : 'S를 눌러 봐!', 6);
    }
    function lastMoment(e) {
        const d = Math.abs(e.x - player.x);
        if (e.dead) return false;
        if (isBossFoe(e)) return d < 420 && (e.phase === 'warn' && e.phaseT <= .4 || e.phase === 'release');
        return d < 220 && Math.abs((e.floorY ?? GROUND) - player.y) < 160 && (e.windup > 0 && e.windup <= .45 || e.action === 'strike');
    }
    function action(name) {
        if (orientationBlocked) return;
        if (mode !== 'play')
            return;
        audio.unlock();
        if (player.climbing && ['attackPress', 'attack', 'skill', 'burst'].includes(name)) return say('사다리에서 내려선 다음에 정화하자!', 2);
        if (name === 'attackPress') {
            // Swing on the press itself; a press during a dash or a flinch is kept until it can land.
            player.attackBuffer = Math.max(.22, cooldowns.attack + .08, player.dodgeT + .08, player.hitT + .08);
            attack();
            return beginCharge();
        }
        if (name === 'attack') {
            player.attackBuffer = Math.max(.22, cooldowns.attack + .08);
            return attack();
        }
        if (name === 'burst') {
            if (world2?.resonance()) return;
            player.plunge = null;
            cancelCharge();
            if (state.rpg.resonance >= 100) state.flags.burstUsed = true;
            return rpg.teamBurst();
        }
        if (name === 'jump') {
            if (player.plunge) return;
            cancelCharge();
            player.attackBuffer = 0; // a waiting blow must not turn into a plunge
            player.jumpReleased = false;
            player.jumpBuffer = .16;
            autoWalk = false;
            return;
        }
        if (name === 'dodge' && cooldowns.dodge <= 0) {
            player.plunge = null;
            cancelCharge();
            dodgeCooldownDuration = Math.max(.35, DASH_COOLDOWN - rpg.stats().dodge);
            cooldowns.dodge = dodgeCooldownDuration;
            if(window.DREAM_PROGRESS.passive(state,'control'))player.dashGift=1.8;
            player.pendingStrike = null;
            player.attackT = 0;
            if (enemies.some(lastMoment) || waves.some(w => !w.hit && Math.abs(w.x - player.x) < 130 && Math.abs(w.y - player.y + 55) < 130)) {
                rpg.perfectDodge();
                slowMotion(.35, .4);
                fx(player.x, player.y, 'night');
                player.counterT = DREAM_COMBAT.counter.sec + .26;
            }
            player.trail = []; player.trailT = 0;
            player.dodgeFacing = Math.sign(moveAxis()) || player.facing;
            player.facing = player.dodgeFacing;
            player.hitT = 0;
            player.recoilV = 0;
            player.attackBuffer = 0;
            if (player.climbing) {
                player.climbing = null;
                player.climbDetachT = .35;
            }
            player.dodgeT = .26;
            player.invincible = .4;
            autoWalk = false;
            audio.sfx('dodge');
            fx(player.x, player.y, 'dash');
            updateDashHUD();
        }
        if (name === 'skill' && state.growth.skillCD <= 0 && !player.climbing && !player.lift && player.hitT <= 0 && player.dodgeT <= 0) {
            player.plunge = null; cancelCharge();
            const P = window.DREAM_PROGRESS, spec = P.cast(state,player);
            if (!spec) return;
            cooldowns.skill = state.growth.skillCD;
            player.pendingStrike = null; player.attackLength = .55; player.attackT = .55;
            player.attackFacing = player.facing; player.invincible = .3; autoWalk = false;
            DREAM_BODY.begin(player, spec.id === 'control' || spec.id === 'guard' ? spec.id : spec.master ? 'attack3' : 'attack');
            const skillFeedback=DREAM_COMBAT.profile(state,'skill-'+spec.id);
            audio.skillCast(skillFeedback);
            if (spec.key ? !state.growth.cast.includes(spec.key) : state.flags.shortStart && !state.flags.skillUsed) { // the first time gets its moment
                if (spec.key) state.growth.cast.push(spec.key);
                slowMotion(.5, .35);
                rpg.gainResonance(30);
                moments.callName(spec.name, spec.color, player.facing);
            } else say(spec.name + '!', 1.5);
            if (spec.id === 'guard') fx(player.x, player.y, 'skill-guard', { feedback: skillFeedback, follow: true });
            else if (spec.id !== 'control') fx(player.x, player.y - (state.active === 'ari' ? 60 : 0), 'skill-attack', { feedback: skillFeedback, range: spec.range });
            startCast(spec, spec.push ? DREAM_COMBAT.withWeight(skillFeedback, skillFeedback.tier, { push: spec.push, draw: false }) : skillFeedback, rpg.stats().skill);
            state.flags.skillUsed = true;
            save();updateHUD();
        }
        if (name === 'heal') return heal();
        if (name === 'growth') return growthUI.open();
        if (name === 'pets')return rpg.pets();
        if (name === 'wardrobe')
            rpg.details();
    }
    function interact() {
        if (mode !== 'play' || !interaction)
            return;
        autoWalk = false;
        if (interaction.type === 'w2') { world2.interact(interaction.object); return; }
        if (interaction.type === 'device') {
            remaster.interact(interaction.device);
            return;
        }
        if (interaction.type === 'portal') {
            world.travel(interaction.exit);
            return;
        }
        rpg.handleInteraction(interaction);
    }
    // 해변으로 · 항구로 · 마을로
    function toward(name) {
        const end = (name.charCodeAt(name.length - 1) - 0xac00) % 28;
        return name + (end > 0 && end !== 8 ? '으로' : '로');
    }
    function updateInteraction() {
        const nearbyExit = world.nearestExit();
        // The harbor camp overlaps the departure portal's interaction radius.
        const departure = state.map === 2 && nearbyExit?.to === 10 && world.gateOpen(nearbyExit.gate);
        const near = rpg.nearest(), goal = journey?.target()?.id || 'none'; // the place the patrol is on its way to comes before the lift it stands by
        interaction = departure ? { type: 'portal', dest: 10, exit: nearbyExit, label: '몽글 오븐 마을로 출항하기' } : world2?.nearest() || (goal === near?.obj?.id ? near : remaster.onLift()) || near || remaster.nearest();
        if (!interaction) {
            const ex = nearbyExit;
            if (ex)
                interaction = { type: 'portal', dest: ex.to, exit: ex, label: toward(C.maps[ex.to].name) + ' 가기' + (!world.gateOpen(ex.gate) ? ' · 단서 필요' : '') };
        }
        show('interactHint', !!interaction && player.attackT <= 0 && !player.chargeHeld && player.dodgeT <= 0 && !texts.some(t => t.stay) && !moments.band); // it would lie over the place's name
        if (interaction)
            $('interactText').textContent = interaction.label || '이야기하기';
    }
    function navigate() {
        if (mode !== 'play')
            return;
        if (!state.flags.metLumen) {
            journal('missions');
            return;
        }
        autoWalk = !autoWalk;
        if (autoWalk)
            toast('꿈나침반을 따라 이동해요. 전투와 조작을 하면 멈춰요.', 2.5);
    }
    function navigationDirection() {
        const goal = journey?.target();
        if (!goal) { autoWalk = false; return 0; }
        let target = goal.x, targetY = goal.y ?? GROUND;
        if (goal.map !== state.map) {
            const exit = world.route(goal.map);
            if (!exit) { autoWalk = false; toast('수첩에서 열리지 않은 길의 단서를 확인해요.'); return 0; }
            target = exit.x; targetY = exit.y ?? GROUND;
        } else if (goal.kind === 'enemy' && Math.abs(target-player.x)<200 && Math.abs(targetY-player.y)<100) {
            autoWalk=false; say('여기부터는 함께 정화하자!',2); return 0;
        }
        const routePoint = remaster.routePoint({ x: target, y: targetY });
        autoClimb = routePoint.climb;
        target = routePoint.x;
        if (autoClimb)
            return 0;
        if (Math.abs(target - player.x) < 35 && Math.abs(targetY - player.y) < 75) {
            autoWalk = false;
            if (interaction?.type === 'portal')
                interact();
            return 0;
        }
        return Math.sign(target - player.x);
    }
    function approach(value, target, amount) {
        return value < target ? Math.min(target, value + amount) : Math.max(target, value - amount);
    }
    function stepBody(body, dt) {
        const oldY = body.y;
        body.x = clamp(body.x + (body.vx + (body.recoilV || 0)) * dt, 65, currentMap().width - 65);
        body.vy += 1950 * dt;
        body.y += body.vy * dt;
        let floor = GROUND;
        body.groundY = GROUND;
        for (const p of currentMap().platforms) {
            if (body.x > p.x - 12 && body.x < p.x + p.w + 12) {
                if (body.y <= p.y + 5)
                    body.groundY = Math.min(body.groundY, p.y);
                if (oldY <= p.y + 4 && body.y >= p.y && body.vy >= 0)
                    floor = Math.min(floor, p.y);
            }
        }
        body.grounded = false;
        if (body.y >= floor && body.vy >= 0) {
            if (body.vy > 200) {
                body.landSquash = .18;
                if (body === player && !player.plunge) {
                    const far = body.vy > 1000; // more than one floor
                    fx(body.x, floor, 'dust', { count: far ? 14 : 8 }); audio.sfx('land');
                    if (far) DREAM_BODY.kick(clock, 'land');
                }
            }
            body.y = floor;
            body.vy = 0;
            body.grounded = true;
            body.groundY = floor;
        }
    }
    function updateCompanion(dt) {
        const targetX = player.x - player.facing * 98, dx = targetX - companion.x;
        let speed = clamp(dx * 4.6, -405, 405);
        if (Math.abs(dx) < 14)
            speed = 0;
        companion.vx = approach(companion.vx || 0, speed, dt * 1900);
        if (Math.abs(companion.vx) > 35)
            companion.facing = Math.sign(companion.vx);
        if (companion.jumpDelay > 0) {
            companion.jumpDelay -= dt;
            if (companion.jumpDelay <= 0 && companion.grounded)
                companion.vy = -820;
        }
        if (companion.grounded && Math.abs(dx) > 70 && player.y < companion.y - 70)
            companion.vy = -820;
        stepBody(companion, dt);
        companion.landSquash = Math.max(0, (companion.landSquash || 0) - dt);
    }
    function updateGrowthPet(dt) {
        const activePet=DREAM_PETS.active(state);if(!activePet)return;
        const map=currentMap();
        const support=map.platforms.find(v=>Math.abs(v.y-player.y)<6&&player.x>=v.x&&player.x<=v.x+v.w);
        const landed=player.grounded&&!player.climbing&&!player.lift&&(support||Math.abs(player.y-GROUND)<6);
        // Wait below ladders/lifts; never recall to an airborne player and fall in a loop.
        if(player.climbing||player.lift)pet.rejoinPending=true;
        pet.recall=Math.max(0,(pet.recall||0)-dt);
        pet.happy=Math.max(0,(pet.happy||0)-dt);
        const desired=player.x-player.facing*90;
        const landingX=support?clamp(desired,support.x+Math.min(22,support.w/2),support.x+support.w-Math.min(22,support.w/2)):clamp(desired,65,map.width-65);
        if(landed&&(pet.rejoinPending||Math.abs(player.x-pet.x)>610||Math.abs(player.y-pet.y)>185)){
            pet.x=landingX;pet.y=player.y;pet.vx=0;pet.vy=0;pet.grounded=true;
            pet.groundY=player.y;pet.recall=.28;pet.rejoinPending=false;
        }
        const gap=player.x-pet.x;
        let dx=Math.abs(gap)>108?gap-Math.sign(gap)*90:0;
        if(pet.rejoinPending||player.climbing||player.lift)dx=0;
        pet.vx=approach(pet.vx||0,Math.abs(dx)>18?clamp(dx*3.8,-385,385):0,dt*1450);
        // Keep a waiting companion inside the same ledge, including its stopping distance.
        if(landed&&support&&Math.abs(pet.y-player.y)<6){
            const next=pet.x+pet.vx*dt;
            if(next<support.x+12||next>support.x+support.w-12)pet.vx=0;
        }
        if(Math.abs(pet.vx)>25)pet.facing=Math.sign(pet.vx);
        if(!pet.rejoinPending&&!player.climbing&&pet.grounded&&player.y<pet.y-55&&Math.abs(dx)>28)pet.vy=-660;
        const previousX=pet.x,wasGrounded=pet.grounded;
        stepBody(pet,dt);
        DREAM_PET_MOTION.tick(pet,activePet,dt,Math.abs(pet.x-previousX),wasGrounded);
        pet.landSquash=Math.max(0,(pet.landSquash||0)-dt);
    }
    function updatePlayer(dt) {
        window.DREAM_PROGRESS.tick(state,player,dt);
        Object.keys(cooldowns).forEach(k => cooldowns[k] = k === 'skill' ? state.growth.skillCD : Math.max(0, cooldowns[k] - dt));
        for (const k of ['invincible', 'attackT', 'dodgeT', 'comboT', 'jumpBuffer', 'landSquash', 'attackBuffer', 'hitT', 'climbDetachT', 'airJumpT', 'plungeLandT', 'counterT'])
            player[k] = Math.max(0, player[k] - dt);
        autoClimb = 0;
        let dir = moveAxis();
        if (dir)
            autoWalk = false;
        else if (autoWalk)
            dir = navigationDirection();
        player.moveAxis = dir;
        if (dir && !player.pendingStrike && player.dodgeT <= 0)
            player.facing = Math.sign(dir);
        const speed = 345 * (1 + rpg.stats().speed);
        const CH = DREAM_COMBAT.charge;
        if (player.chargeHeld && cooldowns.attack <= 0 && player.dodgeT <= 0 && player.hitT <= 0) {
            const before = player.chargeT;
            player.chargeT = Math.min(1.25, player.chargeT + dt);
            if (before < CH.one && player.chargeT >= CH.one) { fx(player.x + player.facing * 34, player.y - 92, 'glint', { follow: true }); audio.sfx('charge'); }
            if (player.chargeT >= CH.two && !player.chargeReady) {
                player.chargeReady = true;
                audio.sfx('chargeReady');
                spark(player.x, player.y - 75, 12, '#fff0af', 80);
            }
        }
        let target = dir * speed;
        if (player.plunge) target *= .45;
        if (player.chargeHeld && player.chargeT > .15 && player.grounded) target = 0;
        if (player.attackT > 0 && player.grounded)
            target *= .68;
        if (player.hitT > 0)
            target *= .25;
        player.recoilV = approach(player.recoilV, 0, dt * 1250);
        player.vx = player.dodgeT > 0 ? dashVelocity(player.dodgeT, player.dodgeFacing)
            : approach(player.vx, target, dt * (dir ? (player.grounded ? (player.vx * dir < 0 ? 3600 : 2400) : 1450) : player.grounded ? 3200 : 1200));
        for (const t of player.trail) t.life -= dt;
        player.trail = player.trail.filter(t => t.life > 0);
        if (player.dodgeT > 0 && !settings.reducedMotion && (player.trailT -= dt) <= 0) {
            player.trailT = .05;
            player.trail = [...player.trail, { x: player.x, y: player.y, face: player.dodgeFacing, phase: 1 - player.dodgeT / .26, life: .18, max: .18 }].slice(-3);
        }
        if (player.grounded) {
            player.coyote = .11;
            AIR.reset(player);
        }
        else
            player.coyote -= dt;
        if (player.jumpBuffer > 0) {
            const doughBoost=window.DREAM_W2_ROUTES?.jumpBoost(state,player);
            const jump = AIR.jump(player);
            if(jump==='ground'&&doughBoost)player.vy=-1050;
            if (jump) {
                companion.jumpDelay = .14;
                audio.sfx(jump === 'air' ? 'doubleJump' : 'jump');
                fx(player.x, player.y, 'jump', { stage: jump === 'air' ? 2 : 1 });
                state.flags.jumped = true;
            }
        }
        const climbDir = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0) || controls?.climbAxis() || autoClimb;
        const oldY = player.y;
        AIR.fall(player, dt);
        if (player.dodgeT > 0 && !player.plunge && player.vy > 0) player.vy = -1950 * dt; // a dash runs level: cancel this step's gravity
        if (player.plunge || !remaster.climb(dt, climbDir))
            stepBody(player, dt);
        resolvePlunge(oldY);
        if (mode !== 'play') return;
        if (player.grounded || player.climbing || player.lift) AIR.reset(player);
        if (autoWalk && player.grounded && Math.abs(player.vx) > 30 && player.y < GROUND - 100 && !currentMap().platforms.some(v => v.y === player.y && player.x + player.facing * 65 > v.x && player.x + player.facing * 65 < v.x + v.w))
            player.jumpBuffer = .16;
        strike(dt);
        updateCasts(dt);
        if (mode !== 'play')
            return;
        inviteSkill();
        if (player.attackBuffer > 0) attack();
        teach();
        if (state.map === 4 && !state.flags.bossIntroduced && player.x > 580) {
            state.flags.bossIntroduced = true;
            if (meetBoss('잊어둔 걱정이 모인')) owe('bossIntro');
            save();
        }
        if (state.map === 19 && !state.flags.bossTwoMet && meetBoss('감춰둔 걱정이 부푼', 700)) {
            state.flags.bossTwoMet = true;
            save();
        }
        const item = currentMap().memory;
        if (item && !state.memories.includes(item.id) && Math.hypot(player.x - item.x, player.y - 65 - item.y) < 76)
            memory(item.id);
        updateGrowthPet(dt);
        updateCamera(dt);
    }
    // A great worry is seen once before it is met. Everything else stands still for it.
    function meetBoss(small, within = Infinity) {
        const boss = enemies.find(e => isBossFoe(e) && !e.dead);
        if (!boss || Math.abs(boss.x - player.x) > within) return false;
        clearToasts();
        moments.interrupt(true); // the name of the great worry is enough
        player.vx = 0;
        player.facing = Math.sign(boss.x - player.x) || 1;
        setMode('scene');
        moments.entrance(boss, { name: C.creatures[boss.type].name, small, done: () => { setMode('play'); player.invincible = 1.4; updateHUD(); } });
        return true;
    }
    function advanceEnemyAttack(e, distance) {
        const next = e.x + distance, gap = 23 + enemyRadius(e);
        // Sweep the short rush segment so a low frame rate cannot carry a foe through the hero.
        if (player.dodgeT <= 0 && !player.climbing && Math.abs(player.y - e.y) < 110) {
            const side = Math.sign(player.x - e.x);
            if (side && distance * side > 0 && Math.abs(player.x - e.x) >= gap && (player.x - next) * side < gap) {
                e.x = player.x - side * gap;
                return;
            }
        }
        e.x = next;
    }
    function dashVelocity(remaining, facing) {
        const phase = clamp(1 - remaining / .26, 0, 1);
        return facing * (240 + 140 * phase + 650 * Math.sin(Math.PI * phase));
    }
    function updateTideBell(e, dt) {
        const floor = e.floorY ?? GROUND, dx = player.x - e.x;
        e.y = floor;
        e.timer -= dt;
        if (e.action) {
            e.actionT -= dt;
            if (e.actionT <= 0) {
                if (e.action === 'strike') { e.action = 'recover'; e.actionT = 1.15; }
                else { e.action = null; e.timer = 1.3; }
            }
            return;
        }
        if (e.windup > 0) {
            e.windup -= dt;
            if (e.windup <= 0) {
                e.action = 'strike'; e.actionT = .38;
                waves.push({x:e.x+e.attackFace*60,y:floor-53,vx:e.attackFace*205,life:1.65,r:19,damage:1,kind:'tideBubble',hit:false});
                audio.sfx('claw',e);
            }
            return;
        }
        if (Math.abs(player.y-floor)<110 && !player.climbing && Math.abs(dx)<350 && e.timer<=0) {
            e.attackFace = Math.sign(dx) || e.face;
            e.face = e.attackFace;
            e.windup = 1.05;
        }
        else e.x = approach(e.x,e.home+Math.sin(e.elapsed*.65)*28,22*dt);
    }
    function updateEnemy(e, dt) {
        if (e.boundT > 0 && !e.dead && (e.boundT -= dt) <= 0) unbind(e);
        if(e.growthSlow>0){e.growthSlow=Math.max(0,e.growthSlow-dt);dt*=e.type==='boss'?.85:.6;}
        e.elapsed += dt;
        if (e.knockV) {
            e.x += e.knockV * dt;
            e.knockV *= Math.exp(-10 * dt);
        }
        e.hurt = Math.max(0, e.hurt - dt);
        e.stun = Math.max(0, e.stun - dt);
        if (e.dead) {
            if (canRespawnEnemy(e)) {
                e.respawn = (e.respawn ?? 28) - dt;
                if (e.respawn <= 0 && Math.abs(e.home - player.x) > 700 && Math.abs(e.x - player.x) > 700 && (e.home < view().left - 60 || e.home > view().right + 60)) {
                    e.dead = false;
                    delete e.purification;
                    e.fade=0;
                    e.hp = e.max;
                    e.x = e.home;
                    e.y = e.floorY;
                    e.action = null;
                    e.windup = 0;
                    e.respawn = 28;
                    e.airFall = false;
                    e.fallVy = 0;
                    e.boundT = 0;
                }
            }
            return;
        }
        if (window.DREAM_MOTION.falling(e, dt)) return;
        // Nobody opens an attack from outside the picture: 0.4 s in sight first.
        const v = view();
        e.seenT = e.x > v.left && e.x < v.right && e.y > v.top && e.y - 80 < v.bottom ? (e.seenT || 0) + dt : 0;
        if (e.seenT < .4) { e.timer = Math.max(e.timer, dt + .01); if (e.phase === 'rest') e.phaseT = Math.max(e.phaseT, dt + .01); }
        if ((e.stun > 0 || e.boundT > 0) && !isBossFoe(e))
            return;
        const c = C.creatures[e.type], dx = player.x - e.x;
        if (e.windup > 0 || e.action === 'strike')
            e.face = e.attackFace || e.face;
        else if (e.type === 'boss' && e.phase !== 'rest')
            e.face = e.zone?.face || e.face;
        else if (Math.abs(dx) > 12)
            e.face = Math.sign(dx);
        if (window.DREAM_BOSS?.is(e)) {
            if(e.type==='boss'&&!state.flags.bossIntroduced)return;
            return DREAM_BOSS.update(e,dt,{player,waves,width:currentMap().width,damage,ring,say,sound:(name,more)=>audio.sfx(name,/^boss(Inhale|StompWarn|Leap)$/.test(name)?null:e,more)});
        }
        if (C.regionCreatures?.[e.variant]) return window.updateDreamRegionEnemy(e,dt,{player,waves,advance:advanceEnemyAttack,damage,sound:name=>audio.sfx(name,e)});
        if (e.variant === 'tideBell') return updateTideBell(e, dt);
        const floor = e.floorY ?? GROUND, sameLevel = Math.abs(player.y - floor) < 150 && !player.climbing;
        if (e.id === 'sand1' && !state.flags.firstMemory && Math.abs(dx) > 240) e.timer = 3.5; // the very first one waits until it is met
        e.timer -= dt;
        if (e.action === 'strike') {
            e.actionT -= dt;
            const progress = 1 - e.actionT / e.actionLength;
            if (e.type === 'sand') {
                e.y = floor - Math.sin(progress * Math.PI) * 35;
                advanceEnemyAttack(e, e.attackFace * 360 * dt);
            }
            if (e.type === 'crab') {
                e.y = floor - Math.sin(progress * Math.PI) * 150;
                advanceEnemyAttack(e, e.attackFace * 270 * dt);
            }
            if (e.type === 'box')
                e.y = floor - Math.sin(progress * Math.PI) * 17;
            if (!e.didHit && e.type !== 'box' && Math.abs(player.x - e.x) < 75 && Math.abs(player.y - e.y) < 110) {
                damage(1, e.x);
                e.didHit = true;
                // A body rush stops at contact; it cannot keep travelling through the hero.
                if (e.type === 'sand')
                    e.actionT = 0;
            }
            if (e.actionT <= 0) {
                e.action = 'recover';
                e.actionT = .85;
                e.y = floor;
                e.timer = 1.5;
            }
            return;
        }
        if (e.action === 'recover') {
            e.actionT -= dt;
            if (e.actionT <= 0)
                e.action = null;
            return;
        }
        if (e.windup > 0) {
            e.windup -= dt;
            if (e.windup <= 0) {
                e.action = 'strike';
                e.actionLength = e.type === 'crab' ? .65 : .48;
                e.actionT = e.actionLength;
                e.didHit = false;
                if (e.type === 'box') {
                    for (const vy of [-95, 15, 115])
                        waves.push({ x: e.x + e.attackFace * 40, y: floor - 68, vx: e.attackFace * 330, vy, life: 1.65, r: 13, hit: false, kind: 'button' });
                    audio.sfx('rattle',e);
                }
                else
                    audio.sfx(e.type === 'sand' ? 'sandRush' : 'claw',e);
            }
            return;
        }
        e.y = floor;
        const range = e.type === 'box' ? 430 : 240;
        if (sameLevel && Math.abs(dx) < range && e.timer <= 0) {
            e.windup = e.type === 'box' ? .9 : .7;
            e.attackFace = e.face;
            return;
        }
        if (sameLevel && Math.abs(dx) < 500 && Math.abs(dx) > 160)
            e.x += e.face * c.speed * 1.25 * dt;
        else if (!sameLevel || Math.abs(dx) > 500)
            e.x = approach(e.x, e.home + Math.sin(e.elapsed * .6) * 64, c.speed * dt);
    }
    function enemyBounds(e) {
        const radius = enemyRadius(e), floor = e.floorY ?? GROUND;
        const terrace = currentMap().platforms.find(p => p.y === floor && e.home >= p.x && e.home <= p.x + p.w);
        return terrace ? [terrace.x + radius, terrace.x + terrace.w - radius] : [radius + 40, currentMap().width - radius - 40];
    }
    function boundEnemy(e) {
        const [lo, hi] = enemyBounds(e);
        const before = e.x;
        e.x = clamp(e.x, lo, hi);
        if (before !== e.x)
            e.knockV = 0;
    }
    function separateBodies() {
        const living = enemies.filter(e => !e.dead);
        // Soft enemy spacing keeps a group readable without affecting airborne attacks.
        for (let pass = 0; pass < 3; pass++) {
            for (let i = 0; i < living.length; i++) {
                const a = living[i];
                for (let j = i + 1; j < living.length; j++) {
                    const b = living[j];
                    if (Math.abs(a.y - b.y) > 45 || Math.abs(a.floorY - b.floorY) > 5)
                        continue;
                    const dx = b.x - a.x, gap = (enemyRadius(a) + enemyRadius(b)) * .78;
                    if (Math.abs(dx) < gap) {
                        const dir = Math.sign(dx) || (a.home <= b.home ? 1 : -1), push = (gap - Math.abs(dx)) * .5;
                        a.x -= dir * push;
                        b.x += dir * push;
                        boundEnemy(a);
                        boundEnemy(b);
                    }
                }
            }
            if (player.dodgeT > 0 || player.plunge || player.climbing || player.lift)
                continue;
            for (const e of living) {
                if (Math.abs(player.y - e.y) > 64)
                    continue;
                const dx = player.x - e.x, gap = 23 + enemyRadius(e);
                if (Math.abs(dx) >= gap)
                    continue;
                const dir = Math.sign(dx) || -player.facing, push = gap - Math.abs(dx);
                const oldEnemyX = e.x;
                e.x -= dir * push * .2;
                boundEnemy(e);
                const remaining = push - Math.abs(e.x - oldEnemyX);
                let lo = 65, hi = currentMap().width - 65;
                if (player.grounded && player.y < GROUND - 5) {
                    const terrace = currentMap().platforms.find(p => Math.abs(p.y - player.y) < 5 && player.x >= p.x - 12 && player.x <= p.x + p.w + 12);
                    if (terrace) { lo = terrace.x + 4; hi = terrace.x + terrace.w - 4; }
                }
                const oldPlayerX = player.x;
                player.x = clamp(player.x + dir * remaining, lo, hi);
                // At a wall/ledge, the monster yields the rest instead of pushing the hero off.
                e.x -= dir * Math.max(0, remaining - Math.abs(player.x - oldPlayerX));
                boundEnemy(e);
                if (player.vx * dir < 0)
                    player.vx = 0;
            }
        }
    }
    function animateMovement(dt, oldX) {
        const distance = Math.abs(player.x - oldX);
        const speed = player.grounded && !player.climbing && player.dodgeT <= 0 ? Math.min(distance / dt, Math.abs(player.vx)) : 0;
        player.motionSpeed = speed;
        player.lean = approach(player.lean, clamp((player.grounded ? Math.sign(player.vx) * speed : player.vx) / 400, -1, 1), dt * 6);
        player.walkTime += speed * dt / 220 * Math.PI * 2;
        player.walkBlend = approach(player.walkBlend, Math.min(1, speed / 280), dt * 9);
        player.stepDistance += speed * dt;
        if (player.stepDistance > 78 && speed > 150) {
            player.stepDistance %= 78;
            spark(player.x - player.facing * 14, player.y, 3, '#f5deca', 34);
            audio.sfx('step');
        }
    }
    function updateDashHUD() {
        const remaining = Math.max(0, cooldowns.dodge), ready = remaining <= 0;
        const button = $('dodgeControl');
        button.setAttribute('aria-label', `대시 · ${ready ? '준비 완료' : (Math.ceil(remaining * 10) / 10).toFixed(1) + '초 후 사용 가능'} · D 또는 같은 방향키 두 번`);
    }
    function updateHUD() {
        if (!state)
            return;
        const qi = activeQuest();
        if (lastQuest >= 0 && lastQuest !== qi && mode === 'play') { // the last light has to land first
            const old = C.quests[lastQuest], wait = Math.max(0, countHold);
            panel.done(old.name, old.goal, wait);
            moments.questDone(old.name, wait);
        }
        if (mode === 'play' || lastQuest < 0) lastQuest = qi;
        const q = C.quests[qi < 0 ? C.quests.length - 1 : qi];
        $('hearts').setAttribute('aria-label', `마음 체력 ${state.hp} / ${maxHP()}`);
        const growthInfo=window.DREAM_PROGRESS.info(state), equippedSkill=window.DREAM_PROGRESS.skill(state);
        const xp = moments.progressShown({ level: level(), fill: Math.min(1, growthInfo.current / growthInfo.total) });
        if (xp.fill !== xpFill) {
            $('xpFill').style.transition = xp.fill < xpFill ? 'none' : '';
            $('xpFill').style.width = (xpFill = xp.fill) * 100 + '%';
        }
        $('levelText').querySelector('b').textContent = xp.level;
        $('levelText').title='기술 · 남은 포인트 '+growthInfo.available;
        $('levelText').classList.toggle('has-points',growthInfo.available>0);
        $('levelText').setAttribute('aria-label','캐릭터 · 레벨 '+level()+' · 남은 기술 포인트 '+growthInfo.available);
        $('skillControl').querySelector('b').textContent=equippedSkill.name;
        $('burstControl').setAttribute('aria-label', '공명 정화 · ' + Math.round(state.rpg.resonance) + '%');
        $('skillControl').classList.toggle('untried', !!untriedSkill());
        $('lightCount').textContent = moments.lightShown(state.light);
        $('snackCount').textContent = Object.keys(C.items).filter(id=>C.items[id].type==='supply').reduce((total,id)=>total+rpg.own(id),0);
        
        const bridge = qi < 0 ? C.chapterBridge?.next(state) : null;
        let now = qi >= 0 ? { title: q.name, n: questCount(qi), goal: q.goal } : { title: '순찰 완료—! 반짝 기억 찾기', n: state.memories.length, goal: C.memories.length };
        if (qi < 0 && state.flags.completed) {
            const steps = C.chapterBridge?.steps || [];
            now = { title: bridge ? '다음 밤을 준비하는 마음' : state.flags.ovenRouteReady ? '몽글 항로 · 출항 준비 완료' : '순찰 완료—!', n: steps.filter(step => state.flags[step.flag]).length, goal: steps.length };
        }
        now = world2?.hud() || now;
        now = journey?.update(now) || now;
        if (countHold <= 0) panel.quest(now); // the number waits for the light
        show('rewardDot', C.quests.some((_, i) => questComplete(i) && !state.claimed.includes(i)));
        for (const [id, key, duration] of [['skillControl', 'skill', equippedSkill.cooldown]]) {
            $(id).setAttribute('aria-label', $(id).querySelector('b').textContent + (cooldowns[key] > .1 ? ' · ' + Math.ceil(cooldowns[key]) + '초 남음' : ''));
        }
        updateDashHUD();
        const air = !player.grounded && !player.climbing && !player.lift;
        $('attackControl').querySelector('b').textContent = player.plunge ? '찍는 중' : air ? '내려찍기' : player.chargeReady ? '놓기!' : player.chargeHeld && player.chargeT > .15 ? '모으기' : '정화';
        $('attackControl').setAttribute('aria-label', air ? '공중 내려찍기 · 아래쪽 어둑이 공격' : '정화 · 짧게 기본 공격, 길게 모아 강한 공격');
        $('jumpControl').querySelector('b').textContent = air && !player.airJumpUsed && !player.plunge ? '2단 점프' : '점프';
        $('jumpControl').setAttribute('aria-label', player.plunge ? '내려찍는 중 · 착지 후 점프' : air ? (player.airJumpUsed ? '공중 점프 사용 완료 · 착지하면 회복' : '이단 점프 가능') : '점프 · 공중에서 한 번 더 누르면 이단 점프');
        const boss = enemies.find(e => (window.DREAM_BOSS?.is(e)||e.type==='boss') && !e.dead);
        show('bossHud', !!boss && !['scene', 'dialogue'].includes(mode) && (state.map===19&&state.flags.bossTwoMet || state.map===4&&state.flags.bossIntroduced));
        if (boss) {
            const name = (C.regionCreatures?.[boss.variant] || C.creatures[boss.type]).name, step = (boss.bossStage || 1) - 1;
            $('bossHud').querySelector('b').textContent = name;
            $('bossMood').textContent = DREAM_BOSS.names(boss)[step];
            $('bossHud').querySelector('.bb').setAttribute('aria-label', `${name} · ${step + 1}/3 단계 · 남은 걱정 ${Math.ceil(boss.hp / boss.max * 100)}%`);
        }
    }
    function tick(dt) {
        clock += dt;
        moments.tick(dt, mode);
        if (countHold > 0) countHold -= dt;
        if (mode === 'play' && slowT > 0 && hitstop <= 0) { slowT -= dt; dt *= slowRate; }
        if(mode==='modal'){
            audio.update(dt);
            if(modalKind==='cook')rpg.update(dt);
            tickToast(dt);
            return;
        }
        if (mode === 'dialogue') {
            conversation.update(dt); updateCamera(dt);
            if (player) { // a blow already on its way is seen through to its end while they talk
                for (const k of ['attackT', 'dodgeT', 'hitT', 'landSquash', 'plungeLandT']) player[k] = Math.max(0, player[k] - dt);
                DREAM_BODY.tick(player, enemies, dt);
            }
        }
        if(mode==='play'||mode==='dialogue')for(const e of enemies)window.DREAM_PURIFICATION.tick(e,dt);
        if (['play', 'scene', 'dialogue'].includes(mode)) { // effects never wait for a scene or a talk to end
            for (const v of impacts) {
                v.life -= dt;
                if (v.follow) { v.x = player.x; v.y = player.y + v.dy; }
            }
            impacts = impacts.filter(v => v.life > 0);
        }
        audio.update(dt);
        rpg.update(dt);
        world.update();
        remaster.update(dt);
        tickToast(dt);
        if (mode === 'play' && state.story && (storyT -= dt) <= 0)
            startDialogue(state.story, OWED[state.story]);
        if (mode === 'play') {
            state.time += dt;
            transition = Math.max(0, transition - dt);
            if (hitstop > 0) {
                hitstop -= dt;
                return;
            }
            const oldPlayerX = player.x;
            world2?.sync();
            window.DREAM_W2_ROUTES?.carry(state,player,dt);
            updatePlayer(dt);
            DREAM_BODY.tick(player, enemies, dt);
            world2?.tick(dt);
            if (mode === 'play') {
                for (const e of enemies) {
                    const oldEnemyX = e.x;
                    updateEnemy(e, dt);
                    boundEnemy(e);
                    window.DREAM_MOTION.track(e, dt, oldEnemyX);
                    if (mode !== 'play')
                        break;
                }
            }
            if (mode === 'play') {
                separateBodies();
                animateMovement(dt, oldPlayerX);
                for (const w of waves) {
                    w.x += w.vx * dt;
                    w.y += (w.vy || 0) * dt;
                    if (w.gravity)
                        w.vy += (typeof w.gravity === 'number' ? w.gravity : 600) * dt;
                    w.life -= dt;
                    if (!w.hit && Math.abs(player.x - w.x) < 42 && Math.abs(player.y - 55 - w.y) < 65) {
                        damage(w.damage ?? 1.5, w.x - Math.sign(w.vx) * 10);
                        w.hit = true;
                        if (w.kind === 'tideBubble' || w.kind === 'region') {
                            w.life = 0;
                            ring(w.x,w.y,38,'#bceee5');
                        }
                    }
                }
                waves = waves.filter(w => w.life > 0 && w.x > 0 && w.x < currentMap().width);
                updateInteraction();
            }
            saveTime += dt;
            if (saveTime > 4) {
                saveTime = 0;
                save();
            }
            uiTime += dt;
            if (uiTime > .1) {
                updateHUD();
                uiTime = 0;
            }
        }
        if (mode === 'play' || mode === 'dialogue') {
            for (const p of particles) {
                p.life -= dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vy += 160 * dt;
            }
            particles = particles.filter(p => p.life > 0);
            for (const t of texts) {
                t.life -= dt;
                if (!t.stay && !t.foe) t.y -= dt * 45;
            }
            texts = texts.filter(t => t.life > 0);
            for (const r of rings)
                r.life -= dt;
            rings = rings.filter(r => r.life > 0);
        }
    }
    // A place whose pictures are not here yet: hold everything and say so.
    function waitForArt() {
        const place = mode === 'dialogue' && dialogueKey.startsWith('w2') ? 11 : state?.map, part = mode === 'title' ? 1 : art.ready(place), on = part < 1;
        if (on !== artWaiting) { artWaiting = on; clearControls(); show('artWait', on); $('artPlace').textContent = C.maps[place]?.name || ''; }
        if (on) $('artBar').style.width = part * 100 + '%';
        return on;
    }
    function loop(time) {
        requestAnimationFrame(loop); // first, so one bad frame never stops the game
        const gap = time - lastTime, dt = Math.min(.04, gap / 1000 || .016);
        lastTime = time;
        if (orientationBlocked || waitForArt()) return;
        watchFrames(gap);
        tick(dt);
        panel.frame(dt);
        if (mode === 'title') titleScene.update(dt);
        window.DREAM_WINDOWS.update(dt, { mode, lite: lite(), still: settings.reducedMotion || matchMedia('(prefers-reduced-motion:reduce)').matches });
        if(mode!=='title'&&mode!=='opening'&&mode!=='ending'&&!(mode==='dialogue'&&conversation.covers())&&(mode!=='modal'||!window.DREAM_WINDOWS.covers()&&(menuBackdropDirty||lastDrawMode!==mode))){
            try {
                renderer.draw({ state, player, enemies, particles, texts, waves, rings, camera, cameraY, view: view(), clock, companion, pet, mode, transition, settings, rpgInfo: rpg.view(), impacts, gateOpen: world.gateOpen, scene: wide ? window.dreamScene(currentMap().id, images) : null, lite: lite(), hud, intro: moments.intro, said: panel.says, card: panel.card, got: panel.got, hurtT: panel.hurt, rival: mode === 'play' && !moments.intro ? rival() : null, asking: asking() && interaction?.type === 'portal', spoken: asking() ? interaction : null,
                    way: mode === 'play' && !moments.band && !moments.intro && !asking() && !rival() && panel.quiet > 2.5 ? journey.step() : null });
            } catch (error) {
                for (let i = 0; i < 40; i++) renderer.ctx.restore(); // back to the bottom of the pile
                throw error;
            }
            menuBackdropDirty=false;lastDrawMode=mode;
        }
    }
    const keyMap = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyA: 'attack', KeyJ: 'attack', Space: 'jump' };
    addEventListener('keydown', e => {
        if (/^(Tab|Arrow)/.test(e.code)) $('stage').classList.toggle('keys', mode !== 'play'); // shows where the keys are
        if (orientationBlocked || artWaiting || e.ctrlKey || e.metaKey || e.altKey) return;
        if (mode === 'scene') { e.preventDefault(); if (!e.repeat) moments.skip(); return; }
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) && !['Escape', 'Tab'].includes(e.code))
            return;
        const dialogueControl = mode === 'dialogue' && e.target.closest('button') && e.target.id !== 'dialogueNext';
        if ((mode === 'play' || mode === 'dialogue') && ['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code) && !(e.code === 'Space' && dialogueControl))
            e.preventDefault();
        if (e.code === 'Tab' && (mode === 'modal' || mode === 'dialogue')) {
            const root = mode === 'modal' ? $('modal') : $('dialogue'), items = [...root.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)')].filter(x => x.offsetParent !== null), first = items[0], last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last?.focus();
            }
            else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first?.focus();
            }
            return;
        }
        if (mode === 'dialogue') {
            if (['Enter','Space'].includes(e.code) && e.target.closest('button') && e.target.id !== 'dialogueNext') return;
            if (['Enter', 'Space', 'KeyE'].includes(e.code) && !e.repeat) {
                e.preventDefault();
                nextDialogue();
            }
            return;
        }
        if (mode === 'ending') { if (!e.repeat && ending.hurry()) e.preventDefault(); return; }
        if (mode === 'modal') {
            if (e.repeat && e.code === 'Enter') return e.preventDefault(); // a held key would buy again and again
            if (rpg.key(e) || window.DREAM_WINDOWS.key(e))
                return;
            if (modalKind === 'fail') {
                if (e.code === 'KeyR')
                    retry();
                return;
            }
            if (e.code === 'Escape' && window.DREAM_WINDOWS.back()) return;
            if (e.code === 'Escape' || (e.code === 'KeyN' && modalKind === 'journal') || (['KeyW','KeyI'].includes(e.code) && modalKind === 'bag') || (e.code === 'KeyP' && ['pets','petChoice','petHatch'].includes(modalKind)) || (e.code === 'KeyU' && modalKind === 'growth') || (e.code === 'KeyC' && ['wardrobe', 'characterDetail'].includes(modalKind)))
                closeModal();
            return;
        }
        if (mode !== 'play')
            return;
        if (e.repeat) return;
        if (keyMap[e.code]) {
            controls.keyDown(e.code);
            if (keyMap[e.code] !== 'attack')
                autoWalk = false;
        }
        const acts = { KeyA: 'attackPress', KeyJ: 'attackPress', Space: 'jump', KeyD: 'dodge', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyS: 'skill', KeyK: 'skill', KeyC: 'wardrobe', KeyP:'pets', KeyU:'growth' };
        if (acts[e.code])
            action(acts[e.code]);
        if (e.code === 'KeyE')
            interact();
        if (e.code === 'KeyL')
            chart.open('near');
        if (e.code === 'KeyV')
            chart.open('sea');
        if (e.code === 'KeyM')
            chart.open();
        if (e.code === 'KeyN')
            journal('toggle');
        if (e.code === 'Escape')
            pause();
        if (['KeyQ','KeyH'].includes(e.code))
            heal();
        if (['KeyW','KeyI'].includes(e.code))
            rpg.bag('toggle');
        if (e.code === 'KeyF')
            action('burst');
    });
    addEventListener('keyup', e => {
        if (keyMap[e.code])
            controls.keyUp(e.code);
        if (['KeyA','KeyJ'].includes(e.code)) releaseAttack();
        if (player && ['up', 'down'].includes(keyMap[e.code]))
            player.climbLatch = false;
        if (e.code === 'Space') releaseJump();
    });
    function releaseJump() {
        if (!player || keys.has('jump') || controls?.held('jump')) return;
        player.jumpReleased = true;
        if (player.jumpCutAvailable && player.vy < -320 && !player.climbing) player.vy *= .64;
        player.jumpCutAvailable = false;
    }
    function clearControls() {
        keys.clear();
        controls?.clear();
        cancelCharge();
        if (player) {
            player.attackBuffer = 0;
            player.jumpBuffer = 0;
            player.plunge = null;
            player.moveAxis = 0;
            player.climbLatch = false;
        }
    }
    function releaseInputs() {
        clearControls();
        if (mode === 'play') {
            save();
            pause();
        }
    }
    addEventListener('blur', releaseInputs);
    // Recover from notification sheets, browser dialogs and restored tabs.
    addEventListener('focus', clearControls);
    addEventListener('pageshow', clearControls);
    document.addEventListener('touchcancel', clearControls, {passive:true});
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) { releaseInputs(); remaster?.stopVoice(); }
        else clearControls();
    });
    addEventListener('pagehide', save);
    function refitViewport() {
        const previousScale = $('stage').style.transform;
        fit();
        // Browser chrome height changes must not release a held move/attack input.
        if ($('stage').style.transform !== previousScale) clearControls();
    }
    addEventListener('resize', refitViewport);
    window.visualViewport?.addEventListener('resize', refitViewport);
    let orientationFitTimers=[];
    function settleOrientation() {
        clearControls(); orientationFitTimers.forEach(clearTimeout); fit(); requestAnimationFrame(fit);
        orientationFitTimers=[80,250,500,1000].map(delay=>setTimeout(fit,delay));
    }
    addEventListener('orientationchange',settleOrientation);
    screen.orientation?.addEventListener('change',settleOrientation);
    addEventListener('pageshow',settleOrientation);
    document.addEventListener('fullscreenchange',settleOrientation);
    controls = window.createDreamControls({
        keys, keyMap, playing: () => mode === 'play' && !orientationBlocked && !artWaiting,
        action, activate: () => { autoWalk = false; audio.unlock(); },
        releaseJump, releaseAttack
    });
    $('inventoryButton').onclick = () => rpg.bag('toggle');
    $('startButton').onclick = newGame;
    $('continueButton').onclick = () => { audio.unlock(); titleScene.leave(() => start()); };
    $('titleHelp').onclick = () => rest.open('help');
    $('titleRights').onclick = () => window.DREAM_BENCH.small({ openModal }, 'rights', '꿈길을 만든 사람 · 이용 안내', window.DREAM_RIGHTS_HTML, { title: true });
    $('mapButton').onclick = () => chart.open();
    $('journalButton').onclick = () => journal('toggle');
    $('questCard').onclick = () => journal('missions');
    $('pauseButton').onclick = () => pause();
    $('activePortrait').onclick = () => rpg.details();
    $('tagPortrait').onclick = () => world.wardrobe();
    $('interactButton').onclick = interact;
    $('voiceReplay').onclick = () => remaster.replay();
    $('voiceToggle').onclick = () => {
        settings.voice = !settings.voice;
        conversation.syncVoice();
        saveSettings();
        if (settings.voice)
            remaster.replay();
        else
            remaster.stopVoice();
    };
    $('dialogueNext').onclick = () => nextDialogue();
    $('dialogue').onclick = e => { if (!e.target.closest('button')) nextDialogue(); };
    $('dialogueSkip').onclick = () => nextDialogue(true);
    $('modalClose').onclick = () => window.DREAM_WINDOWS.back() || closeModal();
    document.querySelectorAll('.sound-toggle').forEach(b => b.onclick = () => {
        setSound(!settings.sound);
    });
    document.querySelectorAll('.fullscreen').forEach(b => b.onclick = async () => {
        try {
            if (document.fullscreenElement)
                await document.exitFullscreen();
            else
                await document.documentElement.requestFullscreen();
            if (document.fullscreenElement && matchMedia('(pointer:coarse)').matches) { try { await screen.orientation?.lock?.('landscape'); } catch {} }
        }
        catch {
            toast('이 환경에서는 브라우저의 전체 화면 기능을 사용해 주세요.');
        }
    });
    // Read-only inspection is useful for verifying a playthrough without changing game state.
    window.DreamGame = Object.freeze({ inspect: () => state ? JSON.parse(JSON.stringify({ mode, orientationBlocked, modalKind, state, player, enemies, cooldowns, controls: controls?.inspect(), interaction, camera, cameraY, autoWalk, solo: true, companions: [], hitstop, impacts, audioEvents: audio.events || [], audioMix:audio.inspect(), musicTheme: audio.scoreTheme, musicChanges: audio.musicChanges || [], journey: journey?.target(), nextAction: journey?.instruction(), loot: rpg.view().loot, voice: remaster.voiceStatus(), opening: opening?.inspect(), window:window.DREAM_WINDOWS.inspect(),title:titleScene?.inspect(), dialogue: mode === 'dialogue' ? conversation.inspect() : null, quest: activeQuest() })) : { mode }, version: '4.70.0' });
    opening = window.createDreamOpening({
        hasSavedGame: () => !!loadSave(), mount: $('stage'), music: 'assets/intro/first-night.mp4?v=4.27.1', hero: () => titleScene?.hero, settings, setSound, cue: k => audio.sfx(k),
        onOpen() { remaster?.stopVoice(); setMode('opening'); show('title', false); },
        // The first time, the film leads straight to choosing a keeper.
        onClose(first, then) { if (then) { toTitle(); then(); return; } if (replaying) { setMode('play'); pause('story'); return; } toTitle(); if (first) newGame(); else document.querySelector('#goWrap button').focus({ preventScroll: true }); }
    });
    $('openingReplay').onclick = () => { if (mode === 'title') rest.open('story'); };
    panel = window.createDreamHud({
        get state() { return state; }, get player() { return player; }, get mode() { return mode; }, get cooldowns() { return cooldowns; }, get interaction() { return interaction; },
        get calm() { return settings.reducedMotion; }, get busy() { return moments.showing; }, get band() { return moments.band; }, get sceneT() { return moments.intro?.t ?? 9; },
        get boss() { return rival(); }, get foeNear() { return enemies.some(e => !e.dead && Math.abs(e.x - player.x) < 700); }, get met() { return mode === 'play' && !moments.intro; },
        get combo() { return rpg.combo(); }, get shine() { return rpg.shining; }, get dash() { return dodgeCooldownDuration; }, chargeFull: DREAM_COMBAT.charge.two, maxHP, lightShown: n => moments.lightShown(n),
        get skill() { const s = window.DREAM_PROGRESS.skill(state); return { cooldown: s.cooldown, index: [Math.max(0, ['attack', 'guard', 'control'].indexOf(s.id)), s.master ? 2 : 0] }; },
        toScreen(x, y) { const p = view().toScreen(x, y); return { x: p.x / hud.u, y: p.y / hud.u - hud.top }; }
    });
    moments = window.createDreamMoments({ $, settings, game: {
        get camera() { return camera; }, set camera(x) { camera = x; }, get view() { return view(); }, set push(p) { push = p; },
        cameraAt,
        get touch() { return !!controls?.touch; },
        get shine() { return rpg.shining || !!panel?.got; }, get fighting() { return !$('bossHud').classList.contains('hidden'); },
        progress() { const i = window.DREAM_PROGRESS.info(state); return { level: level(), fill: xpFill || Math.min(1, i.current / i.total) }; },
        refresh: () => { if (state && mode !== 'title') updateHUD(); },
        sound: k => audio.sfx(k),
        notice: text => toast(text, 4),
        levelLight() {
            audio.sfx('levelUp');
            fx(player.x, player.y, 'levelUp', { follow: true });
        },
        roar(e, on) {
            e.action = on ? 'strike' : null;
            if (!on) return;
            DREAM_BODY.kick(clock, 'stagger', 1);
            audio.sfx('bossRise', e);
            { const h = window.DREAM_MOTION_ART.creatures[e.variant || e.type]?.height || 250; fx(e.x, (e.floorY ?? GROUND) - h * .5, 'boss-rise', { size: h, dir: 1 }); }
        }
    } });
    addEventListener('pointerdown', () => { $('stage').classList.remove('keys'); if (mode === 'scene') moments.skip(); });
    $('modal').addEventListener('click', e => { if (e.target.closest('button,a,select,summary')) audio.sfx('tap'); }, true);
    async function boot() {
        fit();
        applySettings();
        const loadingScreen = window.createDreamLoading({root:$('loading'),settings});
        const from = loadSave()?.map ?? 0, failed = await art.first([0, from], loadingScreen.progress);
        if (failed) {
            loadingScreen.fail(failed);
            return;
        }
        titleScene = window.createDreamTitle({ root: $('title'), stage: $('stage'), settings });
        await titleScene.load;
        if (!opening.canStart()) await opening.load().catch(() => {}); // drawn ready behind the loading picture, so the first press does not stumble
        window.DREAM_WINDOWS.init(images);
        renderer = new window.DreamRenderer($('world'), images, C);
        growthUI=window.createDreamProgressUI({learned:moments.learned,get state(){return state;},get player(){return player;},get mode(){return mode;},openModal,save,refresh:updateHUD,sound:k=>audio.sfx(k),changed:()=>{player.skillShield=0;player.skillShieldT=0;player.dashGift=0;}});
        $('levelText').onclick=()=>{if(mode==='play')growthUI.open();};
        state = defaultState();
        player = makePlayer(state.x);
        player.y = state.y ?? GROUND;
        enemies = [];
        loadingScreen.finish();
        show('loading', false);
        toTitle();
        if(window.DREAM_SOUND_POLICY.mobile()&&!settings.soundChosen){
            window.DREAM_SMALL.sound({ openModal }, { hero: loadSave()?.active || 'ari', choose(on) { setSound(on); closeModal(); } });
        }
        requestAnimationFrame(loop);
        art.rest(from);
    }
    rpg = window.createDreamRPG({ get reducedMotion(){return settings.reducedMotion;}, get state() {
            return state;
        }, get player() {
            return player;
        }, get enemies() {
            return enemies;
        }, get mode() {
            return mode;
        }, get modalKind() {
            return modalKind;
        }, departToMongle: () => {
            const ex = world.exits(2).find(e => e.to === 10);
            if (state.map !== 2 || !state.flags.ovenRouteReady || !ex || !world.gateOpen(ex.gate)) return false;
            closeModal();world.travel(ex);return true;
        }, maxHP, level, toast, floatText, spark, ring, say, guide, save, refresh: updateHUD, openModal, closeModal, dialogue: startDialogue, owe, memory, ending: showEnding, activeQuest, hit, fx, cast: startCast, slowMotion, sound: kind => audio.sfx(kind), quiet: (one, sec) => audio.fade(one, sec), got: rows => panel.gave(rows), get band() { return moments.band; }, isWorldObject: obj => world.isSpecial(obj), worldInteract: obj => world.interact(obj), worldLabel: obj => world.label(obj), wardrobe: (...args) => world.wardrobe(...args), pets:()=>rpg.pets(), growth:()=>growthUI.open(), petReaction:()=>{pet.happy=1.3;}, preview: (canvas, options) => renderer.previewHero(canvas, state, options) });
    world = window.createDreamWorld({ get state() {
            return state;
        }, get player() {
            return player;
        }, get mode() {
            return mode;
        }, get modalKind() {
            return modalKind;
        }, get enemies() {
            return enemies;
        }, details: () => rpg.details(), own: rpg.own, add: rpg.add, take: rpg.take, icon: rpg.icon, quiet: (one, sec) => audio.fade(one, sec), save, toast, enterMap, openModal, closeModal, dialogue: startDialogue, memory, sound: kind => audio.sfx(kind), refresh: updateHUD, fx, activeQuest, questComplete, questCount, preview: (canvas, options) => renderer.previewHero(canvas, state, options) });
    remaster = window.createDreamRemaster({ get state() {
            return state;
        }, get player() {
            return player;
        }, get mode() {
            return mode;
        }, get modalKind() {
            return modalKind;
        }, settings, maxHP, save, toast, openModal, closeModal, add: rpg.add, sound: k => audio.sfx(k), spark, duck: v => {
            audio.duck(v);
        } });
    journey = window.createDreamJourney({get state(){return state;},get player(){return player;},get enemies(){return enemies;},get renderer(){return renderer;},activeQuest,route:world.route,openModal,closeModal});
    orientationGate=window.DREAM_ORIENTATION.create(blocked=>{
        orientationBlocked=blocked; clearControls();
        if(blocked){audio.silence();remaster?.stopVoice();}
        opening?.setOrientationBlocked(blocked);
    });
    world2 = window.createDreamWorld2?.({get state(){return state;},get player(){return player;},get mode(){return mode;},get enemies(){return enemies;},maxHP,openModal,closeModal,dialogue:startDialogue,add:rpg.add,own:rpg.own,take:rpg.take,icon:rpg.icon,sound:k=>audio.sfx(k),get modalKind(){return modalKind;},save,toast,refresh:updateHUD});
    const rest = window.createDreamPause({ get state() { return state; }, get title() { return !sessionStarted; }, get wide() { return wide; }, settings, save: saveSettings, setSound, stories, replay, openModal, closeModal, enterMap, toTitle,
        audio, quality(k) { settings.quality = k; autoLite = false; slowFrames = paceBefore = 0; saveSettings(); fit(); } });
    const chart = window.createDreamMap({ get state() { return state; }, get player() { return player; }, get mode() { return mode; }, get modalKind() { return modalKind; }, get renderer() { return renderer; }, activeQuest, target: journey.target, instruction: journey.instruction, route: world.route, gateOpen: world.gateOpen, openModal, closeModal, enterMap });
    const notebook = window.createDreamJournal({ get state() { return state; }, get modalKind() { return modalKind; }, activeQuest, questComplete, questCount, instruction: journey.instruction, sides: rpg.sides, add: rpg.add, icon: rpg.icon, sound: name => audio.sfx(name), save, refresh: updateHUD, toast, dialogue: startDialogue, openMap: () => { closeModal(true); chart.open(); }, openModal, closeModal });
    const ending = window.createDreamEnding({ get state() { return state; }, icon: rpg.icon, openModal, toTitle, explore() {
        const next = C.chapterBridge?.next(state)?.label;
        closeModal(true); setMode('play'); enterMap(2);
        toast('여러분이 전한 마음이 항구에 남았어요. 다음 꿈길은 몽글 오븐 마을이에요.', 5);
        say(next || '항구에 남은 반짝 기억도 찾아보자!');
    } });
    boot();
})();
