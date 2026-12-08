/* Shared relative-band radar for the live view and saved segment snapshots. */
window.LiveSoundsRadar = (() => {
    'use strict';
    const BANDS = ['delta', 'theta', 'alpha', 'beta', 'gamma'];
    const NS = 'http://www.w3.org/2000/svg';
    const mean = readings => BANDS.map(band => {
        const values = readings.map(reading => reading?.[`${band}_rel`]).filter(value => typeof value === 'number' && Number.isFinite(value));
        return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
    });
    const hasValues = values => Array.isArray(values) && values.every(value => value !== null && Number.isFinite(value));
    const element = (name, attributes = {}, content) => {
        const node = document.createElementNS(NS, name);
        Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, String(value)));
        if (content !== undefined) node.textContent = content;
        return node;
    };
    const point = (index, value) => {
        const angle = -Math.PI / 2 + index * 2 * Math.PI / BANDS.length;
        const radius = 66 * Math.max(0, Math.min(1, value));
        return [90 + radius * Math.cos(angle), 90 + radius * Math.sin(angle)];
    };
    const polygon = values => values.map((value, index) => point(index, value).join(',')).join(' ');

    function render(container, { baseline, current, currentLabel = 'Live', compact = false }) {
        const baselineReady = hasValues(baseline);
        const currentReady = hasValues(current);
        const svg = element('svg', { viewBox: '0 0 180 180', class: `live-radar${compact ? ' live-radar--compact' : ''}`, role: 'img', 'aria-label': `${baselineReady ? 'Baseline' : 'No baseline'} and ${currentReady ? currentLabel : 'no current'} relative band power radar` });
        svg.appendChild(element('title', {}, 'Relative EEG band power radar'));
        for (const level of [0.25, 0.5, 0.75, 1]) {
            svg.appendChild(element('polygon', { points: polygon(BANDS.map(() => level)), class: 'live-radar__grid' }));
        }
        BANDS.forEach((band, index) => {
            const [x, y] = point(index, 1);
            svg.appendChild(element('line', { x1: 90, y1: 90, x2: x, y2: y, class: 'live-radar__axis' }));
            const [labelX, labelY] = point(index, 1.25);
            svg.appendChild(element('text', { x: labelX, y: labelY, class: 'live-radar__label', 'text-anchor': 'middle', 'dominant-baseline': 'middle' }, band[0].toUpperCase() + band.slice(1)));
        });
        if (baselineReady) svg.appendChild(element('polygon', { points: polygon(baseline), class: 'live-radar__baseline' }));
        if (currentReady) svg.appendChild(element('polygon', { points: polygon(current), class: 'live-radar__current' }));
        container.replaceChildren(svg);
    }
    return { BANDS, mean, render };
})();
