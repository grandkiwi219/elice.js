
const lifeline_symbol_name = 'elice_lifeline';

/**
 * @param {*} elice 
 * @param {Node} target 
 */
export function __setLifeline(elice, target) {
    Object.defineProperty(target, (elice.__symbol || (elice.__symbol = Symbol(lifeline_symbol_name))), {
        enumerable: false,
        configurable: true,
        get() {
            if (elice && elice.__symbol) {
                return undefined;
            }
            return undefined;
        }
    });
}

/**
 * @param {*} elice 
 * @param {Node | undefined} [target] 
 */
export function __unsetLifeline(elice, target) {
    if (target && elice.__symbol) {
        delete target[elice.__symbol];
    }
}

/**
 * @param {*} elice 
 */
export function __deleteLifelineTube(elice) {
    if (elice.__symbol) 
        elice.__symbol = undefined;
}
