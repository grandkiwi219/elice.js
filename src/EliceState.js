import { EliceRefBase } from "./EliceRef.js";

/**
 * @import { EliceNode } from "./Elice.js"
 */


/**
 * @template T
 * @param {T} initial_state 
 * @returns 
 */
export function createState(initial_state) {
    return new EliceState(initial_state);
}

/**
 * @template T
 */
export class EliceState extends EliceRefBase {

    /**
     * @type {Set<WeakRef<EliceNode>>} 
     */
    #connected_elice = new Set();

    /** @type {T} */
    #state;
    /** @type {"string" | "number" | "bigint" | "boolean" | "symbol" | "undefined" | "object" | "function"} */
    #typeof_state;
    
    /**
     * @param {T} initial_state 
     */
    constructor(initial_state) {
        super();

        this.#state = initial_state;
        this.#typeof_state = typeof initial_state;
    }

    /** 
     * @param {WeakRef<EliceNode>} elice 
     */
    __connectElice(elice) {
        this.#connected_elice.add(elice);
    }

    /** 
     * @param {WeakRef<EliceNode>} elice 
     */
    __disconnectElice(elice) {
        this.#connected_elice.delete(elice);
    }

    get value() {
        return this.#state;
    }

    /**
     * @param {T} new_state 
     */
    set value(new_state) {

        const t = typeof new_state;

        if (t === this.#typeof_state) {
            
            if (t === 'object') {
                this.#updateState(new_state, t);
            }
            else if (!Object.is(this.#state, new_state)) {
                this.#updateState(new_state, t);
            }
        }
        else {
            this.#updateState(new_state, t);
        }
    }

    /**
     * @param {T} new_state 
     */
    #updateState(new_state, typeof_new_state = typeof new_state) {
        this.#state = new_state;
        this.#typeof_state = typeof_new_state;

        this.#connected_elice.forEach(el => {
            const elice = el.deref();

            if (elice) {
                elice.reload();
            }
            else {
                this.#connected_elice.delete(el);
            }
        });
    }
}
