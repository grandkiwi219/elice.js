
/**
 * @import {
 *  Elice
 * } from "../Elice.js"
 */

/** 
 * @type {(elice: Elice, tag: EliceTagValue) => HTMLElement | Element | undefined}
 */
export function __generateElement(elice, tag) {

    if (elice.__tag_is_HTMLElement) {
        return /** @type {HTMLElement} */(tag);
    }

    const xmlns_value = elice.xmlns.getValue();
    if (xmlns_value === undefined && elice.parent)
        elice.xmlns.setValue(elice.parent.xmlns.getValue());

    const xmlns = elice.xmlns.getURI();

    if (typeof tag === 'string') {
        if (xmlns) {
            return document.createElementNS((xmlns), tag);
        }
        else {
            return document.createElement(tag);
        }
    }

    return undefined;
}