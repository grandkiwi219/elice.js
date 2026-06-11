import { Elice } from "./Elice.js";


/** @type {El} */
export function el(tag = undefined, attributes = {}) {

    // 내부에서 데이터 처리
    const processor = new Elice(tag, attributes);

    /**
     * @param  {...AllowedEliceChild} children 
     */
    function appendChildren(...children) {
        processor.appendChildren(children);

        return appendChildren;
    }

    // --- 

    Object.defineProperty(appendChildren, 'elice', {
        get() {
            return processor;
        }
    });

    Object.defineProperty(appendChildren, 'element', {
        get() {
            return processor.connected_node;
        }
    });

    // ---

    return appendChildren;

}
