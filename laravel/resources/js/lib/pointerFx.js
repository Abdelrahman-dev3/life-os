import { prefersReducedMotion } from './motion';

/** Cards that light up under the cursor; the tilting ones also lean towards it, primary buttons lean after it. */
const GLOW = '.module-tile, .record-card, .plan-card, .project-card, .task-board-card, .hero-stat, .task-stat, .module-stat, .plan-report-card, .project-metric, .analytics-area, .analytics-panel, .billing-plan, .privacy-panel, .admin-metric, .marketing-feature-card, .quick-grid > a, .pricing-grid article, .team-summary > article';
const TILT = '.module-tile, .billing-plan, .marketing-feature-card, .pricing-grid article, .hero-stat, .admin-metric';
const MAGNET = '.module-add, .hero-primary, .marketing-nav-cta, .welcome-cta, .life-ai-button, .account-primary';
const MAX_TILT = 5;
const MAX_PULL = 5;

const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
let active = [];
let frame = 0;

function reset(element) {
    ['--rx', '--ry', '--tx', '--ty'].forEach(name => element.style.removeProperty(name));
}

function track(event) {
    const { clientX, clientY, target } = event;
    const next = [target.closest?.(GLOW), target.closest?.(MAGNET)].filter(Boolean);
    active.filter(element => !next.includes(element)).forEach(reset);
    active = next;

    for (const element of active) {
        const box = element.getBoundingClientRect();
        const x = clientX - box.left;
        const y = clientY - box.top;
        const fromCenterX = x / box.width - 0.5;
        const fromCenterY = y / box.height - 0.5;
        if (element.matches(GLOW)) {
            element.style.setProperty('--mx', `${x}px`);
            element.style.setProperty('--my', `${y}px`);
        }
        if (element.matches(TILT)) {
            element.style.setProperty('--rx', `${(-fromCenterY * MAX_TILT).toFixed(2)}deg`);
            element.style.setProperty('--ry', `${(fromCenterX * MAX_TILT).toFixed(2)}deg`);
        }
        if (element.matches(MAGNET)) {
            element.style.setProperty('--tx', `${(fromCenterX * 2 * MAX_PULL).toFixed(1)}px`);
            element.style.setProperty('--ty', `${(fromCenterY * 2 * MAX_PULL).toFixed(1)}px`);
        }
    }
}

export function startPointerFx() {
    document.addEventListener('pointermove', event => {
        if (event.pointerType !== 'mouse' || !finePointer.matches || prefersReducedMotion()) return;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => track(event));
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => {
        cancelAnimationFrame(frame);
        active.forEach(reset);
        active = [];
    });
}
