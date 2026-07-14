/**
 * @import { EliceNode, Elice } from "../Elice.js"
 */

/**
 * until_index 까지 모든 EliceChildren 에 대해 변경
 * @param {EliceNode} elice 
 * @param {EliceChild | undefined} prev_target #.prev = prev_target
 * @param {number} until_index elice.next.child_index or elice.parent.children.length
 * @param {number} until_children_index elice.next.children_index
 */
export function __replaceBetweenThisAndUntilIndex(elice, prev_target, until_index, until_children_index) {
    const p_children = /** @type {Elice} */(elice.parent).children;

    if (elice.children_index > -1) {

        const p_c_children = /** @type {EliceChild[]} */(p_children[elice.child_index]);

        let uci = p_c_children.length - 1;

        let skip = false;

        if (elice.child_index === until_index) {
            if (until_children_index > -1)
                uci = until_children_index;
            skip = true;
        }

        for (let i = elice.children_index + 1; i <= uci; i++) {
            p_c_children[i].prev = prev_target;
        }

        if (skip) return;
    }

    if (until_children_index > -1) {
        const p_c_children = /** @type {EliceChild[]} */(p_children[until_index]);

        for (let i = 0; i <= until_children_index; i++) {
            p_c_children[i].prev = prev_target;
        }

        until_index--;
    }

    for (let i = elice.child_index + 1; i <= until_index; i++) {
        const p_child = p_children[i];

        if (!p_child) continue;

        if (Array.isArray(p_child)) {
            for (let j = 0; j < p_child.length; j++) {
                p_child[j].prev = prev_target;
            }
            continue;
        }

        p_child.prev = prev_target;
    }

}


/**
 * this.next 를 찾아서 할당해야할 경우
 * @param {EliceNode} elice 
 * @param {EliceChild | undefined} [prev_target=elice] > #.prev = prev_target
 */
export function __replaceAndFindNext(elice, prev_target = elice) {
    const p_children = /** @type {Elice} */(elice.parent).children;

    if (elice.children_index > -1) {
        const p_c_children = /** @type {EliceChild[]} */(p_children[elice.child_index]);

        for (let i = elice.children_index + 1; i < p_c_children.length; i++) {
            const p_c_child = p_c_children[i];

            p_c_child.prev = prev_target;

            if (!p_c_child.isHidden()) {
                elice.next = p_c_child;
                return;
            }
        }
    }

    for (let i = elice.child_index + 1; i < p_children.length; i++) {
        const p_child = p_children[i];

        if (!p_child) continue;

        if (Array.isArray(p_child)) {
            for (let j = 0; j < p_child.length; j++) {
                const real_p_child = p_child[j];

                real_p_child.prev = prev_target;

                if (!real_p_child.isHidden()) {
                    elice.next = real_p_child;
                    return;
                }
            }
            continue;
        }

        p_child.prev = prev_target;

        if (!p_child.isHidden()) {
            elice.next = p_child;
            return;
        }
    }
}
