import { ElMark } from "./ElMark";
import { ElAttribute, ElClass, ElProperty, ElStyle, ElTag, ElXmlNS } from "./ElProperty";
import { ElReactor } from "./ElReactor";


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
        this.#__setXmlNSAboutTag();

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

    /**
     * If tag is not undefined, return true.
     * @returns {boolean}
     */
    isHidden() {
        return !!this.tag.getValue();
    }

    cleanup() {
        this.connected_element/* .remove() */;
        this.connected_element = undefined;

        this.children.forEach(function recursiveChildren(child) {
            if (child) {
                if (Array.isArray(child))
                    child.forEach(recursiveChildren);
                else
                    child.cleanup();
            }
        });
        this.children = [];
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





    #__setXmlNSAboutTag() {
        let tmp_xmlns = undefined;

        const tag_v = this.tag.getValue();
        switch (typeof tag_v) {
            case "string": {
                this.__tag_is_HTMLElement = false;
                tmp_xmlns = ElTag.__decideXmlNS(tag_v);
                break;
            }

            case "undefined": {
                this.__tag_is_HTMLElement = false;
                break;
            }

            case "object": {
                try {

                    if (tag_v instanceof HTMLElement) {
                        this.__tag_is_HTMLElement = true;
                        this.connected_element = tag_v;
                    }
                    else {
                        throw new Error("Need HTMLElement");
                    }

                } catch (error) {
                    throw new Error("Error! Need HTMLElement");
                }
                return;
            }

            default: 
                return this.__tag_is_HTMLElement = false;
        }

        if (tmp_xmlns && !this.xmlns.getValue())
            this.xmlns.setValue(tmp_xmlns);
    }





    static getNextIndex() {
        return this.#_next_index;
    }

}