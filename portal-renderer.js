'use strict';
/* Illustrated region doors. The painted frame stays grounded; only its light moves. */
(() => {
    window.DREAM_ART_V49.files.dreamPortalV4202 = 'assets/dreamPortalV4202.webp';
    const R = window.DreamRenderer.prototype;
    const palettes = {
        tide: ['#99e8e9', '#285b85'], waterway: ['#99e8e9', '#285b85'],
        garden: ['#c9edaf', '#3d7567'], trail: ['#c9edaf', '#3d7567'],
        observatory: ['#dfc9ff', '#61529a'], archive: ['#f7cfad', '#806087'],
        boss: ['#ffc9b2', '#7d536c']
    };
    function opening(c) {
        c.beginPath();
        c.moveTo(-49, -29);
        c.lineTo(-46, -111);
        c.bezierCurveTo(-45, -180, 45, -180, 46, -111);
        c.lineTo(49, -29);
        c.closePath();
    }
    R.portal = function (x, destination, left = false, locked = false, y = this.G, theme = '') {
        const r = this.r, c = this.ctx;
        if (x < r.view.left - 150 || x > r.view.right + 150 || y < r.view.top - 20 || y - 275 > r.view.bottom) return;
        const t = r.settings.reducedMotion ? 0 : r.clock;
        // Match the interaction radius, including elevated doors.
        const near = Math.abs(r.player.x - x) < 90 && Math.abs(r.player.y - y) < 65;
        const [light, deep] = locked ? ['#bdafcb', '#4f4667'] : (palettes[theme] || ['#aeece3', '#3c7591']);
        const breath = r.settings.reducedMotion ? 1 : .91 + Math.sin(t * 1.7 + x) * .09;
        c.save();
        c.translate(x, y);
        this.ellipse(0, 4, 85, 10, '#26384c35');
        // A small ground reflection ties the doorway to the platform.
        this.ellipse(0, 1, near && !locked ? 85 : 68, 9, light + (locked ? '20' : '4d'));
        c.save();
        c.globalAlpha = locked ? .35 : (near ? .95 : .65) * breath;
        this.glow(0, -101, near ? 130 : 111, light);
        c.restore();

        c.save();
        opening(c);
        c.clip();
        const mist = c.createLinearGradient(-35, -166, 35, -25);
        mist.addColorStop(0, deep + 'eb');
        mist.addColorStop(.5, light + (locked ? '66' : 'ce'));
        mist.addColorStop(1, deep + 'c7');
        c.fillStyle = mist;
        c.fillRect(-53, -183, 106, 162);
        this.glow(0, -95, 79, light);
        if (!locked) {
            // Soft travelling ribbons and stars, clipped inside the actual arch.
            c.lineCap = 'round';
            for (let i = 0; i < 4; i++) {
                const yy = -27 - ((t * 18 + i * 38) % 155);
                c.beginPath();
                c.moveTo(-58, yy + 14);
                c.bezierCurveTo(-12, yy - 15, 15, yy + 24, 60, yy - 5);
                c.strokeStyle = i % 2 ? '#ffefc44a' : '#e5fff966';
                c.lineWidth = i % 2 ? 2 : 5;
                c.stroke();
            }
            for (let i = 0; i < 9; i++) {
                const yy = -33 - ((t * (10 + i % 3) + i * 19) % 139);
                this.star(Math.sin(i * 2.4 + t * .28) * 35, yy, i % 3 === 0 ? 3 : 1.5, '#fff5d3');
            }
        }
        c.restore();

        const frame = this.images.dreamPortalV4202;
        // The source has transparent padding; its painted doorstep meets y = 0.
        c.save();
        if (locked) c.globalAlpha = .76;
        if (frame) c.drawImage(frame, -96, -213, 192, 218);
        c.restore();
        if (locked) {
            // A readable seal, without relying on emoji/font support.
            this.ellipse(0, -96, 21, 21, '#44374ded');
            c.strokeStyle = '#efdec7';
            c.lineWidth = 2;
            c.beginPath();
            c.arc(0, -100, 6, Math.PI, 0);
            c.stroke();
            this.round(-9, -100, 18, 15, 4, '#efdec7');
            this.ellipse(0, -94, 2, 2, '#635572');
        } else if (near) {
            this.star(0, -100, 12, '#fff4c9', -.1);
            this.star(0, -100, 5, '#ffffff');
        }

        // Do not pin an offscreen door's name over an unrelated part of the scene.
        c.restore();
        if (near && r.asking || x < r.view.left || x > r.view.right) return;
        const shelf = r.state.map === 11 && Math.abs(x - 1650) < 60; // the great oven's door stands under the terrace: its name keeps clear of what is up there
        if (shelf && r.player.y < y - 150) return;
        const touch = window.matchMedia?.('(pointer: coarse)').matches;
        this.plate(destination, x, y - (shelf ? 150 : 208), { keep: true, dim: locked, sub: locked ? '단서를 찾으면 열려요' : near ? touch ? '이동 버튼으로 들어가기' : 'E · 들어가기' : '지역 이동' });
    };
})();
