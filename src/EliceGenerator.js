
/**
 * @template G generator
 */
export class EliceWildGenerator {

    /**
     * @protected
     * @type {G | undefined}
     */
    $__generator = undefined;
    /**
     * @protected
     * @type {boolean}
     */
    $__generator_is_function = false;

    /**
     * @param {G} [generator] 
     * @param {boolean} [generator_is_function=false] 
     */
    constructor(generator = undefined, generator_is_function = false) {
        this.$__generator_is_function = generator_is_function;
        this.$__generator = generator;
    }

    /**
     * @returns {G | undefined}
     */
    getGenerator() {
        return this.$__generator;
    }

    /**
     * @param {G} [new_generator]
     * @param {boolean} [new_generator_is_function=typeof new_generator === 'function'] 
     */
    setGenerator(new_generator = undefined, new_generator_is_function = (typeof new_generator === 'function')) {
        this.$__generator_is_function = new_generator_is_function;
        this.$__generator = new_generator;
    }

    /**
     * @returns {boolean}
     */
    isDynamic() {
        return this.$__generator_is_function;
    }

}

/**
 * @template G generator
 * @extends {EliceWildGenerator<G>}
 */
export class EliceGenerator extends EliceWildGenerator {

    /**
     * @param {G} [generator] 
     */
    constructor(generator = undefined) {
        super(generator, typeof generator === "function");
    }

    /**
     * @param {G} [new_generator]
     */
    setGenerator(new_generator = undefined) {
        this.$__generator_is_function = typeof new_generator === "function";
        this.$__generator = new_generator;
    }

}
