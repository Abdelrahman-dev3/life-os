export type DeferredTaskStatus = {
  taskId: number;
  status: "pending" | "in_progress" | "completed";
};

const queuePrefix = "life-os:task-status-sync:";

export function taskStatusQueueKey(userId: number) {
  return `${queuePrefix}${userId}`;
}

export function coalesceTaskStatusUpdates(queue: DeferredTaskStatus[], update: DeferredTaskStatus) {
  return [...queue.filter(item => item.taskId !== update.taskId), update];
}

export function isRecoverableConnectionError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return /failed to fetch|networkerror|network request failed|load failed|offline/i.test(message);
}

export function readDeferredTaskStatusUpdates(userId: number) {
  try {
    const raw = sessionStorage.getItem(taskStatusQueueKey(userId));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is DeferredTaskStatus => Boolean(item) && typeof item.taskId === "number" && ["pending", "in_progress", "completed"].includes(item.status));
  } catch {
    return [];
  }
}

export function writeDeferredTaskStatusUpdates(userId: number, queue: DeferredTaskStatus[]) {
  try {
    const key = taskStatusQueueKey(userId);
    if (queue.length) sessionStorage.setItem(key, JSON.stringify(queue));
    else sessionStorage.removeItem(key);
  } catch {
    // Session storage can be unavailable in restrictive browser modes.
  }
}
