export declare const debounce: <A extends any[]>(func: (...args: A) => void, timeout?: number) => (...args: A) => void;
export declare const stall: <A extends any[]>(func: (...args: A) => void, timeout?: number) => (...args: A) => void;
