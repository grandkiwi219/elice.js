/**
 * @import { Elice } from "../Elice.js"
 */

/**
 * @param {Elice} elice 
 * @param {number} index 
 * @returns {EliceChild | undefined}
 */
export function __findPrevChildBy(elice, index) {

    const child = elice.children[index];

    if (child) {

        if (Array.isArray(child)) {
            return child[0].prev;
        }

        return child.prev;
    }

    // else

    for (let i = index - 1; i >= 0; i--) {
        const child = elice.children[i];

        if (child) {

            if (Array.isArray(child)) {

                for (let j = child.length - 1; j >= 0; j--) {
                    if (!child[j].isHidden()) {
                        return child[j];
                    }
                }

                continue;
            }

            if (!child.isHidden()) {
                return child;
            }
        }
    }

    return undefined;
}