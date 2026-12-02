import { CSS } from "../enums";

/**
 * The channel is created on first use rather than at import time: a module-level
 * `new BroadcastChannel(...)` throws in any context without the global (older
 * Safari, workers, SSR/jsdom), taking the whole package import down with it for
 * callers that never log anything.
 */
let logChannel: BroadcastChannel | undefined;

const channel = (): BroadcastChannel | undefined => {
  if (logChannel === undefined && typeof BroadcastChannel !== "undefined") {
    logChannel = new BroadcastChannel("logging");
  }
  return logChannel;
};

/**
 * Send Message to worker, don't block the main thread
 *
 * @param level Log Level
 *
 * @returns
 */

export const log = async (level: number | string = 0, message: any[]) => {
  channel()?.postMessage({ action: "log", level, message });
};

export const logging = {
  add: (level: number | string) =>
    channel()?.postMessage({ action: "add", level }),
  clear: () => channel()?.postMessage({ action: "delete" }),
  delete: (level: number | string) =>
    channel()?.postMessage({ action: "delete", level }),
  list: () =>
    channel()?.postMessage({
      action: "list",
      message: ["%capp%c %clogging", CSS.APP, CSS.NONE, CSS.OK],
    }),
};
