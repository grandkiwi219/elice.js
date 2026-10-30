
/**
 * @param {EliceChildren[]} children
 * @returns {Generator<EliceChild, void, unknown>}
 */
export function *__traverseChildren(children) {
    for (let i = 0; i < children.length; i++) {
        const child = children[i];
        if (child) {
            if (Array.isArray(child)) {
                __traverseChildChildren(child);
            }
            else {
                yield child;
            }
        }
    }
}

/**
 * @param {EliceChild[]} children
 * @returns {Generator<EliceChild, void, unknown>}
 */
export function *__traverseChildChildren(children) {
    for (let j = 0; j < children.length; j++) {
        yield children[j];
    }
}
