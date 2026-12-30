'use strict';
/* 새 소리의 표 (사운드 · 2026-12-29 · design/소리 명세.md). 크기와 박자를 바꿀 때는 이 파일만 고친다.
   Every sound's own loudness, the names the game calls them by, what the music does meanwhile, and where each score turns back. */
window.DREAM_SOUNDS = (() => {
    const dir = 'assets/audio-v457/';
    // Measured per file: the gain that puts it at the loudness the list asks for.
    const gain = {
        'boss-inhale':0.284, 'boss-leap':0.547, 'boss-purify':0.91, 'boss-purify-calm':0.891, 'boss-rise':1.275, 'boss-sneeze-0':0.657, 'boss-sneeze-1':0.702, 'boss-stagger':0.856,
        'boss-stomp-0':1.044, 'boss-stomp-1':1.007, 'boss-stomp-warn':0.312, 'burst-1-ari':0.667, 'burst-1-popo':0.625, 'burst-2-ari':0.728, 'burst-2-popo':0.735, 'burst-3-ari-0':0.945,
        'burst-3-ari-1':0.911, 'burst-3-popo-0':0.901, 'burst-3-popo-1':0.891, 'burst-in-ari':0.265, 'burst-in-popo':0.341, 'charge-1-0':0.205, 'charge-1-1':0.234, 'charge-2-0':0.549,
        'charge-2-1':0.436, 'chest':0.885, 'dodge-ari-0':0.262, 'dodge-ari-1':0.336, 'dodge-ari-2':0.289, 'dodge-perfect-0':0.661, 'dodge-perfect-1':0.924, 'dodge-popo-0':0.264, 'dodge-popo-1':0.27,
        'dodge-popo-2':0.285, 'gauge-full':0.732, 'heal-0':0.495, 'heal-1':0.377, 'hit-1-ari-0':0.423, 'hit-1-ari-1':0.367, 'hit-1-ari-2':0.427, 'hit-1-popo-0':0.482, 'hit-1-popo-1':0.415,
        'hit-1-popo-2':0.463, 'hit-2-ari-0':0.46, 'hit-2-ari-1':0.429, 'hit-2-ari-2':0.402, 'hit-2-popo-0':0.494, 'hit-2-popo-1':0.464, 'hit-2-popo-2':0.445, 'hit-3-ari-0':0.452, 'hit-3-ari-1':0.422,
        'hit-3-ari-2':0.476, 'hit-3-popo-0':0.547, 'hit-3-popo-1':0.514, 'hit-3-popo-2':0.547, 'hit-charged-1-ari-0':0.592, 'hit-charged-1-ari-1':0.595, 'hit-charged-1-ari-2':0.611,
        'hit-charged-1-popo-0':0.649, 'hit-charged-1-popo-1':0.654, 'hit-charged-1-popo-2':0.572, 'hit-charged-2-ari-0':0.832, 'hit-charged-2-ari-1':0.832, 'hit-charged-2-ari-2':0.799,
        'hit-charged-2-popo-0':0.757, 'hit-charged-2-popo-1':0.893, 'hit-charged-2-popo-2':0.846, 'hit-plunge-ari-0':0.573, 'hit-plunge-ari-1':0.557, 'hit-plunge-ari-2':0.584,
        'hit-plunge-popo-0':0.596, 'hit-plunge-popo-1':0.639, 'hit-plunge-popo-2':0.602, 'hurt-ari-0':0.459, 'hurt-ari-1':0.451, 'hurt-ari-2':0.51, 'hurt-popo-0':0.461, 'hurt-popo-1':0.512,
        'hurt-popo-2':0.523, 'jump-2-ari-0':0.156, 'jump-2-ari-1':0.144, 'jump-2-ari-2':0.176, 'jump-2-popo-0':0.142, 'jump-2-popo-1':0.169, 'jump-2-popo-2':0.164, 'jump-ari-0':0.143,
        'jump-ari-1':0.141, 'jump-ari-2':0.147, 'jump-popo-0':0.134, 'jump-popo-1':0.123, 'jump-popo-2':0.126, 'land-0':0.18, 'land-1':0.157, 'land-2':0.167, 'level-up':0.516, 'loot-0':0.262,
        'loot-1':0.276, 'loot-2':0.271, 'memory-0':0.553, 'memory-1':0.765, 'night-end':0.593, 'purify-ari-0':0.616, 'purify-ari-1':0.659, 'purify-ari-2':0.565, 'purify-bye-0':0.411,
        'purify-bye-1':0.376, 'purify-bye-2':0.389, 'purify-popo-0':0.637, 'purify-popo-1':0.601, 'purify-popo-2':0.618, 'purify-short-0':0.328, 'purify-short-1':0.334, 'purify-short-2':0.331,
        'skill-attack-ari-0':0.644, 'skill-attack-ari-1':0.541, 'skill-attack-ari-2':0.583, 'skill-attack-popo-0':0.548, 'skill-attack-popo-1':0.598, 'skill-attack-popo-2':0.589,
        'skill-control-ari-0':0.646, 'skill-control-ari-1':0.608, 'skill-control-ari-2':0.596, 'skill-control-popo-0':0.52, 'skill-control-popo-1':0.561, 'skill-control-popo-2':0.549,
        'skill-guard-ari-0':0.51, 'skill-guard-ari-1':0.524, 'skill-guard-ari-2':0.616, 'skill-guard-popo-0':0.55, 'skill-guard-popo-1':0.651, 'skill-guard-popo-2':0.549, 'stamp':0.701,
        'swing-3-ari-0':0.173, 'swing-3-ari-1':0.191, 'swing-3-ari-2':0.179, 'swing-3-popo-0':0.191, 'swing-3-popo-1':0.183, 'swing-3-popo-2':0.163, 'swing-ari-0':0.127, 'swing-ari-1':0.13,
        'swing-ari-2':0.121, 'swing-heavy-ari-0':0.214, 'swing-heavy-ari-1':0.2, 'swing-heavy-ari-2':0.178, 'swing-heavy-popo-0':0.208, 'swing-heavy-popo-1':0.238, 'swing-heavy-popo-2':0.213,
        'swing-popo-0':0.127, 'swing-popo-1':0.145, 'swing-popo-2':0.159, 'ui-close-0':0.102, 'ui-close-1':0.117, 'ui-equip-0':0.194, 'ui-equip-1':0.171, 'ui-open-0':0.15, 'ui-open-1':0.144,
        'ui-tap-0':0.214, 'ui-tap-1':0.188, 'ui-tap-2':0.229,
        'water-leak-0':0.222, 'water-leak-1':0.253, 'water-through':0.384, 'gear-rare-0':0.303, 'gear-rare-1':0.346, 'gear-unique':0.495
    };
    // Not needed in the first minute: fetched in a pause of the first fight.
    const late = Object.keys(gain).filter(id => /^(boss-|burst-3|level-up|night-end)/.test(id));
    for (const id in gain) DREAM_AUDIO_ASSETS.effects[id] = { file: dir + id + '.wav', ...(late.includes(id) ? { late: true } : {}) };
    DREAM_AUDIO_ASSETS.effects['amb-waves'] = { file: dir + 'amb-waves.wav', late: true };

    // [music kept, seconds held, seconds back] while a blow lands
    const dip = {
        'hit-3': [.62, .05, .22], 'hit-charged-1': [.45, .10, .35], 'hit-plunge': [.45, .10, .35], 'hit-charged-2': [.25, .20, .60], 'skill-attack': [.55, .20, .35, .15],
        'burst-1': [.5, .05, .15], 'burst-2': [.4, .05, .2], 'burst-3': [.12, .35, .9],
        'gear-unique': [.6, 1, .8, .24], 'boss-sneeze': [.45, .1, .5], 'boss-stomp': [.25, .2, .6], 'boss-rise': [.25, .25, .7, .62], 'boss-stagger': [.2, .5, .8, .12] // the fourth: seconds until the blow inside the sound
    };
    // What the game asks for → which sound. {h} = ari · popo. one: a new one ends the last of the same name. gap: seconds before it may sound again.
    const events = {
        jump: ['jump-{h}'], doubleJump: ['jump-2-{h}'], land: ['land'], dodge: ['dodge-{h}', { one: 'dodge' }], dodgePerfect: ['dodge-perfect', { one: 'dodge' }],
        hurt: ['hurt-{h}', { one: 'hurt' }], charge: ['charge-1', { one: 'charge' }], chargeReady: ['charge-2', { one: 'charge' }], playerGuard: ['hit-3-{h}'],
        loot: ['loot', { gap: .15 }], memory: ['memory', { one: 'glow' }], heal: ['heal', { one: 'glow' }], gaugeFull: ['gauge-full', { one: 'gauge' }],
        levelUp: ['level-up', { one: 'level' }], questStamp: ['stamp', { one: 'stamp' }], chest: ['chest', { one: 'stamp' }], nightEnd: ['night-end', { one: 'end' }],
        tap: ['ui-tap', { one: 'ui' }], open: ['ui-open', { one: 'ui' }], close: ['ui-close', { one: 'ui' }], equip: ['ui-equip', { one: 'ui' }],
        forge: ['hit-1-popo', { one: 'forge' }], bossInhale: ['boss-inhale', { one: 'breath' }], bossSneeze: ['boss-sneeze', { one: 'breath' }], bossStompWarn: ['boss-stomp-warn', { one: 'stomp' }], bossStomp: ['boss-stomp', { one: 'stomp' }],
        bossLeap: ['boss-leap', { one: 'stomp' }], bossStagger: ['boss-stagger', { one: 'breath' }], bossRise: ['boss-rise', { one: 'stomp' }],
        waterLeak: ['water-leak', { one: 'water' }], waterStop: ['ui-close', { one: 'ui', gain: 1.5 }], waterThrough: ['water-through', { one: 'water' }],
        // the first story: very small, under the spoken line
        openFlyPopo: ['jump-2-popo', { gain: .7 }], openFlyAri: ['jump-2-ari', { gain: .7 }], openDark: ['swish-1', { gain: .16, rate: .6 }], openLandPopo: ['land', { gain: 1.1, rate: .9 }], openLandAri: ['land', { gain: .7, rate: 1.1 }], openStar: ['chime-1', { gain: .16, rate: 1.1 }],
        gearRare: ['gear-rare', { one: 'gear' }], gearUnique: ['gear-unique', { one: 'gear' }], // the knots are inside the files
        // older recordings that stay: [file, options with its gain and rate]
        mechanism: ['mechanism', { gain: .62 }], rattle: ['wood-creak', { gain: .55, rate: 1.2 }], claw: ['swish-0', { gain: .53, rate: 1.05 }], sandRush: ['cloth', { gain: .66, rate: .9 }],
        regionRush: ['cloth', { gain: .6 }], regionFan: ['swish-1', { gain: .55, rate: .9 }], regionHop: ['cloth', { gain: .5, rate: 1.15 }], regionSeed: ['swish-0', { gain: .5, rate: 1.4 }],
        regionInk: ['cloth', { gain: .57, rate: .85 }], regionWake: ['swish-1', { gain: .57, rate: 1.1 }], wind: ['swish-1', { gain: .32, rate: .7 }],
        camp: ['chime-0', { gain: .4, rate: .85 }], arrive: ['chime-0', { gain: .34 }], note: ['chime-1', { gain: .4 }], clear: ['chime-2', { gain: .5, rate: .9 }]
    };
    // Slow changes of the music by what is happening: steps of [share, seconds to get there], one after another.
    const score = {
        before: [[.45, .9]], rise: [[.30, .9]], fight: [[1.12, 1.3]], warn: [[.75, .15]], open: [[.30, .1], [1, 2.2]],
        clean: [[.10, .4], [.06, 1.55], [.40, 2.7], [.50, 2.8]], after: [[.5, 1]],
        alone: [[0, .3]], sea: [[1, 4]], none: [[1, 1]]
    };
    // Seconds: where a score leaves for its second round, and where that round comes in. first = where the very first play starts.
    const turn = { beach: [19.2, 119], trail: [46.2, 135.8], town: [75.3, 274], alley: [8.3, 121.5], boss: [9, 114.6], tide: [48.5, 221.2], garden: [66.8, 322.5, 6], observatory: [85.7, 268.5], archive: [4.9, 192.3], waterway: [32.1, 185.8] };
    for (const id in turn) Object.assign(DREAM_AUDIO_ASSETS.tracks[id], { in: turn[id][0], out: turn[id][1], first: turn[id][2] || 0 });
    return {
        gain, dip, events, score,
        turnSec: 4,                                 // a score and its second round overlap this long
        night2: .94,                                // the second night plays the first night's scores a little lower and slower
        streak: { max: 8, sec: 1.5, rate: .011, gain: .01 }, // each blow in a row: a little higher, a little louder
        purify: { gap: 1.6, shortDelay: .12, bye: 2.35 },
        breath: { before: .06, sec: .03, keep: .06 }, // the hush right before the last wave of F
        waves: { dark: .4, sea: .25, beach: .1 },
        voice: 1.8, voiceLumen: 1.25,               // how loud a spoken line is
        musicDuck: .4, sfxDuck: .6                  // music and effects under a spoken line
    };
})();
