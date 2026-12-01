import { describe, expect, it } from "vitest";
import { coalesceTaskStatusUpdates, isRecoverableConnectionError } from "../client/src/lib/taskReconnectQueue";

describe("deferred task status synchronization", () => {
  it("keeps only the latest deferred status for each task", () => {
    const queue = coalesceTaskStatusUpdates([{ taskId: 7, status: "completed" }, { taskId: 9, status: "pending" }], { taskId: 7, status: "pending" });
    expect(queue).toEqual([{ taskId: 9, status: "pending" }, { taskId: 7, status: "pending" }]);
  });

  it("retries only connection failures after reconnecting", () => {
    expect(isRecoverableConnectionError(new TypeError("Failed to fetch"))).toBe(true);
    expect(isRecoverableConnectionError(new Error("FORBIDDEN"))).toBe(false);
  });
});
