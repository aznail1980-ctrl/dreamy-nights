'use strict';
// UI dimensions are independent of the 1440 x 810 world simulation.
// fill: the stage takes the whole window. Between 4:3 and 2.4:1 nothing is left over; beyond that the rest stays dark.
window.dreamViewport = function ({ width, height, coarse, fill = false, left = 0, right = 0, top = 0, bottom = 0 }) {
    const availableW = Math.max(1, width - (coarse ? 0 : left + right));
    const availableH = Math.max(1, height - (coarse ? 0 : top + bottom));
    const portrait = coarse && availableH > availableW;
    const w = coarse || fill ? availableW : Math.min(1920, availableW);
    const h = availableH;
    const scale = portrait ? w / 1440 : Math.min(w / 1440, h / 810);
    const stageHeight = coarse ? h / scale : fill ? Math.min(1080, h / scale) : 810;
    const stageWidth = coarse && !portrait ? w / scale : fill && !portrait ? Math.min(1944, w / scale) : 1440;
    return { scale, stageHeight, stageWidth, width: stageWidth * scale, height: stageHeight * scale,
        touchSize: 44 / scale, portrait, coarse };
};
// Which part of the world is on screen. x, y = the world point at the top left corner; zoom 1 shows W x H of it (W x H = the stage).
// push = { x, y, k }: a short move towards one world point, multiplied on top of the zoom.
window.dreamView = function (x, y, zoom = 1, push = null, W = 1440, H = 810) {
    const w = W / zoom, h = H / zoom, k = push?.k || 1, px = push ? (push.x - x) * zoom : 0, py = push ? (push.y - y) * zoom : 0;
    return {
        zoom, W, H, w, h, left: x, right: x + w, top: y, bottom: y + h,
        toScreen: (wx, wy) => ({ x: px + ((wx - x) * zoom - px) * k, y: py + ((wy - y) * zoom - py) * k }),
        pushed(c) { if (k !== 1) { c.translate(px, py); c.scale(k, k); c.translate(-px, -py); } },
        world(c) { c.scale(zoom, zoom); c.translate(-x, -y); }
    };
};
