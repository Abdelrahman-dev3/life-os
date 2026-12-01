import { storage } from './storage';

const STATUSES = ['pending', 'in_progress', 'review', 'completed'];
const keyFor = userId => `life-os:task-status-sync:${userId}`;

export function readQueue(userId) {
    try {
        const parsed = JSON.parse(storage.get(keyFor(userId)) ?? '[]');

        return Array.isArray(parsed) ? parsed.filter(item => item && Number.isInteger(item.taskId) && STATUSES.includes(item.status)) : [];
    } catch {
        return [];
    }
}

export function writeQueue(userId, queue) {
    if (queue.length) storage.set(keyFor(userId), JSON.stringify(queue));
    else storage.remove(keyFor(userId));
}

/** Only the latest status of a task is worth sending. */
export const coalesce = (queue, update) => [...queue.filter(item => item.taskId !== update.taskId), update];
