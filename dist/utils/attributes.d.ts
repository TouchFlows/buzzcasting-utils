export interface IFilteredAttributes {
    [key: string]: string | object;
}
export declare function attrs(attributes: NamedNodeMap): any;
export declare function filterAttributes(attributes: NamedNodeMap): IFilteredAttributes;
export declare function camelCasedProps(attributes: NamedNodeMap): IFilteredAttributes;
