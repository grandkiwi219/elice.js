/**
 * @template {(...args: any[]) => any} T
 */
export class ElReactor {

    /** @type {T} */
    #handler;

    /**
     * @param {T} handler
     */
    constructor(handler) {
        this.#handler = handler;
    }

    /**
     * @param {Parameters<T>} args
     */
    sendReaction(...args) {
        this.#handler(...args);
    }
}
