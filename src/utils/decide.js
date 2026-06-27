import { EliceRenderPosition } from "../types/enum";

/**
 * @param {EliceRenderPosition} position 
 * @returns {InsertPosition}
 */
export function decideRenderPosition(position) {
    switch (position) {
        case EliceRenderPosition.beforebegin: 
            return "beforebegin";

        case EliceRenderPosition.afterbegin:
            return "afterbegin";

        case EliceRenderPosition.afterend:
            return "afterend"

        default: 
            return "beforeend";
    }
}
