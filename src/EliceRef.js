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
    __connectElice(elice) {}

    /**
     * @abstract 
     */
    __disconnectElice(elice) {}
}

export class EliceRef extends EliceRefBase {
    /**
     * @type {WeakRef<EliceNode> | undefined} 
     */
    #connected_elice = undefined;

    get elice() {
        return this.#connected_elice ? this.#connected_elice.deref() : undefined;
    }

    /** 
     * @param {WeakRef<EliceNode>} elice
     */
    __connectElice(elice) {
        this.#connected_elice = elice;
    }

    /**
     * @param {WeakRef<EliceNode>} [elice]
     */
    __disconnectElice(elice) {
        this.#connected_elice = undefined;
    }
}

export class EliceRefList {

    /** @type {WeakRef<EliceNode>} */
    #connected_elice;
    
    /** @type {Set<EliceRefBase>} */
    #list = new Set();

    /** @type {EliceGenerator<EliceRefListGenerator>} */
    generator = new EliceGenerator();

    /**
     * @param {EliceNode} elice
     */
    constructor(elice) {
        this.#connected_elice = new WeakRef(elice);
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

                const differences = this.#disconnectDifferenceBy(new_set);

                const updated = !!differences || this.#list.size - differences !== new_set.size;

                this.#list = new_set;

                return updated;
            }

            const differences = this.#disconnectDifferenceBy(result);

            const updated = !!differences || this.#list.size - differences !== result.size;

            result.forEach(i => i.__connectElice(this.#connected_elice));
            this.#list = result;

            return updated;
        }

        return false;
    }

    /**
     * @param {Set<EliceRefBase>} new_set 
     */
    #disconnectDifferenceBy(new_set) {
        let differences = 0;
        for (const diff of this.#list.difference(new_set))
            differences += 1, 
            diff.__disconnectElice(this.#connected_elice);
        return differences;
    }

    cleanup() {
        this.#list.forEach(i => i.__disconnectElice(this.#connected_elice));
        /* @ts-ignore */
        this.#list = undefined;
        
        /* @ts-ignore */
        this.#connected_elice = undefined;
        this.generator.setGenerator();
    }
}
