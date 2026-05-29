import { ElAttribute, ElClass, ElProperty, ElStyle, ElTag } from "./ElProperty";


export class ElProcessor {

    static next_index = 0;
    
    /** @type {number} */
    index = -1;

    /** @type {ElTag} */
    tag;
    /** @type {ElStyle} */
    style;
    /** @type {ElClass} */
    className;

    tag_is_HTMLElement = false;
    
    /** @type {HTMLElement | undefined} */
    connected_element = undefined;


    constructor(tag, attributes) {

        let {
            xmlns,
            style,
            className,
            on,
            ref,
            states,
            ..._attributes
        } = attributes;




        this.tag = ElProcessor.__bindInitValue(tag, ElTag);

        // ---

        let tmp_xmlns = undefined;

        const tag_v = this.tag.getValue();
        switch (typeof tag_v) {
            case "string": {
                this.tag_is_HTMLElement = false;
                tmp_xmlns = ElProcessor.__decideXmlNSFromTag(tag_v);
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
                break;
            }

            default: break;
        }

        // ---


        /* 

            xmlns;
            on;
            ref;
            state;

        */


        this.style = ElProcessor.__bindInitValue(style, ElStyle);
        this.className = ElProcessor.__bindInitValue(className, ElClass);

        this.attributes = _attributes.map(att => {
            ElProcessor.__bindInitValue(att, ElAttribute);
        });

        this.index = ElProcessor.next_index++;
    }



    /**
     * @template {ElProperty} E
     * @param {*} value 
     * @param {new (val: any, fn?: function(): any) => E} ElProp 
     * @returns {E}
     */
    static __bindInitValue(value, ElProp) {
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

    /**
     * @param {string} tag 
     * @returns {ElXmlNSValue | undefined}
     */
    static __decideXmlNSFromTag(tag) {
        /** @type {ElXmlNSValue | undefined} */
        let tmp_xmlns = undefined;

        switch (tag) {
            case "svg":
                tmp_xmlns = "SVG";
                break;
        }

        return tmp_xmlns;
    }

}