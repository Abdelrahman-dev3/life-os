/* Runs before first paint (an external file, so the production CSP allows it). Keep in sync with resources/js/lib/appearance.js. */
(function () {
    var root = document.documentElement;
    try {
        var theme = localStorage.getItem('life-os-theme');
        var size = localStorage.getItem('life-os-font-size');
        var isDark = theme === 'dark' || (theme !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
        root.classList.toggle('dark', isDark);
        root.dataset.fontSize = size === 'sm' || size === 'lg' ? size : 'md';
    } catch (error) {
        root.dataset.fontSize = 'md';
    }
})();
