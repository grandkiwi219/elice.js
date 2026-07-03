import { EliceGenerator } from "./EliceGenerator.js";

/**
 * @import { EliceNode } from "./Elice.js"
 */


export function createRef() {
    return new EliceRef();
}

export class EliceRefBase {
    
    /** 
     * @abstract
     */
    __connectElice(elice) {
        
    }

    /**
     * @abstract 
     */
    __disconnectElice(elice) {
        
    }
}

export class EliceRef {
    /**
     * @type {EliceNode | undefined} 
     */
    #connected_elice = undefined;

    get elice() {
        return this.#connected_elice;
    }

    /** 
     * @param {EliceNode} elice
     */
    __connectElice(elice) {
        this.#connected_elice = elice;
    }

    /**
     * @param {EliceNode} [elice]  
     */
    __disconnectElice(elice) {
        this.#connected_elice = undefined;
    }
}

export class EliceRefList {

    /** @type {EliceNode} */
    #connected_elice;
    
    /** @type {Set<EliceRefBase>} */
    #list = new Set();

    /** @type {EliceGenerator<EliceRefListGenerator>} */
    generator = new EliceGenerator();

    /**
     * @param {EliceNode} elice
     */
    constructor(elice) {
        this.#connected_elice = elice;
    }

    /** 
     * @param {EliceRefListValue} value 
     */
    #setValue(value) {
        if (Array.isArray(value)) {
            for (let i = 0; i < value.length; i++) {
                value[i].__connectElice(this.#connected_elice);
                this.#list.add(value[i]);
            }
        }
        else {
            value.forEach(i => i.__connectElice(this.#connected_elice));
            this.#list = value;
        }
    }

    /**
     * @param {EliceRefListValue | EliceRefListGenerator} refs 
     */
    init(refs) {
        if (typeof refs === "function") {
            this.#setValue(refs());
            this.generator.setGenerator(refs);
        }
        else {
            this.#setValue(refs);
            this.generator.setGenerator();
        }
    }

    update() {
        if (this.generator.isDynamic()) {
            const result = /** @type {EliceRefListGenerator} */(this.generator.getGenerator())();

            if (Array.isArray(result)) {
                const new_set = new Set();

                for (let i = 0; i < result.length; i++) {
                    result[i].__connectElice(this.#connected_elice);
                    new_set.add(result[i]);
                }

                this.#disconnectDifferenceBy(new_set);
                this.#list = new_set;
                return;
            }

            this.#disconnectDifferenceBy(result);
            result.forEach(i => i.__connectElice(this.#connected_elice));
            this.#list = result;
        }
    }

    /**
     * @param {Set<EliceRefBase>} new_set 
     */
    #disconnectDifferenceBy(new_set) {
        for (const diff of this.#list.difference(new_set))
            diff.__disconnectElice(this.#connected_elice);
    }

    cleanup() {
        /* @ts-ignore */
        this.#connected_elice = undefined;
        this.generator.setGenerator();

        this.#list.forEach(i => i.__disconnectElice(this.#connected_elice));
        /* @ts-ignore */
        this.#list = undefined;
    }
}
