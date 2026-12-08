/* Canvas views used only by the Live sounds visualization picker. */
window.LiveSoundsViews = (() => {
    'use strict';
    const BANDS = ['delta', 'theta', 'alpha', 'beta', 'gamma'];
    const COLORS = ['#8b5cf6', '#0ea5e9', '#22c55e', '#f59e0b', '#ef4444'];
    const valid = values => Array.isArray(values) && values.length === 5 && values.every(Number.isFinite);
    const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
    const delta = (value, baseline) => valid(value) && valid(baseline) ? value.map((v, i) => (v - baseline[i]) * 100) : null;
    function setup(canvas, title) {
        const ctx = canvas.getContext('2d');
        const { width: w, height: h } = canvas;
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--color-bg') || '#fff';
        ctx.fillRect(0, 0, w, h);
        ctx.font = '16px sans-serif';
        ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--color-text-muted') || '#64748b';
        if (title) ctx.fillText(title, 32, 30);
        return { ctx, w, h };
    }
    function empty(ctx, w, h, text) {
        ctx.font = '18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(text, w / 2, h / 2);
        ctx.textAlign = 'left';
    }
    function frame(ctx, w, h, top = 54) {
        ctx.strokeStyle = '#94a3b844';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = top + (h - top - 42) * i / 4;
            ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(w - 25, y); ctx.stroke();
        }
    }
    function bands(canvas, { history, baseline }) {
        const { ctx, w, h } = setup(canvas, 'Band changes vs baseline · last 30 seconds');
        if (!valid(baseline)) { empty(ctx, w, h, 'Record a baseline to see band changes'); return; }
        frame(ctx, w, h);
        const now = Date.now(), start = now - 30000;
        const rows = history.filter(item => item.time >= start);
        BANDS.forEach((band, index) => {
            const center = 82 + index * 62;
            ctx.fillStyle = COLORS[index]; ctx.font = '14px sans-serif'; ctx.fillText(band[0].toUpperCase() + band.slice(1), 8, center + 5);
            ctx.strokeStyle = '#94a3b866'; ctx.beginPath(); ctx.moveTo(60, center); ctx.lineTo(w - 25, center); ctx.stroke();
            if (rows.length < 2) return;
            ctx.beginPath(); ctx.strokeStyle = COLORS[index]; ctx.lineWidth = 3;
            rows.forEach((item, j) => {
                const change = delta(item.values, baseline);
                if (!change) return;
                const x = 60 + (item.time - start) / 30000 * (w - 85);
                const y = center - clamp(change[index], -15, 15) * 1.6;
                if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            });
            ctx.stroke();
        });
        ctx.fillStyle = '#64748b'; ctx.font = '12px sans-serif'; ctx.fillText('±15 pp scale', w - 110, 48);
    }
    function radialPoint(index, value, cx, cy, radius) {
        const angle = -Math.PI / 2 + index * Math.PI * 2 / 5;
        return [cx + Math.cos(angle) * radius * clamp(value, 0, 1), cy + Math.sin(angle) * radius * clamp(value, 0, 1)];
    }
    function radialShape(ctx, values, cx, cy, radius, stroke, fill, width = 2) {
        if (!valid(values)) return;
        ctx.beginPath();
        values.forEach((value, index) => {
            const [x, y] = radialPoint(index, value, cx, cy, radius);
            if (!index) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke();
    }
    function trail(canvas, { history, baseline, current }) {
        const { ctx, w, h } = setup(canvas, 'Radar trail · fading recent shapes');
        const cx = w / 2, cy = h / 2 + 12, radius = 145;
        for (const level of [.25, .5, .75, 1]) radialShape(ctx, [level, level, level, level, level], cx, cy, radius, '#94a3b855', 'transparent', 1);
        BANDS.forEach((band, index) => {
            const [x, y] = radialPoint(index, 1, cx, cy, radius + 25);
            ctx.fillStyle = COLORS[index]; ctx.font = '15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(band[0].toUpperCase() + band.slice(1), x, y);
        });
        ctx.textAlign = 'left';
        if (valid(baseline)) {
            ctx.setLineDash([5, 5]); radialShape(ctx, baseline, cx, cy, radius, '#64748b', 'transparent'); ctx.setLineDash([]);
        }
        const now = Date.now();
        const samples = history.filter(item => now - item.time <= 8000 && valid(item.values));
        const step = Math.max(1, Math.floor(samples.length / 7));
        samples.filter((_, index) => index % step === 0).slice(-7).forEach((item, index, arr) => {
            const opacity = (0.12 + 0.52 * (index + 1) / arr.length).toFixed(2);
            radialShape(ctx, item.values, cx, cy, radius, `rgba(2,132,199,${opacity})`, 'transparent', 1.5);
        });
        radialShape(ctx, current, cx, cy, radius, '#0284c7', '#0ea5e933', 3);
        if (!valid(current)) empty(ctx, w, h, 'Waiting for EEG readings');
    }
    function timeline(canvas, { timeline, baseline, soundLabel }) {
        const { ctx, w, h } = setup(canvas, soundLabel ? `${soundLabel} · changes vs baseline` : 'Sound timeline');
        if (!timeline.length || !valid(baseline)) { empty(ctx, w, h, 'Start a sound after recording a baseline'); return; }
        const left = 66, right = w - 28, top = 65, bottom = h - 50;
        const duration = Math.max(30, (timeline.at(-1).time - timeline[0].time) / 1000);
        frame(ctx, w, h, top);
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(left, top); ctx.lineTo(left, bottom); ctx.stroke();
        ctx.fillStyle = '#64748b'; ctx.font = '13px sans-serif';
        ctx.fillText('Sound starts', left, h - 20); ctx.fillText(`${Math.round(duration)}s`, right - 32, h - 20);
        for (const tick of [-20, -10, 0, 10, 20]) {
            const y = top + (20 - tick) / 40 * (bottom - top);
            ctx.fillText(`${tick > 0 ? '+' : ''}${tick}`, 13, y + 4);
        }
        BANDS.forEach((band, index) => {
            ctx.strokeStyle = COLORS[index]; ctx.lineWidth = 2.5; ctx.beginPath();
            let started = false;
            timeline.forEach(item => {
                const changes = delta(item.values, baseline);
                if (!changes) return;
                const x = left + (item.time - timeline[0].time) / 1000 / duration * (right - left);
                const y = top + (20 - clamp(changes[index], -20, 20)) / 40 * (bottom - top);
                if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
            });
            ctx.stroke();
        });
    }
    function blobs(canvas, { baseline, current }) {
        const { ctx, w, h } = setup(canvas, 'Five bands · blob size tracks baseline change');
        const changes = delta(current, baseline);
        if (!changes) { empty(ctx, w, h, 'Record a baseline and connect EEG'); return; }
        BANDS.forEach((band, index) => {
            const x = 95 + index * (w - 190) / 4, y = h / 2;
            const radius = clamp(42 + changes[index] * 2.5, 16, 82);
            const glow = ctx.createRadialGradient(x, y, radius * .15, x, y, radius * 1.35);
            glow.addColorStop(0, COLORS[index] + 'dd'); glow.addColorStop(.6, COLORS[index] + '99'); glow.addColorStop(1, COLORS[index] + '00');
            ctx.beginPath(); ctx.arc(x, y, radius * 1.35, 0, Math.PI * 2); ctx.fillStyle = glow; ctx.fill();
            ctx.beginPath(); ctx.arc(x, y, radius * .82, 0, Math.PI * 2); ctx.fillStyle = COLORS[index] + '99'; ctx.fill();
            ctx.textAlign = 'center'; ctx.fillStyle = COLORS[index]; ctx.font = '16px sans-serif';
            ctx.fillText(band[0].toUpperCase() + band.slice(1), x, h - 70);
            ctx.fillText(`${changes[index] >= 0 ? '+' : ''}${changes[index].toFixed(1)} pp`, x, h - 48);
        });
        ctx.textAlign = 'left';
    }
    return { bands, trail, timeline, blobs, delta };
})();
