import { EliceRenderPosition } from "../types/enum.js";

/**
 * @import { EliceNode } from "../Elice.js"
 */

const {
    beforebegin,
    afterbegin,
    beforeend,
    afterend
} = EliceRenderPosition;

/**
 * @param {EliceNode} elice 
 * @param {AllowedNode | DocumentFragment} renderTarget 
 * @param {EliceRenderPosition} position
 */
export function __decideRender(elice, renderTarget, position) {
    switch (position) {
        case beforebegin:
            /** @type {HTMLElement | Element | Text | Comment} */
            (renderTarget).before(/** @type {AllowedNode} */ (elice.connected_node));
            return;

        case afterbegin:
            /** @type {HTMLElement | Element | DocumentFragment} */ 
            (renderTarget).prepend(/** @type {AllowedNode} */ (elice.connected_node));
            return;

        case beforeend:
            /** @type {HTMLElement | Element | DocumentFragment} */
            (renderTarget).appendChild(/** @type {AllowedNode} */ (elice.connected_node));
            return;

        case afterend: 
            /** @type {HTMLElement | Element | Text | Comment} */
            (renderTarget).after(/** @type {AllowedNode} */ (elice.connected_node));
            return;

        default:
            /** @type {HTMLElement | Element | DocumentFragment} */
            (renderTarget).appendChild(/** @type {AllowedNode} */ (elice.connected_node));
            return;
    }
}

/**
 * @param {AllowedNode} renderTarget 
 * @param {EliceRenderPosition} position
 * @returns {ChildNode | null}
 */
export function __decideHydrateTarget(renderTarget, position) {
    switch (position) {
        case beforebegin:
            return renderTarget.previousSibling;

        case afterbegin:
            return renderTarget.firstChild;

        case beforeend:
            return renderTarget.lastChild;

        case afterend:
            return renderTarget.nextSibling;
        
        default: return null;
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