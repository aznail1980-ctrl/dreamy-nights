'use strict';
/* 지역마다 표 하나. 표가 있는 지역만 새 배경·바닥으로 나오고(scene-renderer.js), 없는 지역은 옛 모습 그대로다.
   조각은 assets/scene/<이름>.webp. 부딪히는 자리·사다리·문은 여기 없다 — 지도 표(maps)에서 그대로 읽는다.
   새 지역을 더하는 법: 조각을 assets/scene/ 에 넣고, 아래에 지도의 id 로 한 칸을 더한다.

   bg            배경 그림 한 장(assets 의 것). 하늘과 땅을 가른 지역은 bg 대신 sky · land 조각
   height · feet 배경을 그리는 높이 · 그림 속 발 높이(원본 높이 724 기준)
   sun           [x, y, 번짐 반지름, 색, 진하기]. 그림자와 인물 가장자리 빛의 방향도 여기서 나온다
   rays · lights 내려오는 빛줄기의 세기 · 등불과 창 [x, y, 반지름]
   haze · fog · grade · vig   공기 색과 진하기 · 지역 색 [위, 아래] · 가장자리 어둡게
   rim · shade   인물 가장자리 빛 · 인물에 덮는 남색(더 올리면 인물이 죽는다)
   mote · moteKind · glint    빛가루 색 · 꽃잎이면 petal · 물 반짝임이 놓이는 칸 [왼, 오, 위, 아래]
   bgTint · veil · fire · glowK   배경에 한 번 입히는 색 · 배경에 덮는 옅은 안개 · 불타는 화덕의 문 [x, y, 폭, 높이] · 등불 세기 배수
   beam          공명 대방출의 넓은 빛줄기 세기(밝은 바닥에서 하얗게 날지 않게. 없으면 1)
   ground        kind: shore(해변) · quay(항구 돌길) · soft(가장자리가 물결 모양인 흙) · hard(반듯한 돌·마루)
                 · layers(둘째 밤: [조각, 발 높이에서의 거리, 배율, 색] 을 차례로 깔고 그 아래는 deep 색. lip 앞면이 시작되는 곳
                 · calm 디디는 면을 어둡게 · d0 앞면 첫 어둡기 · pool 바닥에 고인 불빛 [x, 반지름, 색, 세기])
                 top 윗면 · face 앞면 · beam 앞 들보 · calm 무늬를 눌러 어둡게 · crumb 흘러내린 알갱이 색
   plat          위층 발판. kind: ledge · slab · arcade · pier · plank · blocks · harbor(지도에 적힌 대로 arcade/pier)
                 cut(둘째 밤: 조각 piece 를 위에서 top 만큼 잘라 두께 h, 배율 s 로 한 장씩 굽는다. shape = stone 반듯 · turf 뜯긴 흙
                 · drip 흘러내림, snow 눈 덮개, edge·ew 밝은 윗줄, lw 어두운 테, dim 아래 그늘, under 발판 밑 그늘,
                 brace·vine 받침과 덩굴의 색, hang 등잔 간격, warm 불씨가 온 길에서 바뀌는 값) · mixed(풍차길: 짧은 발판은 꼬인 빵)
   wood · decoTint · …Tint    조각에 입히는 색 '곱할 색|물들일 색|세기'
   water · waterTint          앞 물결
   mid · front   중간 물건 · 앞쪽 흐린 물건. 이름만 적으면 고르게 놓고, [이름, 자리, 폭, 뒤집기] 로 하나씩 놓을 수도 있다
   hide          새 배경에 이미 있어서 그리지 않는 옛 장식 */
window.DREAM_SCENES = {
    beach: { // 첫잠 해변
        sky: 'beach-sky', land: 'beach-land', height: 1000, feet: 596, sun: [743, 322, 217, '#FFC777', .3], rays: 1,
        rim: '#FFE3A0', haze: '255,206,170', fog: .16, mote: '#FFF0B8', glint: [560, 930, 380, 520],
        ground: { kind: 'shore', top: 'sand', face: 'rockwall' }, plat: { kind: 'ledge' }, water: 'surf', drift: 9,
        mid: [['rock', 900, 150], ['rock', 1500, 210, 1], ['rock', 2250, 170], ['rock', 2900, 230, 1], ['rock', 3600, 180]],
        front: [['reed', 760, 330], ['bush1', 1180, 360], ['reed', 1560, 390, 1], ['bollard', 2060, 300], ['bush1', 2460, 420, 1], ['reed', 2850, 340], ['bush1', 3300, 380], ['reed', 3820, 350, 1], ['bush1', 4350, 390]]
    },
    town: { // 잠의 항구 마을
        sky: 'town-sky', land: 'town-land', height: 980, feet: 632, sun: [683, 296, 217, '#FFC777', .3], rays: 1,
        rim: '#FFD9A6', haze: '255,196,176', fog: .16, mote: '#FFE2A0', glint: [600, 1180, 430, 600],
        ground: { kind: 'quay', top: 'pave', face: 'arcade' }, plat: { kind: 'harbor', void: '44,36,84' }, water: 'calm', waterY: 112,
        mid: [['boat', 760, 300], ['boat', 1560, 360, 1], ['boat', 2300, 300], ['boat', 3000, 350, 1]],
        front: [['pot', 420, 310], ['bollard', 980, 300, 1], ['bush1', 1420, 380], ['pot', 1900, 330, 1], ['bollard', 2500, 300], ['bush1', 2950, 390], ['pot', 3500, 320], ['bollard', 4050, 300, 1]],
        hide: ['boat']
    },
    trail: { // 살랑바람 산책로
        bg: 'backdrop-trail-v49', height: 1000, feet: 640, sun: [1130, 40, 420, '#FFF2B8', 0.26], rays: 0.9, rim: '#FFF3B0', haze: '255,240,196', fog: 0.1, shade: 0, mote: '#FFF7C8', moteKind: 'petal', vig: 0.12, grade: ['70,90,60', '44,58,40'],
        ground: { kind: 'soft', top: 'trail-top', crumb: ['#C9A56C', '#6E5A34'], under: '#5B4A33', face: 'rockwall' }, plat: { kind: 'ledge' }, mid: ['bush'], front: ['reed', 'planter', 'bush1']
    },
    alley: { // 부둣가 창고 골목
        bg: 'backdrop-alley-v49', height: 1000, feet: 662, sun: [464, 104, 170, '#E6E8FF', 0.34], rays: 0, lights: [[130, 268, 50], [118, 404, 60], [214, 404, 60], [1230, 268, 70], [1218, 392, 54], [1450, 60, 50], [1140, 360, 36], [1822, 290, 40], [1965, 392, 60], [1960, 130, 40]], rim: '#FFD08A', haze: '70,80,160', fog: 0.12, shade: 0.14, mote: '#FFDFA0', moteKind: 'dust', glint: [560, 1040, 560, 630], vig: 0.32, grade: ['26,30,90', '20,16,54'],
        ground: { kind: 'hard', top: 'alley-top', lip: 0.62, face: 'blocks', faceTint: '#8187B4' }, plat: { kind: 'pier', tint: '#A9A2CC' }, wood: '#A79FC4', water: 'calm', waterTint: '#3F4F96', mid: ['crates', 'boat'], midTint: '#7479B4', front: ['bollard', 'crate'], decoTint: '#C6BEE0'
    },
    warehouse: { // 창고 깊은 곳 (먼지대장)
        bg: 'backdrop-boss-v49', height: 1000, feet: 652, sun: [1322, 198, 150, '#E4DEFF', 0.34], rays: 0.55, lights: [[352, 176, 60], [1180, 64, 50], [1222, 46, 60], [740, 190, 54], [1412, 220, 54], [1596, 132, 60], [1920, 280, 56], [1768, 560, 90], [40, 470, 60], [1912, 520, 44]], rim: '#FFD9A0', haze: '92,78,150', fog: 0.2, shade: 0.1, mote: '#F3E6FF', moteKind: 'dust', vig: 0.38, grade: ['50,34,90', '26,16,50'],
        ground: { kind: 'hard', top: 'boss-top', tint: '#8C80B2', calm: 0.3, lip: 0.62, beam: '#9C86AE|#7A5A78|0.6', face: 'blocks', faceTint: '#6E5E86' }, plat: { kind: 'plank', tint: '#BCA2BC|#7E5C70|0.5' }, wood: '#B7A0B8', mid: ['crates'], midTint: '#7C6A9C', front: ['crate', 'bollard'], decoTint: '#CBBEDA'
    },
    tide: { // 메아리 조수 동굴
        bg: 'backdrop-tide-v49', height: 1010, feet: 660, sun: [1160, 150, 330, '#7FF3E0', 0.3], rays: 0.8, rim: '#A8FFF0', haze: '70,190,190', fog: 0.16, shade: 0.1, mote: '#A6FFEF', moteKind: 'dust', glint: [700, 1500, 480, 640], vig: 0.3, grade: ['20,70,90', '10,34,60'],
        ground: { kind: 'soft', top: 'tide-top', crumb: ['#B79E80', '#3F4A50'], under: '#24383F', face: 'rockwall', faceTint: '#7FB4BA|#3E7E8C|0.6' }, plat: { kind: 'ledge', tint: '#BCDCDC|#3E8E96|0.36' }, wood: '#A9B8B4', water: 'tide-water', mid: ['bush'], midTint: '#8FC0C4|#3E8E96|0.4', front: ['bollard', 'rock']
    },
    garden: { // 잊힌 바람 정원
        bg: 'backdrop-garden-v49', height: 1000, feet: 632, sun: [1642, 250, 300, '#FFD9A0', 0.2], rays: 0.6, rim: '#FFE9C0', haze: '255,222,196', fog: 0.1, shade: 0, mote: '#FFFFFF', moteKind: 'petal', vig: 0.16, grade: ['120,100,170', '70,48,90'],
        ground: { kind: 'soft', top: 'garden-top', crumb: ['#D9C193', '#77804A'], under: '#6B5B45', face: 'rockwall', faceTint: '#FFF0DC' }, plat: { kind: 'slab' }, mid: ['planter', 'pot'], front: ['planter', 'bush1', 'pot']
    },
    observatory: { // 달오름 별 관측소
        bg: 'backdrop-observatory-v49', height: 1000, feet: 662, sun: [1853, 212, 340, '#DDE6FF', 0.4], rays: 0, lights: [[272, 268, 60], [128, 330, 46], [404, 372, 46], [918, 396, 60], [1018, 396, 44], [1196, 400, 44], [1750, 436, 44], [1946, 440, 44], [1530, 372, 40]], rim: '#DCE8FF', haze: '120,130,210', fog: 0.14, shade: 0.14, mote: '#DCE6FF', moteKind: 'star', vig: 0.3, grade: ['30,34,100', '20,18,60'],
        ground: { kind: 'soft', top: 'observatory-top', tint: '#C9C4E4', crumb: ['#A79CB4', '#4A4668'], under: '#3B3658', face: 'rockwall', faceTint: '#8E90C8|#6E78C0|0.45' }, plat: { kind: 'arcade', tint: '#A3A6DA', void: '26,28,66' }, wood: '#A6A0C8', mid: ['starplant', 'bush'], midTint: '#7F86C4', front: ['bush1', 'planter'], decoTint: '#C8C6EA'
    },
    archive: { // 잠든 순찰 기록실
        bg: 'backdrop-archive-v49', height: 1000, feet: 662, sun: [1996, 160, 190, '#DDE0FF', 0.3], rays: 0, lights: [[222, 264, 54], [508, 322, 48], [934, 372, 44], [1030, 404, 50], [1420, 42, 70], [1650, 322, 48], [2108, 110, 90], [1566, 430, 40], [330, 520, 120]], rim: '#FFD48A', haze: '150,92,60', fog: 0.14, shade: 0.06, mote: '#FFE2A8', moteKind: 'dust', vig: 0.3, grade: ['70,40,40', '40,20,30'],
        ground: { kind: 'hard', top: 'archive-top', lip: 0.62, beam: '#FFE2C0|#9C6A42|0.75', face: 'blocks', faceTint: '#A07A5C' }, plat: { kind: 'plank', tint: '#FFEBD2|#A06E46|0.6' }, mid: ['books'], midTint: '#A8825F', front: ['books', 'pot']
    },
    waterway: { // 등대 아래 물길
        bg: 'backdrop-waterway-v49', height: 1000, feet: 640, sun: [1215, 200, 260, '#8FF5E4', 0.24], rays: 0, lights: [[114, 262, 60], [484, 300, 44], [836, 160, 44], [1128, 170, 50], [1916, 256, 60], [2100, 250, 50], [398, 372, 34]], rim: '#FFE0A0', haze: '70,170,170', fog: 0.15, shade: 0.08, mote: '#B8FFF0', moteKind: 'dust', glint: [840, 1640, 500, 625], vig: 0.3, grade: ['20,60,80', '12,34,50'],
        ground: { kind: 'hard', top: 'waterway-top', lip: 0.4, face: 'blocks' }, plat: { kind: 'blocks' }, wood: '#C2C4B4', water: 'waterway-water', mid: ['bollard'], midTint: '#A8C8C4', front: ['canal', 'bollard']
    },
    // ---- 둘째 밤
    'w2-proofing': { // 몽글 선착장 · 발효뜰
        bg: 'w2Backdrop_proofing', height: 1000, feet: 500, sun: [1314, 187, 420, '#FFE0B8', 0.36], rays: 0.5, lights: [], rim: '#FFE6C8', haze: '255,214,206', fog: 0.14, shade: 0, mote: '#FFF6E8', moteKind: 'petal', grade: ['255,190,190', '120,60,70'], vig: 0.14, bgTint: '#FFECEC|#F2B4B8|0.22', beam: 0.5,
        ground: { kind: 'layers', layers: [['w-yard', -20, 0.85, '#FFEAE4']], lip: 24, deep: '74,34,40' }, plat: { kind: 'cut', piece: 'w-yard', tint: '#FFEAE4', s: 0.8, top: 31, h: 62, shape: 'turf', dim: 0.45 }, wood: '#E8CDB0', mid: ['pot'], midTint: '#FFE6DC', front: ['reed', 'k-cellar5']
    },
    'w2-plaza': { // 다시굽는 광장
        bg: 'w2Backdrop_plaza', height: 1000, feet: 545, sun: [652, 87, 420, '#FFF4C8', 0.22], rays: 0.45, lights: [[213, 326, 40], [365, 445, 36], [1423, 391, 30], [1987, 369, 34]], rim: '#FFF0C0', haze: '255,242,216', fog: 0.05, shade: 0, mote: '#FFFFFF', moteKind: 'petal', grade: ['120,150,210', '70,50,90'], vig: 0.14, bgTint: '#FFFCFA', beam: 0.5,
        ground: { kind: 'layers', layers: [['w-plaza', -26, 0.9, '#FFF6F4|#E8CFC0|0.12']], lip: 28, deep: '44,34,66' }, plat: { kind: 'cut', piece: 'w-plaza', tint: '#FFF4F0|#E8CFC0|0.12', s: 0.8, top: 30, h: 48, shape: 'stone', vine: '#FFFFFF', brace: '#E8C8A8', dim: 0.4 }, mid: ['pot'], front: ['pot', 'k-cellar5']
    },
    'w2-ovenalley': { // 식은 오븐 골목
        bg: 'w2Backdrop_ovenalley', height: 1000, feet: 540, sun: [717, 43, 260, '#8FA2FF', 0.16], rays: 0, lights: [[11, 380, 44], [191, 250, 48], [321, 326, 46], [604, 326, 46], [765, 141, 36], [808, 326, 46], [1021, 337, 46], [1271, 337, 46], [1303, 130, 34], [1505, 326, 46], [1716, 152, 34], [1727, 337, 46], [1955, 326, 46], [2129, 282, 60], [2020, 65, 50]], rim: '#FFB870', haze: '52,46,110', fog: 0.2, shade: 0.16, mote: '#FFC98A', moteKind: 'dust', grade: ['20,22,80', '14,10,44'], vig: 0.36, bgTint: '#8583C6|#4A4C9A|0.38',
        ground: { kind: 'layers', layers: [['w-alley', -26, 0.9, '#8E8ACB|#5A58A0|0.42']], lip: 24, deep: '18,14,46' }, plat: { kind: 'cut', piece: 'w-alley', tint: '#A09AD6|#5A58A0|0.34', s: 0.8, top: 30, h: 46, shape: 'stone', brace: '#8A7CA8', hang: 300, edge: 'rgba(214,214,255,.75)', warm: { tint: '#FFC890', brace: '#C08A68', hang: 0 } }, wood: '#A596B8', mid: ['crates', 'bollard'], midTint: '#5A5694', front: ['k-cellar0', 'bollard'], decoTint: '#D6C8E0'
    },
    'w2-sugarslope': { // 설탕눈 비탈길
        bg: 'w2Backdrop_sugarslope', height: 1000, feet: 556, sun: [1559, 148, 340, '#FFE6EE', 0.4], rays: 0.4, lights: [[54, 326, 44], [2139, 326, 44]], rim: '#FFF0FA', haze: '226,214,255', fog: 0.16, shade: 0, mote: '#FFFFFF', moteKind: 'star', grade: ['190,170,255', '90,70,150'], vig: 0.16, bgTint: '#FBF2FF|#F2C8E4|0.16', beam: 0.45,
        ground: { kind: 'layers', layers: [['w-sugar', -15, 0.9, '#E4DAF8|#B8A4E0|0.34']], lip: 26, deep: '62,42,110' }, plat: { kind: 'cut', piece: 'w-sugar', tint: '#A998DC|#8E78C4|0.42', s: 0.86, top: 20, h: 60, shape: 'stone', r: 14, snow: 1, edge: 'rgba(255,255,255,0)', dim: 0.45, warm: { tint: '#D8A0C8' } }, wood: '#D6C8EA', mid: ['k-crystal', 'k-crystal'], midTint: '#FFD4EC|#FF9ACB|0.75', front: ['k-crystal']
    },
    'w2-chococave': { // 초코 동굴
        bg: 'w2Backdrop_chococave', height: 1000, feet: 592, sun: [1325, 326, 260, '#FFB45A', 0.34], rays: 0, lights: [[956, 174, 60], [521, 282, 60], [1651, 521, 60], [1281, 478, 70]], rim: '#FFC27A', haze: '58,30,40', fog: 0.26, shade: 0.08, mote: '#FFC878', moteKind: 'dust', grade: ['70,20,40', '34,8,20'], vig: 0.38, bgTint: '#C8B4C0|#7A5470|0.6', veil: '168,122,146,.5', glowK: 1.9,
        ground: { kind: 'layers', layers: [['w-choco', -14, 0.85, '#E8C4B4|#8A5236|0.3']], lip: 24, deep: '30,8,20' }, plat: { kind: 'cut', piece: 'w-choco', tint: '#FFDCC0|#9A5E3C|0.3', s: 0.8, top: 12, h: 62, shape: 'drip', dim: 0.35, edge: 'rgba(255,206,150,.95)', under: 0.7 }, wood: '#C09078', mid: [], front: ['k-choco0', 'k-choco2']
    },
    'w2-proofroom': { // 레시피 숙성실
        bg: 'w2Backdrop_proofroom', height: 1000, feet: 600, sun: [1184, 206, 300, '#FFFBE0', 0.34], rays: 0.5, lights: [[56, 109, 50], [797, 169, 54], [1549, 169, 54], [1438, 200, 30], [1966, 326, 34]], rim: '#FFF2C8', haze: '255,246,214', fog: 0.1, shade: 0, mote: '#FFFBE0', moteKind: 'dust', grade: ['170,190,130', '60,64,40'], vig: 0.2, bgTint: '#FCFAEA|#D8D49C|0.16', beam: 0.55,
        ground: { kind: 'layers', layers: [['w-room', -24, 0.9, '#FFF8E6|#DCD0A0|0.18'], ['beam', 42, 0.8, '#E0C8A0|#8A7A4C|0.6'], ['blocks', 62, 0.72, '#B8A078|#8E7C50|0.5']], lip: 42, deep: '52,40,30' }, plat: { kind: 'cut', piece: 'plank', tint: '#FFF2D8|#B08A5C|0.6', s: 0.74, top: 0, h: 54, shape: 'stone', r: 5, brace: '#FFF2D8|#B08A5C|0.6', vine: '#FFFFFF', dim: 0.4, warm: { tint: '#FFE0A8', vine: '' } }, wood: '#F0E0C0', mid: ['pot'], midTint: '#F0F2DC', front: ['pot', 'k-cellar5']
    },
    'w2-buttermill': { // 버터 들판 · 프레첼 풍차길
        bg: 'w2Backdrop_buttermill', height: 1000, feet: 540, sun: [869, 130, 420, '#FFFDE8', 0.26], rays: 0, lights: [], rim: '#FFF8CC', haze: '214,234,236', fog: 0.17, shade: 0, mote: '#FFFFFF', moteKind: 'petal', grade: ['120,190,220', '60,80,70'], vig: 0.1, bgTint: '#F0FBFF|#BFE0E0|0.20', veil: '220,236,240,.20', beam: 0.5,
        ground: { kind: 'layers', layers: [['w-mill', -24, 0.9, '#E8FFE8']], lip: 26, deep: '50,34,40' }, plat: { kind: 'mixed', piece: 'w-mill', tint: '#E6FFE0', s: 0.8, top: 30, h: 64, shape: 'turf', dim: 0.45, edge: 'rgba(255,255,226,.95)', ew: 3.4, lw: 2.4, under: 0.34 }, mid: ['pot', 'pot'], midTint: '#D8F0E0', front: ['reed', 'bush1']
    },
    'w2-cellar': { // 다시피움 발효 저장고
        bg: 'w2Backdrop_cellar', height: 1000, feet: 530, sun: [1108, 43, 380, '#FFD08A', 0.44], rays: 1.0, lights: [[61, 261, 40], [337, 239, 40], [504, 261, 40], [569, 326, 36], [1238, 174, 40], [1694, 130, 40], [1885, 348, 40], [2096, 348, 40], [1977, 282, 60]], rim: '#FFCB8C', haze: '86,110,84', fog: 0.16, shade: 0.1, mote: '#FFE6C0', moteKind: 'dust', grade: ['20,60,64', '10,30,36'], vig: 0.32, bgTint: '#BCC4AE|#6C8A70|0.26', glowK: 1.5,
        ground: { kind: 'layers', layers: [['w-cellar', -17, 0.9, '#CCCDB4|#7A8E74|0.32']], lip: 30, deep: '12,28,32' }, plat: { kind: 'cut', piece: 'w-cellar', tint: '#E4E0C8|#8E9678|0.28', s: 0.8, top: 17, h: 58, shape: 'stone', vine: '#D8E8D8', hang: 280, dim: 0.5 }, wood: '#B4B8A4', mid: ['crates', 'pot'], midTint: '#7C9488', front: ['k-cellar0', 'k-cellar2'], decoTint: '#F4EEDC'
    },
    'w2-finalhall': { // 빈 결선장
        bg: 'w2Backdrop_finalhall', height: 1000, feet: 506, sun: [1086, 65, 340, '#FFDC96', 0.52], rays: 1.7, lights: [[799, 39, 70], [1329, 39, 70], [74, 256, 44], [321, 200, 40], [1890, 206, 40], [2096, 239, 44], [782, 358, 40], [1390, 358, 40]], rim: '#FFE0B0', haze: '214,150,150', fog: 0.12, shade: 0.05, mote: '#FFE9C0', moteKind: 'dust', grade: ['90,50,90', '50,24,50'], vig: 0.26, bgTint: '#D8C2D2|#A07C9C|0.20', glowK: 1.6,
        ground: { kind: 'layers', layers: [['w-hall', -26, 0.9, '#E8D0DA|#B08CA0|0.28']], lip: 28, deep: '36,24,54' }, plat: { kind: 'cut', piece: 'w-hall', tint: '#EED8E0|#B08CA0|0.26', s: 0.8, top: 30, h: 62, shape: 'stone', brace: '#B898A8', hang: 260, dim: 0.5 }, wood: '#C4ACB8', mid: ['pot', 'crates'], midTint: '#94809C', front: ['k-cellar3'], decoTint: '#EEDFE8'
    },
    'w2-firstoven': { // 첫 오븐 방 (빵귀신)
        bg: 'w2Backdrop_firstoven', height: 1000, feet: 490, sun: [1097, 365, 420, '#FF8436', 0.5], rays: 0.25, lights: [[87, 261, 60], [256, 265, 50], [148, 100, 44], [424, 206, 44], [2031, 206, 44], [1911, 130, 40], [619, 217, 50], [1553, 217, 50]], rim: '#FFB468', haze: '44,24,48', fog: 0.26, shade: 0.12, mote: '#FFB868', moteKind: 'dust', grade: ['60,20,40', '30,8,20'], vig: 0.42, bgTint: '#8E7080|#6A3E48|0.34', glowK: 1.5, fire: [1012, 298, 170, 115], beam: 0.5,
        ground: { kind: 'layers', layers: [['w-oven-floor', -26, 0.9, '#746078|#54405C|0.62'], ['w-oven-face', 29, 0.9, '#7C6478|#5A4058|0.45']], lip: 29, deep: '26,10,24', calm: 0.34, d0: 0.2, pool: [[1500, 620, '#FF7A2A', 0.22]] }, plat: { kind: 'cut', piece: 'w-oven-face', tint: '#D8A08C', s: 0.8, top: 0, h: 33, shape: 'stone', brace: '#A87860', hang: 250, dim: 0.5 }, wood: '#B48A78', mid: ['crates', 'pot'], midTint: '#5C4458', front: ['k-cellar0', 'k-cellar5'], decoTint: '#D8B0A0'
    }
};
// 표의 이름 → 조각. 여기 없는 이름은 그대로 조각 이름이다.
window.DREAM_SCENE_PIECES = { rock: 'ledge-end', bush: 'bush1', crates: 'crate' };
// 휴대폰에서도 새 모습(꽉 찬 화면 · 새 배경 · 카메라)을 쓸지. 실제 휴대폰에서 재 본 뒤에 true 로 바꾼다.
window.DREAM_SCENE_PHONE = false;
/* 카메라. 숫자는 배율 — 인물 키가 화면 높이의 몇 % 인지는 배율 × 16.3 이다.
   보스 등장·첫 정화의 다가가기(moments.js)는 이 배율에 곱해진다. */
window.DREAM_CAMERA = {
    walk: 1.35, talk: 1.5, charge: 1.52, release: 1.42, burst: 1.12, climb: 1.22, upper: 1.24, boss: 1.08, bossFar: .94, bossRoom: 460, heroRoom: 230,   // 보스전: 멀어지면 bossFar 까지 물러나 둘을 함께 담는다(둘 사이 + bossRoom). 주인공은 화면 끝에서 heroRoom 안쪽에
    speed: { charge: 2.2, release: 6, other: 2.6 }, // 배율이 따라붙는 빠르기
    x: 3.2, y: 4.5, foot: .76, talkFoot: .665,                      // 가로·세로로 따라붙는 빠르기, 발이 놓이는 화면 높이(대화에서는 조금 위)
    run: 95, stand: 70                              // 바라보는 쪽을 더 보여 주는 칸
};
// '그림 품질' 알아서: 한 장면이 slow ms 보다 오래 걸리는 때가 sec 초 이어지면 가볍게로 내려간다.
window.DREAM_QUALITY = { slow: 20, sec: 4, sharp: 1.334 };
(() => { // 조각을 다른 그림과 같이 처음에 불러온다. 새 모습을 쓰지 않는 휴대폰은 받지 않는다.
    if (matchMedia('(pointer:coarse)').matches && !window.DREAM_SCENE_PHONE) return;
    const shelf = { ledge: ['ledge', 'ledgeL'], harbor: ['arcade', 'pier'], plank: ['plank'], blocks: ['waterway-top'], cut: [], mixed: [] };
    const names = new Set(['beam', 'rope', 'bush1', 'bush2', 'bush3', 'brace', 'vine1', 'vine2', 'w-bread', 'firebox']), kinds = list => list.map(m => Array.isArray(m) ? m[0] : m);
    const own = n => n && !/^k-[a-z]+\d$/.test(n); // k-<꾸러미><번호> 는 둘째 밤 물건 그림(world2-props.js)에서 오려 쓴다
    for (const s of Object.values(window.DREAM_SCENES))
        for (const n of [s.sky, s.land, s.ground.top, s.ground.face, ...(s.ground.layers || []).map(l => l[0]), s.plat.piece, ...(shelf[s.plat.kind] || [s.plat.kind]), s.water, ...kinds(s.mid), ...kinds(s.front)]) if (own(n)) names.add(window.DREAM_SCENE_PIECES[n] || n);
    for (const n of names) window.DREAM_ART_V49.files['scene/' + n] = 'assets/scene/' + n + '.webp';
})();
