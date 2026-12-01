/** Fades an element in the first time it scrolls into view. */
export const vReveal = {
    mounted(element, { value }) {
        element.classList.add('reveal');
        if (value) element.style.setProperty('--reveal-delay', `${value}s`);
        if (!('IntersectionObserver' in window)) return element.classList.add('is-visible');
        element.revealObserver = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            element.classList.add('is-visible');
            element.revealObserver.disconnect();
            // Hand the element back to its own hover transition once the entrance is over.
            setTimeout(() => element.classList.remove('reveal', 'is-visible'), 700 + (value ?? 0) * 1000);
        }, { threshold: 0.15 });
        element.revealObserver.observe(element);
    },
    unmounted: element => element.revealObserver?.disconnect(),
};
