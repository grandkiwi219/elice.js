import * as CSS from "csstype";
import * as elice from "../../index.js";

// El

export interface El {
    (...children: AllowedEliceChild[]): El;
    readonly elice: elice.Elice;
    readonly element: HTMLElement | Element | undefined;
}

export interface ElContent<T> {
    (): void;
    readonly elice: T;
    readonly node: Node | undefined;
}

export interface EliceAttributes extends Record<string, any> {
    xmlns?: EliceXmlNSValue | EliceXmlNSGenerator;
    style?: EliceStyleValue | EliceStyleGenerator;
    className?: EliceClassValue | EliceClassGenerator;
    on?: /* {
        mount?: Function;
        unmount?: Function;
        update?: Function;
    } & */ Record<string, Function>;
    visible?: boolean | EliceGeneratorItem<boolean>;
    // refs?: ;
    data?: Record<string, any>;
}

export interface EliceContentAttributes extends Record <string, any> {
    /* on?: {
        mount?: Function;
        unmount?: Function;
        update?: Function;
    }; */
    visible?: boolean | EliceGeneratorItem<boolean>;
    // refs?: ;
}


// Elice

export type EliceChild = elice.Elice | elice.EliceText | elice.EliceComment;
export type EliceChildren = EliceChild | undefined | EliceChild[];

export type AllowedEliceType = Node | string | number | bigint | boolean | object | undefined | null;
export type AllowedEliceChild = AllowedEliceChild[] | AllowedDynamicEliceChild | El | ElContent<elice.EliceText> | ElContent<elice.EliceComment> | EliceChild | AllowedEliceType;
export type AllowedDynamicEliceChild = () => AllowedEliceChild;

export type AllowedNode = HTMLElement | Element | Text | Comment;


// HTML attribute

/**
 * more information is {@link https://www.w3schools.com/xml/xml_namespaces.asp here}
 */
export type EliceXmlNamespaceURI = string & {};

export interface EliceCSSStyleProperties extends CSS.Properties<string> {}


// El Generator

export type EliceGeneratorItem<T> = () => T;


// El Property

export type EliceStyleValue = EliceCSSStyleProperties | string;
export type EliceInitStyleValue = EliceCSSStyleProperties | undefined;
/** If the current environment is a browser and the target is an HTMLElement, 'init_style' exists. */
export type EliceStyleGenerator = (init_style: EliceInitStyleValue) => EliceStyleValue | undefined;

export type EliceClassValue = string[];
export type EliceInitClassValue = DOMTokenList | undefined;
/** If the current environment is a browser and the target is an HTMLElement, 'init_class' exists. */
export type EliceClassGenerator = (init_class: EliceInitClassValue) => EliceClassValue | string | undefined;

export type EliceXmlNSValue = 'MathML' | 'HTML' | 'SVG' | EliceXmlNamespaceURI;
export type EliceXmlNSGenerator = EliceGeneratorItem<EliceXmlNSValue>;

export type EliceTagValue = string | HTMLElement | Element | undefined;
export type EliceTagGenerator = EliceGeneratorItem<EliceTagValue>;





export function el(
    tag?: EliceTagValue | EliceTagGenerator,
    attribute?: EliceAttributes
): El;

export function txt(
    content?: AllowedEliceType,
    attribute?: EliceContentAttributes
): ElContent<EliceText>;

export function cmt(
    content?: AllowedEliceType,
    attribute?: EliceContentAttributes
): ElContent<EliceComment>;

export function defer(
    deferElGenerator: () => Promise<AllowedEliceChild>,
    placeholderEl?: El | ElContent<EliceText> | ElContent<EliceComment>,
    errorEl?: El | ElContent<EliceText> | ElContent<EliceComment>
): El | ElContent<EliceText> | ElContent<EliceComment> | EliceNode<any>;


export const enum EliceType {
    beforebegin = 1,
    afterbegin = 2,
    beforeend = 3,
    afterend = 4
};


export class EliceNode extends elice.EliceNode {};

export class Elice extends elice.Elice {};

export class EliceText extends elice.EliceText {};

export class EliceComment extends elice.EliceComment {};
