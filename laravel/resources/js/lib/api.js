import { dataEpoch } from './offlineData';

const BASE = '/api/v1';

export class ApiError extends Error {
    constructor(message, { status = 0, errors = {}, isOffline = false } = {}) {
        super(message);
        this.status = status;
        this.errors = errors;
        this.isOffline = isOffline;
    }
}

const hooks = { onUnauthorized: () => {}, accountId: () => '' };
export const configureApi = options => Object.assign(hooks, options);

const csrfToken = () => decodeURIComponent(document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/)?.[1] ?? '');

async function request(method, path, body, canRetry = true) {
    const headers = { Accept: 'application/json' };
    if (method === 'GET') {
        headers['X-Life-Account'] = String(hooks.accountId());
        headers['X-Life-Epoch'] = dataEpoch();
    } else {
        headers['X-XSRF-TOKEN'] = csrfToken();
        if (body !== undefined) headers['Content-Type'] = 'application/json';
    }

    let response;
    try {
        response = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), credentials: 'same-origin' });
    } catch {
        throw new ApiError('تعذر الاتصال بالخادم. تحقق من الإنترنت ثم أعد المحاولة.', { isOffline: true });
    }

    // The shell may come from the offline cache, so the CSRF cookie can be missing or stale once.
    if (response.status === 419 && canRetry) {
        await fetch(`${BASE}/auth/me?refresh=1`, { headers: { Accept: 'application/json' }, credentials: 'same-origin', cache: 'no-store' }).catch(() => {});

        return request(method, path, body, false);
    }
    if (response.status === 401) hooks.onUnauthorized();

    const payload = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) throw new ApiError(Object.values(payload?.errors ?? {})[0]?.[0] ?? payload?.message ?? 'حدث خطأ غير متوقع. أعد المحاولة.', { status: response.status, errors: payload?.errors });

    return payload;
}

export const api = {
    get: path => request('GET', path),
    post: (path, body = {}) => request('POST', path, body),
    put: (path, body) => request('PUT', path, body),
    patch: (path, body) => request('PATCH', path, body),
    delete: path => request('DELETE', path),
};
