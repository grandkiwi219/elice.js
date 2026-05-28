

export function el(tag, attributes) {

    let processor = undefined;
    // => new ElProcessor(tag);
    // => 내부에서 데이터 처리

    const {
        xmlns,
        style,
        className,
        on,
        ref,
        states,
        ..._attributes
    } = attributes;

    // processor.setXmlns().setClassName().setStyle().setEvent().setRef().setState()
    // 등


    function appendChildren() {

    }

    // --- 

    appendChildren.getElement = () => processor;
    appendChildren.getOrigin = () => 0; // processor.connected_element

    // or

    Object.defineProperty(appendChildren, 'element', {
        get() {
            return processor;
        }
    });

    Object.defineProperty(appendChildren, 'origin', {
        get() {
            // return processor.connected_element;
        }
    });

    // ---

    return appendChildren;

}