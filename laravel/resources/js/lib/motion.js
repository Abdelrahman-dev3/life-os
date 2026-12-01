const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export const prefersReducedMotion = () => reducedMotion.matches;

/** Cross-fades a whole-page visual change where the browser supports it. */
export function smoothly(change) {
    if (!document.startViewTransition || prefersReducedMotion()) return change();
    document.startViewTransition(change);
}
