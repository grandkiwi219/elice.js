
/** 
 * @type {(tag: EliceTagValue, __tag_is_HTMLElement: boolean, xmlns?: EliceXmlNamespaceURI) => HTMLElement | Element | undefined}
 */
export function __generateElement(tag, __tag_is_HTMLElement, xmlns) {

    if (__tag_is_HTMLElement) {
        return /** @type {HTMLElement} */(tag);
    }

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