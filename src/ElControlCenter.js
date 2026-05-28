
/**
 * @template G generator
 */
export class ElControlCenter {

    /**
     * @type {G | undefined}
     */
    #generator = undefined;
    /**
     * @type {boolean}
     */
    #generator_is_function = false;

    /**
     * @param {G} [generator] 
     */
    constructor(generator = undefined) {
        this.#generator_is_function = typeof generator === "function";
        this.#generator = this.#generator_is_function ? generator : undefined;
    }

    /**
     * @returns {G | undefined}
     */
    getGenerator() {
        return this.#generator;
    }

    /**
     * @param {G} [new_generator]
     */
    setGenerator(new_generator = undefined) {
        this.#generator_is_function = typeof new_generator === "function";
        this.#generator = this.#generator_is_function ? new_generator : undefined;
    }

    /**
     * @returns {boolean}
     */
    isDynamic() {
        return this.#generator_is_function;
    }

}
