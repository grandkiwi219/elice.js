import { ElGenerator } from "./ElGenerator.js";

/**
 * @template V value
 * @template G generator
 * @extends {ElGenerator<G>}
 */
export class ElProperty extends ElGenerator {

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
     * @returns {V | undefined}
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

        return old_value === this._value;
    }

    cleanup() {
        this.setValue();
        this.setGenerator();
    }



    /**
     * @template {ElProperty} E
     * @param {*} value 
     * @param {new (val: any, fn?: function(): any) => E} ElProp 
     * @returns {E}
     */
    static __bindInitValue(value, ElProp) {
        let val, fn;
        if (typeof value === "function") {
            val = value();
            fn = value;
        }
        else {
            val = value;
            fn = undefined;
        }
        return new ElProp(val, fn);
    }

}


/** 
 * @extends {ElProperty<any, ElGeneratorItem<any>>}
 */
export class ElAttribute extends ElProperty {

    /**
     * @param {any} [value] 
     * @param {ElGeneratorItem<any>} [generator] 
     */
    constructor(value, generator) {
        super(value, generator);
    }

}


import { convertToCSSStyleProperties, convertToKebabCase, isServer } from "./utils/index.js";

/**
 * @extends {ElProperty<ElCSSStyleProperties, ElStyleGenerator>}
 */
export class ElStyle extends ElProperty {

    /** @type {ElInitStyleValue | CSSStyleProperties} */
    #init_style = undefined;

    /**
     * @param {ElStyleValue} [value] 
     * @param {ElStyleGenerator} [generator] 
     */
    constructor(value, generator) {
        super(undefined, generator);

        this.setValue(value);
    }

    /**
     * @param {ElInitStyleValue | CSSStyleProperties} [style]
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
     * @param {ElStyleValue} [new_value]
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
 * @extends {ElProperty<ElClassValue, ElClassGenerator>}
 */
export class ElClass extends ElProperty {

    /** @type {ElInitClassValue} */
    #init_class = undefined;
    /** @type {string} */
    #str_value = "";

    /**
     * @param {ElClassValue | string} [value] 
     * @param {ElClassGenerator} [generator] 
     */
    constructor(value, generator) {
        super(undefined, generator);

        this.setValue(value);
    }

    /**
     * @param {ElInitClassValue} [classList]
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
     * @param {ElClassValue | string} [new_value]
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
     * @param {ElClassValue} value 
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
 * @extends {ElProperty<ElXmlNSValue, ElXmlNSGenerator>}
 */
export class ElXmlNS extends ElProperty {

    /** @type {ElXmlNamespaceURI | undefined} */
    #URI = undefined;

    /**
     * @param {ElXmlNSValue} [value] 
     * @param {ElXmlNSGenerator} [generator] 
     */
    constructor(value, generator) {
        super(value, generator);

        this.setValue(value);
    }

    /**
     * @param {ElXmlNSValue} [new_value] 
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
     * @returns {ElXmlNamespaceURI | undefined} 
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
 * @extends {ElProperty<ElTagValue, ElTagGenerator>}
 */
export class ElTag extends ElProperty {

    /**
     * @param {ElTagValue} [value] 
     * @param {ElTagGenerator} [generator] 
     */
    constructor(value, generator) {
        super(value, generator);
    }


    /**
     * @param {string} tag 
     * @returns {ElXmlNSValue | undefined}
     */
    static __decideXmlNS(tag) {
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
     * @type {(tag: ElTagValue, xmlns?: ElXmlNamespaceURI) => HTMLElement | Element | undefined}
     */
    static __generateElement(tag, xmlns) {
        const type = typeof tag;

        switch (type) {
            case 'string': {
                if (xmlns) {
                    return document.createElementNS((xmlns), /** @type {string} */(tag));
                }
                else {
                    return document.createElement(/** @type {string} */(tag));
                }
            }

            case 'object': {
                if (tag instanceof HTMLElement) {
                    return tag;
                }
                
                return undefined;
            }

            default: return undefined;
        }
    }

}
