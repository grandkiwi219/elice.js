import { EliceGenerator } from "./EliceGenerator.js";

/**
 * @template V value
 * @template G generator
 * @extends {EliceGenerator<G>}
 */
export class EliceProperty extends EliceGenerator {

    /**
     * @protected
     * @type {V | undefined}
     */
    _value = undefined;

    /**
     * @param {V} [value] 
     * @param {G} [generator] 
     */
    constructor(value = undefined, generator = undefined) {
        super(generator);

        this._value = value;
    }

    /**
     * @returns {typeof this._value}
     */
    getValue() {
        return this._value;
    }

    /**
     * @param {V} [new_value] 
     * @returns {boolean}
     */
    setValue(new_value = undefined) {
        this._value = new_value;
        return true;
    }

    /**
     * @returns {boolean}
     */
    updateValue() {
        if (!this.isDynamic())
            return false;

        const old_value = this._value;

        /* @ts-ignore */
        this.setValue(this.getGenerator()());

        return old_value !== this._value;
    }

    cleanup() {
        this.setValue();
        this.setGenerator();
    }
}


/** 
 * @extends {EliceProperty<any, EliceGeneratorItem<any>>}
 */
export class EliceAttribute extends EliceProperty {

    /**
     * @param {any} [value] 
     * @param {EliceGeneratorItem<any>} [generator] 
     */
    constructor(value, generator) {
        super(value, generator);
    }

}


import { convertToCSSStyleProperties, convertToKebabCase } from "./utils/index.js";

/**
 * @extends {EliceProperty<EliceCSSStyleProperties, EliceStyleGenerator>}
 */
export class EliceStyle extends EliceProperty {

    /** @type {EliceInitStyleValue | CSSStyleProperties} */
    #init_style = undefined;

    /**
     * @param {EliceStyleValue} [value] 
     * @param {EliceStyleGenerator} [generator] 
     */
    constructor(value, generator) {
        super(undefined, generator);

        this.setValue(value);
    }

    /**
     * @param {EliceInitStyleValue | CSSStyleProperties} [style]
     */
    initStyle(style = undefined) {
        this.#init_style = style;
    }

    /**
     * @returns {string}
     */
    getValueStr() {
        const val = this._value;

        if (!val) return '';

        if (typeof val === 'string') return val;

        if (typeof val === 'object') {
            let cssString = '';
            const keys = Object.keys(val);

            for (let i = 0; i < keys.length; i++) {
                const key = keys[i];
                const value = val[key];

                if (value != null && value !== '') {
                    if (cssString) cssString += ' ';
                    cssString += convertToKebabCase(key) + ': ' + value + ';';
                }
            }
            
            return cssString;
        }

        return '';
    }

    /**
     * @param {EliceStyleValue} [new_value]
     * @returns {boolean}
     */
    setValue(new_value = undefined) {
        switch (typeof new_value) {
            case "string": {
                const result = convertToCSSStyleProperties(new_value);

                if (result) this._value = result;
                else        return false;

                break;
            }

            case "object": {
                this._value = new_value/* include null */;
                break;
            }

            case "undefined": {
                this._value = undefined;
                break;
            }

            default:
                return false;
        }

        return true;
    }

    updateValue() {
        if (!this.isDynamic())
            return false;

        /* @ts-ignore */
        this.setValue(this.getGenerator()(this.#init_style));

        return true;
    }

    cleanup() {
        super.cleanup();
        this.#init_style = undefined;
    }

}


/**
 * @extends {EliceProperty<EliceClassValue, EliceClassGenerator>}
 */
export class EliceClass extends EliceProperty {

    /** @type {EliceInitClassValue} */
    #init_class = undefined;
    /** @type {string} */
    #str_value = "";

    /**
     * @param {EliceClassValue | string} [value] 
     * @param {EliceClassGenerator} [generator] 
     */
    constructor(value, generator) {
        super(undefined, generator);

        this.setValue(value);
    }

    /**
     * @param {EliceInitClassValue} [classList]
     */
    initClass(classList = undefined) {
        this.#init_class = classList;
    }

    /**
     * @returns {string}
     */
    getValueStr() {
        return this.#str_value;
    }

    /**
     * @param {EliceClassValue | string} [new_value]
     */
    setValue(new_value = undefined) {
        if (typeof new_value === "string") {
            this.#processValue(new_value);
        }

        else if (Array.isArray(new_value)) {
            this.#filterArrayValue(new_value);
        }

        else if (!new_value) {
            this.#str_value = "";
            this._value = undefined;
        }

        else
            return false;

        return true;
    }

    /**
     * @returns {boolean}
     */
    updateValue() {
        if (!this.isDynamic())
            return false;

        const old_value = this.#str_value;

        /* @ts-ignore */
        this.setValue(this.getGenerator()(this.#init_class));

        return old_value !== this.#str_value;
    }

    /**
     * @param {EliceClassValue} value 
     */
    #filterArrayValue(value) {
        this._value = value;
        this.#str_value = value.join(" ");
    }

    /**
     * @param {string} value 
     */
    #processValue(value) {
        this.#str_value = value;
        this._value = value.split(" ");
    }

    toString() {
        return this.#str_value;
    }

    cleanup() {
        super.cleanup();
        this.#init_class = undefined;
        this.#str_value = "";
    }

}


import { checkValidURL } from "./utils/index.js";

/**
 * @extends {EliceProperty<EliceXmlNSValue, EliceXmlNSGenerator>}
 */
export class EliceXmlNS extends EliceProperty {

    /** @type {EliceXmlNamespaceURI | undefined} */
    #URI = undefined;

    /**
     * @param {EliceXmlNSValue} [value] 
     * @param {EliceXmlNSGenerator} [generator] 
     */
    constructor(value, generator) {
        super(value, generator);

        this.setValue(value);
    }

    /**
     * @param {EliceXmlNSValue} [new_value] 
     */
    setValue(new_value = undefined) {
        switch (new_value) {
            case "MathML": {
                this.#URI = "http://www.w3.org/1998/Math/MathML";
                break;
            }

            case "HTML": {
                this.#URI = "http://www.w3.org/1999/xhtml";
                break;
            }

            case "SVG": {
                this.#URI = "http://www.w3.org/2000/svg";
                break;
            }

            case undefined:
            case null: {
                this.#URI = undefined;
                this._value = undefined;
                break;
            }

            default: {
                if (new_value && checkValidURL(new_value)) {
                    this.#URI = new_value;
                    break;
                }

                return false;
            }
        }

        this._value = new_value;
        return true;
    }

    updateValue() {
        if (!this.isDynamic())
            return false;

        const old_value = this.#URI;

        /* @ts-ignore */
        this.setValue(this.getGenerator()());

        return old_value !== this.#URI;
    }

    /**
     * @returns {EliceXmlNamespaceURI | undefined} 
     */
    getURI() {
        return this.#URI;
    }

    cleanup() {
        super.cleanup();
        this.#URI = undefined;
    }

}


/**
 * @extends {EliceProperty<EliceTagValue, EliceTagGenerator>}
 */
export class EliceTag extends EliceProperty {

    /**
     * @param {EliceTagValue} [value] 
     * @param {EliceTagGenerator} [generator] 
     */
    constructor(value, generator) {
        super(value, generator);
    }


    /**
     * @param {string} tag 
     * @returns {EliceXmlNSValue | undefined}
     */
    static __decideXmlNS(tag) {
        /** @type {EliceXmlNSValue | undefined} */
        let tmp_xmlns = undefined;

        switch (tag) {
            case "svg":
                tmp_xmlns = "SVG";
                break;
        }

        return tmp_xmlns;
    }

    /** 
     * @type {(tag: EliceTagValue, __tag_is_HTMLElement: boolean, xmlns?: EliceXmlNamespaceURI) => HTMLElement | Element | undefined}
     */
    static __generateElement(tag, __tag_is_HTMLElement, xmlns) {

        if (__tag_is_HTMLElement) {
            return /** @type {HTMLElement} */(tag);
        }

        if (typeof tag === 'string') {
            if (xmlns) {
                return document.createElementNS((xmlns), tag);
            }
            else {
                return document.createElement(tag);
            }
        }

        return undefined;
    }

}


/**
 * @extends {EliceProperty<boolean, EliceGeneratorItem<boolean>>}
 */
export class EliceVisible extends EliceProperty {

    /**
     * @protected
     * @type {boolean}
     */
    _value = false;

    /**
     * @param {boolean} value 
     * @param {EliceGeneratorItem<boolean>} [generator] 
     */
    constructor(value, generator) {
        super(undefined, generator);

        this.setValue(value);
    }

    /**
     * @returns {typeof this._value}
     */
    getValue() {
        return this._value;
    }

    /**
     * @param {boolean} new_value 
     * @returns {boolean}
     */
    setValue(new_value = false) {
        this._value = typeof new_value === "boolean"
            ? new_value
            : false;
        return true;
    }
}
