import { reactive } from 'vue';

export const toasts = reactive([]);
let nextId = 1;

function show(kind, title, { description } = {}) {
    const id = nextId++;
    toasts.push({ id, kind, title, description });
    setTimeout(() => { const index = toasts.findIndex(item => item.id === id); if (index >= 0) toasts.splice(index, 1); }, 4500);
}

export const toast = {
    success: (title, options) => show('success', title, options),
    error: (title, options) => show('error', title, options),
    message: (title, options) => show('message', title, options),
};
