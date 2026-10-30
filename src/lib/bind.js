import { EliceLifeEvent } from "../EliceEvent.js";

/**
 * @import { EliceNode } from "../Elice.js"
 */

/**
 * @import { EliceProperty } from "../EliceProperty.js"
 */


/**
 * @template {EliceProperty} E
 * @param {*} value 
 * @param {new (val: any, fn?: function(): any) => E} ElProp 
 * @returns {E}
 */
export function __bindInitProperty(value, ElProp) {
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

/**
 * @param {*} value 
 * @param {EliceProperty} ElProp 
 */
export function __bindInitValue(value, ElProp) {
    if (typeof value === "function") {
        ElProp.setGenerator(value);
        ElProp.updateValue();
    }
    else {
        ElProp.setValue(value);
        ElProp.setGenerator(undefined);
    }
}

/**
 * @template {EliceNode<any>} T
 * @param {EliceNode<any>} elice 
 * @param {EliceLifeEventType} life_event_name 
 * @param {EliceOnLifeListenerValue<T>} [life_event] 
 */
export function __bindLifeEvent(elice, life_event_name, life_event) {
    if (life_event) {
        if (Array.isArray(life_event)) {
            // @ts-ignore
            elice.life_events[life_event_name].set(life_event, new EliceLifeEvent(elice, ...life_event))
        }
        else {
            elice.life_events[life_event_name].set(life_event, new EliceLifeEvent(elice, life_event));
        }
    }
}
