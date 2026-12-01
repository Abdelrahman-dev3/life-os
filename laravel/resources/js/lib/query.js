import { computed, onScopeDispose, reactive, toValue, watch } from 'vue';
import { api } from './api';
import { toast } from './toast';

/** Shared read cache keyed by API path: cached data shows at once and refreshes in the background. */
const entries = new Map();

function entryFor(key) {
    if (!entries.has(key)) entries.set(key, reactive({ data: undefined, error: null, isFetching: false, observers: 0, run: 0 }));

    return entries.get(key);
}

async function load(key) {
    const entry = entryFor(key);
    const run = ++entry.run;
    entry.isFetching = true;
    try {
        const data = await api.get(key);
        if (run === entry.run) Object.assign(entry, { data, error: null });
    } catch (error) {
        if (run === entry.run) entry.error = error;
    } finally {
        if (run === entry.run) entry.isFetching = false;
    }
}

export function useQuery(path, enabled = true) {
    const key = computed(() => (toValue(enabled) ? toValue(path) : null));

    watch(key, (next, previous) => {
        if (previous) entryFor(previous).observers -= 1;
        if (!next) return;
        entryFor(next).observers += 1;
        load(next);
    }, { immediate: true });
    onScopeDispose(() => { if (key.value) entryFor(key.value).observers -= 1; });

    const entry = computed(() => (key.value ? entryFor(key.value) : null));

    return reactive({
        data: computed(() => entry.value?.data),
        isLoading: computed(() => Boolean(entry.value) && entry.value.data === undefined && !entry.value.error),
        isError: computed(() => Boolean(entry.value?.error) && entry.value.data === undefined),
        refetch: () => (key.value ? load(key.value) : undefined),
        setData: update => { if (entry.value) entry.value.data = update(entry.value.data); },
    });
}

/** Refreshes every query whose path starts with one of the prefixes. */
export function invalidate(...prefixes) {
    const jobs = [];
    for (const [key, entry] of entries) {
        if (!prefixes.some(prefix => key === prefix || key.startsWith(`${prefix}/`) || key.startsWith(`${prefix}?`))) continue;
        if (entry.observers > 0) jobs.push(load(key));
        else entries.delete(key);
    }

    return Promise.all(jobs);
}

export function clearQueries() {
    for (const [key, entry] of entries) {
        Object.assign(entry, { data: undefined, error: null, isFetching: false, run: entry.run + 1 });
        if (entry.observers <= 0) entries.delete(key);
    }
}

export function useMutation(action, { onSuccess, onError = error => toast.error(error.message) } = {}) {
    const state = reactive({ isPending: false, variables: undefined, mutate });

    async function mutate(variables) {
        Object.assign(state, { isPending: true, variables });
        try {
            const result = await action(variables);
            await onSuccess?.(result, variables);

            return result;
        } catch (error) {
            onError(error, variables);
        } finally {
            state.isPending = false;
        }
    }

    return state;
}
