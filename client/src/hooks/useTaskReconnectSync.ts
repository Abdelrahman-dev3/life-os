import { useCallback, useEffect, useRef, useState } from "react";
import {
  coalesceTaskStatusUpdates,
  isRecoverableConnectionError,
  readDeferredTaskStatusUpdates,
  writeDeferredTaskStatusUpdates,
  type DeferredTaskStatus,
} from "@/lib/taskReconnectQueue";

type TaskReconnectSyncOptions = {
  userId?: number | null;
  sync: (update: DeferredTaskStatus) => Promise<unknown>;
  onRecovered?: (synced: number) => void;
};

export function useTaskReconnectSync({ userId, sync, onRecovered }: TaskReconnectSyncOptions) {
  const [queuedCount, setQueuedCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const isFlushing = useRef(false);
  const syncRef = useRef(sync);
  const onRecoveredRef = useRef(onRecovered);

  useEffect(() => {
    syncRef.current = sync;
    onRecoveredRef.current = onRecovered;
  }, [sync, onRecovered]);

  const flush = useCallback(async () => {
    if (!userId || !navigator.onLine || isFlushing.current) return;
    const queued = readDeferredTaskStatusUpdates(userId);
    if (!queued.length) return;

    isFlushing.current = true;
    setIsSyncing(true);
    const remaining: DeferredTaskStatus[] = [];
    let synced = 0;

    for (let index = 0; index < queued.length; index += 1) {
      const update = queued[index];
      try {
        await syncRef.current(update);
        synced += 1;
      } catch (error) {
        if (isRecoverableConnectionError(error)) remaining.push(...queued.slice(index));
      }
    }

    writeDeferredTaskStatusUpdates(userId, remaining);
    setQueuedCount(remaining.length);
    setIsSyncing(false);
    isFlushing.current = false;
    if (synced) onRecoveredRef.current?.(synced);
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setQueuedCount(0);
      return;
    }

    setQueuedCount(readDeferredTaskStatusUpdates(userId).length);
    if (navigator.onLine) void flush();
    const onOnline = () => void flush();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [flush, userId]);

  const defer = useCallback((update: DeferredTaskStatus) => {
    if (!userId) return;
    const next = coalesceTaskStatusUpdates(readDeferredTaskStatusUpdates(userId), update);
    writeDeferredTaskStatusUpdates(userId, next);
    setQueuedCount(next.length);
  }, [userId]);

  return { defer, flush, isSyncing, queuedCount };
}
