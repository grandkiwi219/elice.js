import { Elice, EliceComment, EliceNode, EliceText, EliceType } from "./Elice.js";
import { EliceRenderPosition } from "./types/enum.js";
import { isClient } from "./utils/index.js";

// 컨셉
/* 

function defer(Promise Function, placeholder el, error el) {

    const returns placeholder el = placeholder el || new EliceNode();

    function remoteController() {
        isClient && Promise Function()
            .then((val) => {

                const result el = use Elice->#__setupChild__Dynamic(val);
    
                if (!result el) 
                    return returns placeholder el->cleanup(); // cleanup(undefined, _progressive=false);
    
                returns placeholder el info >> result el;
    
                error el->parent->children[error el->child_index] = result el;
            })
            .catch((e) => {

                console.error(e);

                if (!error el) return;
    
                returns placeholder el info >> error el;
    
                error el->parent->children[error el->child_index] = error el;
            });
    }

    return () => {

        return returns placeholder el;

        used el->render: remoteController();
    };
}

*/

/**
 * 
 * @param {() => Promise<AllowedEliceChild>} deferElGenerator 
 * @param {El | ElContent<EliceText> | ElContent<EliceComment>} [placeholderEl] 
 * @param {El | ElContent<EliceText> | ElContent<EliceComment>} [errorEl] 
 * @returns {El | ElContent<EliceText> | ElContent<EliceComment> | EliceNode<any>}
 */
export function defer(deferElGenerator, placeholderEl, errorEl) {

    /** @type {El | ElContent<EliceText> | ElContent<EliceComment> | EliceNode} */
    let returnsPlaceholderEl;
    let elice_node = false;

    decidePlaceHolder: {
        if (placeholderEl) {
            returnsPlaceholderEl = placeholderEl;
            switch (returnsPlaceholderEl.elice.type) {
                case EliceType.Elice:
                    returnsPlaceholderEl.elice.render = function(...args) {
                        Elice.prototype.render.call(this, ...args);
                        remoteController();
                    }
                    break decidePlaceHolder;
                
                case EliceType.EliceText:
                    returnsPlaceholderEl.elice.render = function(...args) {
                        EliceText.prototype.render.call(this, ...args);
                        remoteController();
                    }
                    break decidePlaceHolder;

                case EliceType.EliceComment:
                    returnsPlaceholderEl.elice.render = function(...args) {
                        EliceComment.prototype.render.call(this, ...args);
                        remoteController();
                    }
                    break decidePlaceHolder;
            }
        }

        returnsPlaceholderEl = new EliceNode();
        returnsPlaceholderEl.render = function(...args) {
            EliceNode.prototype.render.call(this, ...args);
            remoteController();
        }
        elice_node = true;
    }





    function remoteController() {
        const elice = elice_node 
            ? /** @type {EliceNode} */(returnsPlaceholderEl)
            : /** @type {El} */(returnsPlaceholderEl).elice;

        isClient && deferElGenerator()
        .then(val => {

            if (elice.isUnmounted) return;

            if (elice.parent) {

                elice.parent.__replaceChild(val, elice.child_index, elice.__dynamic_child_index);
                return;
            }

            else if (elice.__rendered_target) {

                const wrapper = new Elice();
                wrapper.appendChildren(val);

                const result = wrapper.children;
                wrapper.children = [];
                wrapper.cleanup();

                result.forEach(r => {

                    if (!r) return;

                    if (Array.isArray(r)) {
                        switch (elice.__rendered_position) {
                            case EliceRenderPosition.beforebegin:
                            case EliceRenderPosition.afterend: {
                                for (let i = r.length - 1; i >= 0; i--) {
                                    r[i].render(elice.__rendered_target, elice.__rendered_position);
                                }
                                break;
                            }

                            default: {
                                for (let i = 0; i < r.length; i++) {
                                    r[i].render(elice.__rendered_target, elice.__rendered_position);
                                }
                                break;
                            }
                        }

                        return;
                    }

                    r.parent = undefined;

                    r.render(elice.__rendered_target, elice.__rendered_position);
                });
            }

            elice.cleanup();
        })
        .catch(e => {

            if (elice.isUnmounted) return;

            console.error(e);

            if (!errorEl) return;

            if (elice.parent) {

                elice.parent.__replaceChild(errorEl, elice.child_index, elice.__dynamic_child_index);
                return;
            }

            else if (elice.__rendered_target) {

                errorEl.elice.render(elice.__rendered_target, elice.__rendered_position);
            }

            elice.cleanup();
        });
    }





    return returnsPlaceholderEl;
}
