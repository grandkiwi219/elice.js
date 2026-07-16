import { Elice, EliceComment, EliceNode, EliceText } from "./Elice.js";
import { EliceRenderPosition } from "./types/enum.js";
import { isClient } from "./utils/index.js";


const eliceAbortErrorName = "EliceAbortError";

class EliceAbortError extends Error {
    /**
     * @param {string} message 
     */
    constructor(message = 'Aborted') {
        super(message);
        this.name = eliceAbortErrorName;
    }
}

/**
 * @param {(abortController: AbortController, EliceAbortError: new (message: string) => EliceAbortError) => Promise<AllowedEliceChild>} deferElGenerator 
 * @param {El | ElContent<EliceText> | ElContent<EliceComment>} [placeholderEl] 
 * @param {El | ElContent<EliceText> | ElContent<EliceComment>} [errorEl] 
 * @returns {Elice | EliceText | EliceComment | EliceNode<any>}
 */
export function defer(deferElGenerator, placeholderEl, errorEl) {

    /** @type {Elice | EliceText | EliceComment | EliceNode} */
    let returnsPlaceholderEl;

    const abortController = new AbortController();
    let availableAbort = true;

    if (placeholderEl) {
        /** @type {El | ElContent<EliceText> | ElContent<EliceComment>} */
        returnsPlaceholderEl = placeholderEl.elice;

        const proto_mounted = returnsPlaceholderEl.$__mounted;
        returnsPlaceholderEl.$__mounted = function(...args) {
            proto_mounted.apply(this, args);
            remoteController();
        }

        const proto_cleanup = returnsPlaceholderEl.cleanup;
        returnsPlaceholderEl.cleanup = function(...args) {
            if (availableAbort)
                abortController.abort();
            // @ts-ignore
            proto_cleanup.apply(this, args);
        }
    }
    else {
        returnsPlaceholderEl = new EliceNode();
        returnsPlaceholderEl.$__mounted = function(...args) {
            EliceNode.prototype.$__mounted.apply(this, args);
            remoteController();
        }
        returnsPlaceholderEl.cleanup = function(...args) {
            if (availableAbort)
                abortController.abort();
            // @ts-ignore
            EliceNode.prototype.$__mounted.apply(this, args);
        }
    }




    function remoteController() {

        isClient && deferElGenerator(abortController, EliceAbortError)
        .then(val => {

            availableAbort = false;

            if (returnsPlaceholderEl.isUnmounted) return;

            if (returnsPlaceholderEl.parent) {

                returnsPlaceholderEl.parent.__replaceChild(val, returnsPlaceholderEl.child_index, returnsPlaceholderEl.__dynamic_child_index);
                return;
            }

            else if (returnsPlaceholderEl.__rendered_target) {

                const wrapper = new Elice();
                wrapper.appendChildren(val);

                const result = wrapper.children;
                wrapper.children = [];
                wrapper.cleanup();

                result.forEach(r => {

                    if (!r) return;

                    if (Array.isArray(r)) {
                        switch (returnsPlaceholderEl.__rendered_position) {
                            case EliceRenderPosition.beforebegin:
                            case EliceRenderPosition.afterend: {
                                for (let i = r.length - 1; i >= 0; i--) {
                                    r[i].render(returnsPlaceholderEl.__rendered_target, returnsPlaceholderEl.__rendered_position);
                                }
                                break;
                            }

                            default: {
                                for (let i = 0; i < r.length; i++) {
                                    r[i].render(returnsPlaceholderEl.__rendered_target, returnsPlaceholderEl.__rendered_position);
                                }
                                break;
                            }
                        }

                        return;
                    }

                    r.parent = undefined;

                    r.render(returnsPlaceholderEl.__rendered_target, returnsPlaceholderEl.__rendered_position);
                });
            }

            returnsPlaceholderEl.cleanup();
        })
        .catch(e => {

            availableAbort = false;

            if (
                returnsPlaceholderEl.isUnmounted
                || e.name === "AbortError"
                || e.name === eliceAbortErrorName
            ) return;

            console.error(e);

            if (!errorEl) return;

            if (returnsPlaceholderEl.parent) {

                returnsPlaceholderEl.parent.__replaceChild(errorEl, returnsPlaceholderEl.child_index, returnsPlaceholderEl.__dynamic_child_index);
                return;
            }

            else if (returnsPlaceholderEl.__rendered_target) {

                errorEl.elice.render(returnsPlaceholderEl.__rendered_target, returnsPlaceholderEl.__rendered_position);
            }

            returnsPlaceholderEl.cleanup();
        });
    }





    return returnsPlaceholderEl;
}
