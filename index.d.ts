import * as CSS from "csstype";
import { Elice, EliceNode, EliceComment, EliceText, EliceContent } from "./src/Elice.js";
import { EliceRefBase } from "./src/EliceRef.js";

declare global {

    // El

    interface El {
        (...children: AllowedEliceChild[]): El;
        readonly elice: Elice;
        readonly element: HTMLElement | Element | undefined;
    }

    interface ElContent<T> {
        (): void;
        readonly elice: T;
        readonly node: Node | undefined;
    }

    interface EliceAttributes extends Record<string, any> {
        xmlns?: EliceXmlNSValue | EliceXmlNSGenerator;
        style?: EliceStyleValue | EliceStyleGenerator;
        className?: EliceClassValue | EliceClassGenerator;
        on?: 
            EliceOnLife<Elice>
            & EliceOn<keyof HTMLElementEventMap>
            & EliceOnString;
        visible?: boolean | EliceGeneratorItem<boolean>;
        refs?: EliceRefListValue;
        data?: Record<string, any>;
    }

    interface EliceContentAttributes<E extends EliceNode<Node, any>> extends Record <string, any> {
        on?: EliceOnLife<E>;
        visible?: boolean | EliceGeneratorItem<boolean>;
        refs?: EliceRefListValue;
    }

    // Elice Event

    type EliceOnListener<K extends keyof HTMLElementEventMap> = (ev: HTMLElementEventMap[K]) => any;

    type EliceOn<K extends keyof HTMLElementEventMap> = { 
        [P in K]?: EliceOnValue<K>; 
    }

    type EliceOnValue<K extends keyof HTMLElementEventMap> = 
        EliceOnListener<K>
        | [EliceOnListener<K>] 
        | [
            EliceOnListener<K>, 
            undefined | useCaptureBoolean | AddEventListenerOptions | (() => useCaptureBoolean | AddEventListenerOptions)
        ]
        | [
            () => EliceOnListener<K> | undefined, 
            undefined | useCaptureBoolean | AddEventListenerOptions | (() => useCaptureBoolean | AddEventListenerOptions),
            true
        ];


    type EliceOnListenerString = (ev: Event) => any
    
    type EliceOnString = {
        [x: string]: EliceOnStringValue;
    }

    type EliceOnStringValue = 
        EliceOnListenerString
        | [EliceOnListenerString]
        | [
            EliceOnListenerString, 
            undefined | useCaptureBoolean | AddEventListenerOptions | (() => useCaptureBoolean | AddEventListenerOptions)
        ]
        | [
            () => EliceOnListenerString | undefined, 
            undefined | useCaptureBoolean | AddEventListenerOptions | (() => useCaptureBoolean | AddEventListenerOptions),
            true
        ];


    type useCaptureBoolean = boolean;

    type CustomEventKey = string & {};


    // Elice Life Event

    type EliceLifeEventType = "mount" | "unmount" | "update";

    type EliceOnLife<E extends EliceNode<Node, any>> 
        = QRecord<EliceLifeEventType, EliceOnLifeListenerValue<E>>;

    type EliceOnLifeListener<E extends EliceNode<Node, any>> = (this: E) => any;

    type EliceOnLifeListenerValue<E extends EliceNode<Node, any>> =
        EliceOnLifeListener<E> 
        | [EliceOnLifeListener<E>]
        | [() => EliceOnLifeListener<E> | undefined, true]
        | [() => EliceOnLifeListener<E> | undefined, any, true]


    // Elice Ref

    type EliceRefListValue = EliceRefBase[] | Set<EliceRefBase>;
    type EliceRefListGenerator = EliceGeneratorItem<EliceRefListValue>;


    // Elice

    type EliceChild = Elice | EliceText | EliceComment | EliceContent<Node, any> | EliceNode<Node, any>;
    type EliceChildren = EliceChild | undefined | EliceChild[];

    type AllowedEliceType = Node | string | number | bigint | boolean | object | undefined | null;
    type AllowedEliceChild = AllowedEliceChild[] | AllowedDynamicEliceChild | El | ElContent<EliceText> | ElContent<EliceComment> | EliceChild | AllowedEliceType;
    type AllowedDynamicEliceChild = () => AllowedEliceChild;

    type AllowedNode = HTMLElement | Element | Text | Comment | ChildNode;


    // HTML attribute
    
    /**
     * more information is {@link https://www.w3schools.com/xml/xml_namespaces.asp here}
     */
    type EliceXmlNamespaceURI = string & {};

    interface EliceCSSStyleProperties extends CSS.Properties<string> {}


    // El Generator

    type EliceGeneratorItem<T> = () => T;


    // El Property

    type EliceStyleValue = EliceCSSStyleProperties | string | null;
    type EliceInitStyleValue = EliceCSSStyleProperties | {};
    /** If the current environment is a browser and the target is an HTMLElement, 'init_style' exists. */
    type EliceStyleGenerator = (init_style: EliceInitStyleValue) => EliceStyleValue | undefined;

    type EliceClassValue = string[];
    type EliceInitClassValue = string[] | undefined;
    /** If the current environment is a browser and the target is an HTMLElement, 'init_class' exists. */
    type EliceClassGenerator = (init_class: EliceInitClassValue) => EliceClassValue | string | null | undefined;

    type EliceXmlNSValue = 'MathML' | 'HTML' | 'SVG' | EliceXmlNamespaceURI;
    type EliceXmlNSGenerator = EliceGeneratorItem<EliceXmlNSValue | undefined>;

    type EliceTagValue = string | HTMLElement | Element | undefined;
    type EliceTagGenerator = EliceGeneratorItem<EliceTagValue>;


    // utils

    type QRecord<K extends keyof any, T> = { [P in K]?: T; };
}
