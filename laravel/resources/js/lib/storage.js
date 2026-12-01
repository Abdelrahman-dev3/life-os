/** localStorage can be missing or full (private windows, blocked site data). */
export const storage = {
    get(key) {
        try { return localStorage.getItem(key); } catch { return null; }
    },
    set(key, value) {
        try { localStorage.setItem(key, value); } catch { /* not persisted */ }
    },
    remove(key) {
        try { localStorage.removeItem(key); } catch { /* nothing to remove */ }
    },
};
