import { ElAttribute, ElClass, ElProperty, ElStyle, ElTag, ElXmlNS } from "./ElProperty";


export class ElProcessor {

    static #_next_index = 0;

    index = -1;



    /** @type {ElTag} */
    tag;
    /** @type {ElStyle} */
    style;
    /** @type {ElClass} */
    className;



    children = [];



    tag_is_HTMLElement = false;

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




        this.tag = ElProcessor.#__bindInitValue(tag, ElTag);

        this.xmlns = ElProcessor.#__bindInitValue(xmlns, ElXmlNS);
        this.#__setXmlNSAboutTag();

        this.style = ElProcessor.#__bindInitValue(style, ElStyle);
        this.className = ElProcessor.#__bindInitValue(className, ElClass);

        this.attributes = _attributes.map(att => {
            ElProcessor.#__bindInitValue(att, ElAttribute);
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
        return !!this.tag;
    }





    #__setXmlNSAboutTag() {
        let tmp_xmlns = undefined;

        const tag_v = this.tag.getValue();
        switch (typeof tag_v) {
            case "string": {
                this.tag_is_HTMLElement = false;
                tmp_xmlns = ElProcessor.#__decideXmlNSAboutTag(tag_v);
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





    /**
     * @param {string} tag 
     * @returns {ElXmlNSValue | undefined}
     */
    static #__decideXmlNSAboutTag(tag) {
        /** @type {ElXmlNSValue | undefined} */
        let tmp_xmlns = undefined;

        switch (tag) {
            case "svg":
                tmp_xmlns = "SVG";
                break;
        }

        return tmp_xmlns;
    }

    /**
     * @template {ElProperty} E
     * @param {*} value 
     * @param {new (val: any, fn?: function(): any) => E} ElProp 
     * @returns {E}
     */
    static #__bindInitValue(value, ElProp) {
        let v, f;
        if (typeof value === "function") {
            v = value();
            f = value;
        }
        else {
            v = value;
            f = undefined;
        }
        return new ElProp(v, f);
    }





    static getNextIndex() {
        return this.#_next_index;
    }

}