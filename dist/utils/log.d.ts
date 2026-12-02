/**
 * Send Message to worker, don't block the main thread
 *
 * @param level Log Level
 *
 * @returns
 */
export declare const log: (level: number | string | undefined, message: any[]) => Promise<void>;
export declare const logging: {
    add: (level: number | string) => void | undefined;
    clear: () => void | undefined;
    delete: (level: number | string) => void | undefined;
    list: () => void | undefined;
};
