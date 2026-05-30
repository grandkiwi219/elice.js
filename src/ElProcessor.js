import { ElMark } from "./ElMark";
import { ElAttribute, ElClass, ElProperty, ElStyle, ElTag, ElXmlNS } from "./ElProperty";


export class ElProcessor {

    static #_next_index = 0;

    index = -1;



    child_index = -1;



    is_mounted = new ElMark();



    /** @type {ElProcessor | undefined} */
    parent = undefined;
    /** @type {ElProcessor | undefined} */
    nextSibling = undefined;
    /** @type {ElProcessor | undefined} */
    prevSibling = undefined;



    /** @type {ElTag} */
    tag;
    tag_is_HTMLElement = false;
    /** @type {ElStyle} */
    style;
    /** @type {ElClass} */
    className;

    /** @type {ElAttribute[]} */
    attributes;



    /** @type {(ElProcessor | undefined)[]} */
    children = [];



    /** @type {HTMLElement | undefined} */
    connected_element = undefined;



    /**
     * @param {string | undefined | HTMLElement} tag 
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

        this.attributes = _attributes.map(att => {
            ElProperty.__bindInitValue(att, ElAttribute);
        });


        /* 

            on;
            ref;
            state;

        */


        this.index = ElProcessor.#_next_index++;
    }





    /**
     * If tag is not undefined, return true.
     * @returns {boolean}
     */
    isHidden() {
        return !!this.tag.getValue();
    }

    cleanup() {

    }





    #__setXmlNSAboutTag() {
        let tmp_xmlns = undefined;

        const tag_v = this.tag.getValue();
        switch (typeof tag_v) {
            case "string": {
                this.tag_is_HTMLElement = false;
                tmp_xmlns = ElTag.__decideXmlNS(tag_v);
                break;
            }

            case "undefined": {
                this.tag_is_HTMLElement = false;
                break;
            }

            case "object": {
                try {

                    if (tag_v instanceof HTMLElement) {
                        this.tag_is_HTMLElement = true;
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
                return this.tag_is_HTMLElement = false;
        }

        if (!this.xmlns.getValue())
            this.xmlns.setValue(tmp_xmlns);
    }





    static getNextIndex() {
        return this.#_next_index;
    }

}