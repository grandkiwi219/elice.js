import * as CSS from "csstype";
import { Elice, EliceComment, EliceText } from "../Elice";

declare global {

    // El

    interface El {
        (...children: AllowedEliceChild[]): El;
        readonly elice: EliceChild;
        readonly element: HTMLElement | Element | undefined;
    }

    interface ElContent {
        (): void;
        readonly elice: EliceChild;
        readonly node: Node | undefined;
    }

    interface ElAttributes extends Record<string, any> {
        xmlns?: ElXmlNSValue | (() => ElXmlNSValue);
        style?: ElStyleValue | (() => ElStyleValue);
        className?: ElClassValue | (() => ElClassValue);
        // on?: ;
        // ref?: ;
        // states?: ;
        // data?: ;
    }


    // Elice

    type EliceChild = Elice | EliceText | EliceComment;
    type EliceChildren = EliceChild | undefined | EliceChild[];

    type AllowedEliceType = Node | string | number | bigint | boolean | object | undefined | null;
    type AllowedEliceChild = AllowedEliceChild[] | AllowedDynamicEliceChild | El | ElContent | EliceChild | AllowedEliceType;
    type AllowedDynamicEliceChild = () => AllowedEliceChild;

    type AllowedNode = HTMLElement | Element | Text | Comment;


    // HTML attribute
    
    /**
     * more information is {@link https://www.w3schools.com/xml/xml_namespaces.asp here}
     */
    type ElXmlNamespaceURI = string & {};

    interface ElCSSStyleProperties extends CSS.Properties<string> {}


    // El Generator

    type ElGeneratorItem<T> = () => T;


    // El Property

    type ElStyleValue = ElCSSStyleProperties | string;
    type ElInitStyleValue = ElCSSStyleProperties | undefined;
    /** If the current environment is a browser and the target is an HTMLElement, 'init_style' exists. */
    type ElStyleGenerator = (init_style: ElInitStyleValue) => ElStyleValue | undefined;

    type ElClassValue = string[];
    type ElInitClassValue = DOMTokenList | undefined;
    /** If the current environment is a browser and the target is an HTMLElement, 'init_class' exists. */
    type ElClassGenerator = (init_class: ElInitClassValue) => ElClassValue | string | undefined;

    type ElXmlNSValue = 'MathML' | 'HTML' | 'SVG' | ElXmlNamespaceURI;
    type ElXmlNSGenerator = ElGeneratorItem<ElXmlNSValue>;

    type ElTagValue = string | HTMLElement | Element | undefined;
    type ElTagGenerator = ElGeneratorItem<ElTagValue>;

    type ElLiveElementValue = HTMLElement;
    type ElLiveElementGenerator = ElGeneratorItem<ElLiveElementValue>;


    // El Node

    type ElNodeType = "element" | "text" | "comment";

}
