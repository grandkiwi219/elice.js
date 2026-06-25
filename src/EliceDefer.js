import { Elice, EliceNode } from "./Elice.js";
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
 * @param {El} [placeholderEl] 
 * @param {El} [errorEl] 
 */
export function defer(deferElGenerator, placeholderEl, errorEl) {

    /** @type {El | EliceNode} */
    let returnsPlaceholderEl;
    let elice_node = false;

    if (placeholderEl) {
        returnsPlaceholderEl = placeholderEl;
        returnsPlaceholderEl.elice.render = function(...args) {
            Elice.prototype.render.call(this, ...args);
            remoteController();
        }
    }
    else {
        returnsPlaceholderEl = new EliceNode();
        returnsPlaceholderEl.render = remoteController;
        elice_node = true;
    }





    function remoteController() {
        isClient && deferElGenerator()
        .then(val => {





        })
        .catch(e => {

            console.error(e);

            if (!errorEl) return;

            if (elice_node) {

                /** @type {EliceNode} */
                (returnsPlaceholderEl);
                errorEl.elice;

                return;
            }

            /** @type {El} */
            (returnsPlaceholderEl).elice;
            errorEl.elice;

            // 데이터 이전 method 만들어진 후 게속
        });
    }





    return () => {

        return returnsPlaceholderEl;
    };
}
