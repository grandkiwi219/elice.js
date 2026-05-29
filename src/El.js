import { ElProcessor } from "./ElProcessor";


export function el(tag, attributes) {

    // 내부에서 데이터 처리
    let processor = new ElProcessor(tag, attributes);

    


    function appendChildren() {

    }

    // --- 

    appendChildren.getElice = () => processor;
    appendChildren.getElement = () => processor.connected_element;

    // or

    Object.defineProperty(appendChildren, 'elice', {
        get() {
            return processor;
        },
        configurable: true
    });

    Object.defineProperty(appendChildren, 'element', {
        get() {
            return processor.connected_element;
        },
        configurable: true
    });

    // ---

    return appendChildren;

}