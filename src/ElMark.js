
/**
 * @template [I=boolean] initial mark type
 */
export class ElMark {

    /** @type {I} */
    #mark;

    /**
     * @param {I} init_mark
     */
    constructor(init_mark = /** @type {I} */(false)) {
        this.#mark = init_mark;
    }

    /**
     * @param {I} new_mark 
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