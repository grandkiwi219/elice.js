import { ElMark } from "./ElMark";
import { ElAttribute, ElClass, ElProperty, ElStyle, ElTag, ElXmlNS } from "./ElProperty";
import { ElReactor } from "./ElReactor";
import { isServer } from "./utils";


export class Elice {

    static #_next_index = 0;

    index = -1;



    child_index = -1;



    isMounted = new ElMark(false);
    isUnmounted = new ElMark(false);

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
    /** @type {ElStyle} */
    style;
    /** @type {ElClass} */
    className;

    /** @type {ElAttribute[]} */
    attributes;



    /** @type {(EliceChild | EliceChild[])[]} */
    children = [];
    /** @type {{ index: number, generator: ElGeneratorItem<Elice> }[]} */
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
            ..._attributes
        } = attributes;




        this.tag = ElProperty.__bindInitValue(tag, ElTag);

        this.xmlns = ElProperty.__bindInitValue(xmlns, ElXmlNS);
        Elice.#__setXmlNSAboutTag(this);

        this.style = ElProperty.__bindInitValue(style, ElStyle);
        this.className = ElProperty.__bindInitValue(className, ElClass);

        this.attributes = _attributes
            .map(att => ElProperty.__bindInitValue(att, ElAttribute));


        /* 

            on;
            ref;
            state;

        */


        this.index = Elice.#_next_index++;
    }





    appendChildren(...children) {

    }





    toHtml() {
        return Elice.#__toHtml(this.tag, this.children);
    }

    /**
     * If tag is not undefined, return true.
     * @returns {boolean}
     */
    isHidden() {
        return !!this.tag.getValue();
    }

    cleanup() {
        /* this.connected_element.remove() */;
        this.connected_element = undefined;

        Elice.#__cleanupChildren(this.children);
        this.children.length = 0;
        this.__dynamicChildren = [];

        this.parent
            = this.prevSibling
            = this.nextSibling
            = undefined;

        this.child_index
            = this.index
            = -1;

        this.isUnmounted.setMark(true);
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





    /**
     * @param {(EliceChild | EliceChild[])[]} children 
     */
    static #__cleanupChildren(children) {

        // - - -

        while (children.length > 0) {
            const child = children.pop();

            if (!child) continue;

            if (Array.isArray(child)) {
                children.push(...child);
                continue;
            }

            child.cleanup();
        }
    }

    /**
     * @param {ElTag} tag
     * @param {(EliceChild | EliceChild[])[]} children
     */
    static #__toHtml = isServer
        ? function(tag, children) {
            if (tag) {
                let children_str = '';
                children // 순회 하면서 children_str 에 추가

                return '<' + tag + '>'
                    + children_str
                + '</' + tag + '>';
            }

            return '';
        }
        : function(tag, children) {
            if (typeof tag === "string") {
                return 'tag'; // - - -
            }
            else if (tag instanceof HTMLElement) {
                return 'tag'; // - - -
            }

            return '';
        };





    static getNextIndex() {
        return this.#_next_index;
    }

}