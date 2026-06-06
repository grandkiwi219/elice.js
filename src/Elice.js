import { ElAttribute, ElClass, ElProperty, ElStyle, ElTag, ElXmlNS } from "./ElProperty";
import { ElReactor } from "./ElReactor";
import { isClient, isServer } from "./utils";


// TODO: undefined attribute -> remove, null attribute -> remain, non-value att

export class Elice {

    // TODO: 비동기 우선순위 파악용 만들 것 -> 숫자가 가장 큰 index 가 존재할 경우 작은 index 는 무시
    static #_next_index = 0;

    index = -1;


    /**
     * child index by parent
     */
    child_index = -1;
    /**
     * child index by parent
     */
    dynamic_child_index = -1;



    isMounted = false;
    isUnmounted = false;

    __mountReactor = new ElReactor(() => {
        
    });
    __unmountReactor = new ElReactor(() => {

    });



    /** @type {Elice | undefined} */
    parent = undefined;
    /** @type {Elice | undefined} */
    prevSibling = undefined;
    /** @type {Elice | undefined} */
    nextSibling = undefined;



    /** @type {ElTag} */
    tag;
    __tag_is_HTMLElement = false;
    /** @type {ElXmlNS} */
    xmlns;
    /** @type {ElStyle} */
    style;
    /** @type {ElClass} */
    className;

    /** @type {{ key: string, value: ElAttribute }[]} */
    attributes = [];



    /** @type {EliceChild[]} */
    children = [];
    /** @type {{ index: number, generator: () => boolean }[]} */
    __dynamicChildren = [];



    /** @type {HTMLElement | undefined} */
    connected_element = undefined;



    /**
     * @param {string | undefined | HTMLElement | (() => string | undefined | HTMLElement)} tag 
     * @param {Record<string, any>} attributes
     */
    constructor(tag, attributes = {}) {

        let {
            xmlns,
            style,
            className,
            on,
            ref,
            states,
            data,
            ..._attributes
        } = attributes;




        this.tag = ElProperty.__bindInitValue(tag, ElTag);

        this.xmlns = ElProperty.__bindInitValue(xmlns, ElXmlNS);
        Elice.#__setXmlNSAboutTag(this);

        this.style = ElProperty.__bindInitValue(style, ElStyle);
        this.className = ElProperty.__bindInitValue(className, ElClass);

        for (const att in _attributes) {
            this.attributes.push({ 
                key: att,
                value: ElProperty.__bindInitValue(att, ElAttribute)
            });
        }


        /* 

            on;
            ref;
            state;

        */


        this.index = Elice.#_next_index++;
    }





    /**
     * @param  {{ elice: Elice }[]} children 
     */
    appendChildren(...children) {
        const fragment = isServer 
            ? { appendChild: () => void 0 }
            : document.createDocumentFragment();

        children.forEach(Elice.setupChild(this, fragment));

        if (isClient)
            /* @ts-ignore */
            this.connected_element.appendChild(fragment);
    }
    /**
     * @param {Elice} elice 
     * @param {{ appendChild: () => void } | DocumentFragment} fragment
     * @returns {(child: { elice: Elice }) => void} 
     */
    static setupChild(elice, fragment) {
        /**
         * @param {{ elice: Elice }} child
         */
        return function setup(child) {
            if (child?.elice instanceof Elice) {
                if (child.elice.tag.isDynamic()) {

                    elice.__dynamicChildren.push({
                        index: (child.elice.dynamic_child_index = elice.__dynamicChildren.length),
                        generator: child.elice.tag.updateValue
                    });
                }
                else {
                    if (child.elice.isHidden())
                        return;
                }

                
            }
            else if (Array.isArray(child)) {
                child.forEach(setup);
            }
            else if (child === undefined || child === null || Number.isNaN(child)) {
                return;
            }
            else if (isClient && child instanceof Node) {
                // 각 노드별 처리
            }
            else {
                const content = '' + child;
                // EliceText [ txt(child); ]
            }
        }
    }





    /**
     * If tag is not undefined, return true.
     * @returns {boolean}
     */
    isHidden() {
        return !!this.tag.getValue();
    }





    toHtml() {
        return Elice.#__toHtml(this);
    }
    /**
     * @type {(elice: Elice) => string}
     */
    static #__toHtml = isServer
        ? function(elice) {
            if (elice.tag) {
                let children_str = Elice.#__toHTMLChild(elice.children);
                const tag = elice.tag.getValue(),
                    xmlns = elice.xmlns.getURI();
                    // className = elice.className.getValue(),
                    // style = elice.style.getValue();
                let attributes = '';

                for (let i = 0; i < elice.attributes.length; i++) {
                    const val = elice.attributes[i].value.getValue();

                    if (val !== undefined && val !== null && !Number.isNaN(val))
                        attributes += ' ' + elice.attributes[i].key + '="' + val + '"';
                }

                let content = tag;

                if (xmlns) content += ' xmlns="' + xmlns + '"';
                // if (className) content += ' class="' + className + '"';
                // if (style) content += ' style="' + style + '"';

                return '<' + content + '>'
                    + children_str
                + '</' + tag + '>';
            }

            return '';
        }
        : function(elice) {
            const tag = elice.tag.getValue();

            if (typeof tag === "string") {
                let children_str = Elice.#__toHTMLChild(elice.children);

                return '<' + tag + '>'
                    + children_str
                + '</' + tag + '>';
            }
            else if (tag instanceof HTMLElement) {
                return 'tag'; // - - -
            }

            return '';
        };
    /**
     * @param {EliceChild} child 
     */
    static #__toHTMLChild(child) {
        if (!child) return '';

        if (Array.isArray(child)) {
            let result = '';
            for (let i = 0; child.length; i++) {
                result += Elice.#__toHTMLChild(child);
            }
            return result;
        }

        return child.toHtml();
    }





    cleanup() {
        Elice.#__cleanup(this);
    }
    /**
     * @param {Elice} elice 
     */
    static #__cleanup(elice) {
        /* elice.connected_element.remove() */;
        elice.connected_element = undefined;

        Elice.#__cleanupChildren(elice.children);
        elice.children.length = 0;
        elice.__dynamicChildren = [];

        elice.parent
            = elice.prevSibling
            = elice.nextSibling
            = undefined;

        elice.child_index
            = elice.index
            = -1;

        elice.isUnmounted = true;
    }
    /**
     * @param {EliceChild[]} children 
     */
    static #__cleanupChildren(children) {

        while (children.length > 0) {
            const child = children.pop();

            if (!child) continue;

            if (Array.isArray(child)) {
                Elice.#__cleanupChildren(child);
                continue;
            }

            child.cleanup();
        }
    }





    /**
     * @param {Elice} elice
     */
    static #__setXmlNSAboutTag(elice) {
        let tmp_xmlns = undefined;

        const tag_v = elice.tag.getValue();
        switch (typeof tag_v) {
            case "string": {
                elice.__tag_is_HTMLElement = false;
                tmp_xmlns = ElTag.__decideXmlNS(tag_v);
                break;
            }

            case "undefined": {
                elice.__tag_is_HTMLElement = false;
                break;
            }

            case "object": {
                if (isServer)
                    throw new Error("Error! Need HTMLElement");

                if (tag_v instanceof HTMLElement) {
                    elice.__tag_is_HTMLElement = true;
                    elice.connected_element = tag_v;
                }
                else {
                    throw new Error("Need HTMLElement");
                }

                return;
            }

            default: 
                elice.__tag_is_HTMLElement = false;
                return;
        }

        if (tmp_xmlns && !elice.xmlns.getValue())
            elice.xmlns.setValue(tmp_xmlns);
    }





    static getNextIndex() {
        return this.#_next_index;
    }

}
