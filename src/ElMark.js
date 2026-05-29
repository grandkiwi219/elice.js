/**
 * @template I 
 * @typedef {I | boolean} ElMarkType
 */

/**
 * @template I initial mark type
 */
export class ElMark {

    /** @type {ElMarkType<I>} */
    #mark = false;

    /**
     * @param {ElMarkType<I>} init_mark 
     */
    constructor(init_mark = false) {
        this.#mark = init_mark;
    }

    /**
     * @param {ElMarkType<I>} new_mark 
     */
    setMark(new_mark = true) {
        this.#mark = new_mark;
    }

    /**
     * @returns {ElMarkType<I>}
     */
    getMark() {
        return this.#mark;
    }
}
