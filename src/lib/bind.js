/**
 * @import { EliceProperty } from "../EliceProperty.js"
 */

/**
 * @template {EliceProperty} E
 * @param {*} value 
 * @param {new (val: any, fn?: function(): any) => E} ElProp 
 * @returns {E}
 */
export function __bindInitValue(value, ElProp) {
    let val, fn;
    if (typeof value === "function") {
        val = value();
        fn = value;
    }
    else {
        val = value;
        fn = undefined;
    }
    return new ElProp(val, fn);
}
