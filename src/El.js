import { EliceNode, Elice, EliceComment, EliceText } from "./Elice.js";


/**
 * @param {EliceTagValue | EliceTagGenerator} [tag=undefined] 
 * @param {EliceAttributes} [attributes={}] 
 * @returns {El}
 */
export function el(tag = undefined, attributes = {}) {

    // 내부에서 데이터 처리
    const processor = new Elice(tag, attributes);

    /**
     * @param  {...AllowedEliceChild} children 
     */
    function appendChildren(...children) {
        processor.appendChildrenArr(children);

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

/**
 * @param {AllowedEliceType} [content=undefined] 
 * @param {EliceContentAttributes} [attributes={}] 
 * @returns {ElContent<EliceText>}
 */
export function txt(content = undefined, attributes = {}) {
    return createContent(EliceText, content, attributes);
}

/**
 * @param {AllowedEliceType} [content=undefined] 
 * @param {EliceContentAttributes} [attributes={}] 
 * @returns {ElContent<EliceComment>}
 */
export function cmt(content = undefined, attributes = {}) {
    return createContent(EliceComment, content, attributes);
}



/**
 * @template {EliceNode} T
 * @param {new (content: AllowedEliceType, attributes: EliceContentAttributes) => T} elice
 * @param {AllowedEliceType} [content=undefined]
 * @param {EliceContentAttributes} [attributes={}] 
 * @returns {ElContent<T>}
 */
function createContent(elice, content = undefined, attributes = {}) {
    const processor = new elice(content, attributes);

    const result = () => undefined;

    // --- 

    Object.defineProperty(result, 'elice', {
        get() {
            return processor;
        }
    });

    Object.defineProperty(result, 'node', {
        get() {
            return processor.connected_node;
        }
    });

    // ---

    return result;
}
