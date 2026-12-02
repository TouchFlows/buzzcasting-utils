import { IMessage } from '..';
interface IAttachedMedia {
    image?: string;
    background: {
        backgroundimage?: string;
    } | null;
    video?: string;
}
export declare function attachedMedia(message: IMessage): IAttachedMedia;
export {};
