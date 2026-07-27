/**
 * reload 시 발생하는 쓰레기 요소 임시 보관
 *  @type {EliceChild[]} 
 */
let __garbageChildren = [];

/**
 * @param {EliceChild} child 
 */
export function __allocateGarbage(child) {
    __garbageChildren.push(child);
}

/**
 * @param {EliceChild[]} children
 */
export function __allocateGarbageList(children) {
    __garbageChildren.push(...children);
}


/**
 * __garbageChildren 에 모인 children 값들을 cleanup 메소드로 정리
 */
export function __cleanupGarbage() {
    const gc = __garbageChildren;

    for (let i = 0; i < gc.length; i++) {
        gc[i].cleanup(undefined, true);
    }

    __garbageChildren = [];
}