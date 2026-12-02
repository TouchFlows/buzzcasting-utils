import { IMessage } from '..';
export declare function rtl(message: IMessage): {
    [key: string]: string;
};
export declare const dir: (message: IMessage) => "rtl" | "ltr";
