
/**
 * @template [I=boolean] initial mark type
 */
export class EliceMark {

    /** @type {I} */
    #mark;

    /**
     * @param {I} [init_mark=false]
     */
    constructor(init_mark = /** @type {I} */(false)) {
        this.#mark = init_mark;
    }

    /**
     * @param {I} [new_mark=true] 
     */
    setMark(new_mark = /** @type {I} */(true)) {
        this.#mark = new_mark;
    }

    /**
     * @returns {I}
     */
    getMark() {
        return this.#mark;
    }
}
