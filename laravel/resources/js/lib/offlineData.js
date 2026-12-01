import { storage } from './storage';

const EPOCH_KEY = 'life-os-data-epoch';
const CACHE = 'life-os-data';

/** Reads carry the epoch; the service worker refuses to store one from before the last clear. */
export const dataEpoch = () => storage.get(EPOCH_KEY) ?? '0';

/** Removes the offline copy of private data, on sign-in, sign-out and expired sessions. */
export async function clearOfflineData() {
    const epoch = String(Date.now());
    storage.set(EPOCH_KEY, epoch);
    if (!('caches' in window)) return;
    try {
        await caches.delete(CACHE);
        await (await caches.open(CACHE)).put('/__life-epoch', new Response(epoch));
    } catch { /* storage unavailable: nothing was cached either */ }
}
