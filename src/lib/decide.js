import { EliceRenderPosition } from "../types/enum.js";

/**
 * @import { EliceNode } from "../Elice.js"
 */

/**
 * @param {EliceNode} elice 
 * @param {HTMLElement | Element | Text | Comment | DocumentFragment} renderTarget 
 * @param {EliceRenderPosition} position 
 */
export function __decideRender(elice, renderTarget, position = EliceRenderPosition.beforeend) {
    switch (position) {
        case EliceRenderPosition.beforebegin:
            /** @type {HTMLElement | Element | Text | Comment} */
            (renderTarget).before(/** @type {AllowedNode} */ (elice.connected_node));
            break;

        case EliceRenderPosition.afterbegin:
            /** @type {HTMLElement | Element | DocumentFragment} */ 
            (renderTarget).prepend(/** @type {AllowedNode} */ (elice.connected_node));
            break;

        case EliceRenderPosition.afterend: 
            /** @type {HTMLElement | Element | Text | Comment} */
            (renderTarget).after(/** @type {AllowedNode} */ (elice.connected_node));
            break;

        default:
            /** @type {HTMLElement | Element | DocumentFragment} */
            (renderTarget).appendChild(/** @type {AllowedNode} */ (elice.connected_node));
            break;
    }
}

/**
 * @param {string} tag 
 * @returns {EliceXmlNSValue | undefined}
 */
export function __decideXmlNS(tag) {
    /** @type {EliceXmlNSValue | undefined} */
    let tmp_xmlns = undefined;

    switch (tag) {
        case "svg":
            tmp_xmlns = "SVG";
            break;
    }

    return tmp_xmlns;
}