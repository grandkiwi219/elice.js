import { EliceNode } from "./Elice.js";
import { isClient } from "./utils/index.js";


const eliceParentErrorName = 'EliceParentError';
const eliceParentErrorMessage = 'Can\'t find parent Elice.';

class EliceParentError extends Error {
    /**
     * @param {string} message 
     */
    constructor(message = eliceParentErrorMessage) {
        super(message);
        this.name = eliceParentErrorName;
    }
}

/**
 * @template {AllowedEliceChild} T
 * @param {(abortController: AbortController) => Promise<AllowedEliceChild>} deferGenerator 
 * @param {T} [placeholder]
 * @param {AllowedEliceChild | ((reason: Error) => AllowedEliceChild)} [error] 
 * @returns {[T, EliceNode<any, any>]}
 */
export function defer(deferGenerator, placeholder, error) {

    const abortController = new AbortController();
    let availableAbort = true;

    const placeholderDataNode = new EliceNode();
    placeholderDataNode.$__mounted = function(...args) {
        if (this.isMounted) return;
        
        this.isMounted = true;
        // @ts-ignore
        this.life_events.mount.executeAll();
        remoteController();
    }
    placeholderDataNode.cleanup = function(...args) {
        // @ts-ignore
        EliceNode.prototype.cleanup.apply(this, args);

        if (availableAbort)
            abortController.abort(), availableAbort = false;
    }




    function remoteController() {

        isClient && deferGenerator(abortController)
        .then(val => {

            availableAbort = false;

            if (placeholderDataNode.isUnmounted) return;

            if (placeholderDataNode.parent) {

                placeholderDataNode.parent.__replaceChild(val, placeholderDataNode.child_index, placeholderDataNode.__dynamic_child_index);
                return;
            }

            placeholderDataNode.cleanup();

            throw new EliceParentError;
        })
        .catch(e => {

            if (!error) return console.error(e);

            availableAbort = false;

            if (placeholderDataNode.isUnmounted) return;

            if (placeholderDataNode.parent) {

                /** @type {AllowedEliceChild} */
                let error_comp;

                if (typeof error === 'function') {
                    error_comp = error(e);
                }
                else {
                    error_comp = error;
                    console.error(e);
                }

                placeholderDataNode.parent.__replaceChild(error_comp, placeholderDataNode.child_index, placeholderDataNode.__dynamic_child_index);
                return;
            }

            placeholderDataNode.cleanup();

            throw new EliceParentError;
        });
    }





    return [/** @type {T} */(placeholder), placeholderDataNode];
}
