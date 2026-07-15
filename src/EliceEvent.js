import { EliceWildGenerator } from "./EliceGenerator.js";

/**
 * @import {
 *  Elice,
 *  EliceNode
 * } from "./Elice.js"
 */

export class EliceEvent {

    /** @type {Elice} */
    #connected_elice;

    /** @type {string} */
    #type;

    /** @type {(() => any) | ((...args) => any) | undefined} */
    #listener = undefined;

    /** @type {EliceWildGenerator<EliceGeneratorItem<(() => any) | ((...args) => any)> | undefined>} */
    #listenerGenerator;

    #options = {
        capture: false,
        once: false,
        passive: false,
        /** @type {AbortSignal | undefined} */
        signal: undefined
    }

    /** @type {EliceWildGenerator<EliceGeneratorItem<useCaptureBoolean | AddEventListenerOptions | (() => useCaptureBoolean | AddEventListenerOptions)> | undefined>} */
    #optionsGenerator;

    #attached = false;

    /**
     * @param {Elice} connected_elice
     * @param {string} type 
     * @param {(() => any) | ((...args) => any)} listener 
     * @param {useCaptureBoolean | AddEventListenerOptions | (() => useCaptureBoolean | AddEventListenerOptions)} [options={}] 
     * @param {boolean} [isDynamic=false] 
     */
    constructor(connected_elice, type, listener, options = {}, isDynamic = false) {
        this.#connected_elice = connected_elice;
        this.#type = type;

        if (isDynamic) {
            this.#listenerGenerator = new EliceWildGenerator(listener, true);
            this.#listener = listener();
        }
        else {
            this.#listenerGenerator = new EliceWildGenerator(undefined, false);
            this.#listener = listener;
        }

        switch (typeof options) {
            case 'object':
                this.#initOptions(options);
                break;

            case 'boolean': 
                this.#options.capture = options;
                break;

            case 'function': { 
                this.#optionsGenerator = new EliceWildGenerator(options, true);
                
                const gen_options = options();

                switch (typeof gen_options) {
                    case 'object': 
                        this.#initOptions(gen_options);
                        break;

                    case 'boolean':
                        this.#options.capture = gen_options;
                        break;
                }

                return;
            }
        }

        this.#optionsGenerator = new EliceWildGenerator(undefined, false);
    }

    get attached() {
        return this.#attached;
    }

    attach() {
        if (this.#listener) {
            /** @type {HTMLElement | Element} */
            (this.#connected_elice.connected_node)
            .addEventListener(this.#type, this.#listener, this.#options);
            this.#attached = true;
            return true;
        }
        return false;
    }

    detach() {
        if (this.#listener) {
            /** @type {HTMLElement | Element} */
            (this.#connected_elice.connected_node)
            .removeEventListener(this.#type, this.#listener, this.#options);
            this.#attached = false;
            return true;
        }
        return false;
    }

    /**
     * @param {boolean} [force=false] 
     */
    update(force = false) {
        const listenerGenerator = this.#listenerGenerator;
        const optionsGenerator = this.#optionsGenerator;

        let listener = this.#listener;
        let options = this.#options;

        let update = false;

        if (listenerGenerator.isDynamic()) {
            const new_listener = 
                /** @type {EliceGeneratorItem<(() => any) | ((...args) => any) | undefined>} */
                (listenerGenerator.getGenerator())
                ();

            if ((update = new_listener !== listener)) {
                listener = new_listener;
            }

        }

        if (listener && optionsGenerator.isDynamic()) {
            const new_options =
                /** @type {EliceGeneratorItem<boolean | AddEventListenerOptions | (() => useCaptureBoolean | AddEventListenerOptions)>} */
                (optionsGenerator.getGenerator())
                ();

            let filtered_options;

            switch (typeof new_options) {
                case 'object': {
                    filtered_options = {
                        capture: new_options.capture ?? false,
                        once: new_options.once ?? false,
                        passive: new_options.passive ?? false,
                        signal: new_options.signal
                    }
                    break;
                }
                
                case 'boolean': {
                    filtered_options = {
                        capture: new_options,
                        once: false,
                        passive: false,
                        signal: undefined
                    }
                    break;
                }

                default: {
                    filtered_options = {
                        capture: false,
                        once: false,
                        passive: false,
                        signal: undefined
                    }
                    break;
                }
            }

            if (
                options.capture !== filtered_options.capture 
                || options.once !== filtered_options.once
                || options.passive !== filtered_options.passive
                || options.signal !== filtered_options.signal
            ) update = true;
        }

        if (force) {
            if (update) {
                this.#listener = listener;
                this.#options = options;
            }

            return this.attach();
        }
        
        if (update) {
            this.detach();
            this.#listener = listener;
            this.#options = options;
            return this.attach();
        }

        return false;
    }

    cleanup() {
        // @ts-ignore
        this.#connected_elice = this.#listener = this.#options = undefined;

        this.#listenerGenerator.setGenerator(undefined, false);
        this.#optionsGenerator.setGenerator(undefined, false);
    }

    /**
     * @param {object} options 
     */
    #initOptions(options) {
        options.capture && (this.#options.capture = true);
        options.once && (this.#options.once = true);
        options.passive && (this.#options.passive = true);
        this.#options.signal = options.signal;
    }
}


export class EliceEventMap {

    /** @type {Elice} */
    #connected_elice;

    /** @type {QRecord<keyof HTMLElementEventMap | CustomEventKey, Map<any, EliceEvent>>} */
    #map = {};

    /**
     * @param {Elice} connected_elice 
     */
    constructor(connected_elice) {
        this.#connected_elice = connected_elice;
    }

    /**
     * @template {keyof HTMLElementEventMap} K
     * @overload
     * @param {K} type 
     * @param {EliceOnValue<K>} eventParam 
     */
    /**
     * @overload
     * @param {string} type 
     * @param {EliceOnStringValue} eventParam 
     */
    /**
     * @param {string} type 
     * @param {EliceOnStringValue} eventParam 
     */
    add(type, eventParam) {
        let elice_event;

        if (Array.isArray(eventParam))
            // @ts-ignore
            elice_event = new EliceEvent(this.#connected_elice, type, ...eventParam);
        else
            elice_event = new EliceEvent(this.#connected_elice, type, eventParam);

        (this.#map[type] || (this.#map[type] = new Map())).set(eventParam, elice_event);

        return this;
    }

    /**
     * @template {keyof HTMLElementEventMap} K
     * @overload
     * @param {K} type 
     * @param {EliceOnValue<K>} eventParam 
     */
    /**
     * @overload
     * @param {string} type 
     * @param {EliceOnStringValue} eventParam 
     */
    /**
     * @param {string} type 
     * @param {EliceOnStringValue} eventParam 
     */
    delete(type, eventParam) {
        const map = this.#map[type];

        if (map)    return map.delete(eventParam);
        else        return false;
    }

    /**
     * @template {keyof HTMLElementEventMap} K
     * @overload
     * @param {K} type 
     * @param {EliceOnValue<K>} eventParam 
     */
    /**
     * @overload
     * @param {string} type 
     * @param {EliceOnStringValue} eventParam 
     */
    /**
     * @param {string} type 
     * @param {EliceOnStringValue} eventParam 
     */
    has(type, eventParam) {
        const map = this.#map[type];

        if (map)    return map.has(eventParam);
        else        return false;
    }

    /**
     * @template {keyof HTMLElementEventMap} K
     * @overload
     * @param {K} type 
     * @param {EliceOnValue<K>} eventParam 
     */
    /**
     * @overload
     * @param {string} type 
     * @param {EliceOnStringValue} eventParam 
     */
    /**
     * @param {string} type 
     * @param {EliceOnStringValue} eventParam 
     */
    get(type, eventParam) {
        const map = this.#map[type];

        if (map)    return map.get(eventParam);
        else        return undefined;
    }

    attachAll() {
        if (this.#connected_elice.isHidden()) return;
        this.#traverse(event => event.attach());
    }

    detachAll() {
        if (this.#connected_elice.isHidden()) return;
        this.#traverse(event => event.detach());
    }

    /**
     * @param {boolean} [force] 
     */
    updateAll(force) {
        if (this.#connected_elice.isHidden()) 
            return false;

        let updated = false;
        this.#traverse(event => updated ||= event.update(force));
        return updated;
    }

    cleanup() {
        this.#traverse(event => event.cleanup());
        // @ts-ignore
        this.#connected_elice = undefined;
        // @ts-ignore
        this.#map = undefined;
    }

    /**
     * @param {(value: EliceEvent, key: any, map: Map<any, EliceEvent>) => void} callbackFn 
     */
    #traverse(callbackFn) {
        Object.values(this.#map).forEach(map => {
            // @ts-ignore
            map.forEach(callbackFn);
        });
    }

}

export class EliceLifeEvent {

    /** @type {EliceNode<any>} */
    #connected_elice;

    /** @type {(() => any) | ((...args) => any) | undefined} */
    #listener = undefined;

    /** @type {EliceWildGenerator<EliceGeneratorItem<(() => any) | ((...args) => any)> | undefined>} */
    #listenerGenerator;

    /**
     * @param {EliceNode<any>} connected_elice
     * @param {(() => any) | ((...args) => any)} listener 
     * @param {boolean} [isDynamic=false] 
     * @param {boolean} [isDynamicSecond] 
     */
    constructor(connected_elice, listener, isDynamic = false, isDynamicSecond) {
        this.#connected_elice = connected_elice;

        if (/* finally_isDynamic */isDynamicSecond ?? isDynamic) {
            this.#listenerGenerator = new EliceWildGenerator(listener, true);
            this.#listener = listener();
        }
        else {
            this.#listenerGenerator = new EliceWildGenerator(undefined, false);
            this.#listener = listener;
        }
    }

    get attached() {
        return !!this.#listener;
    }

    execute() {
        if (this.#listener) {
            try {
                this.#listener.call(this.#connected_elice);   
            } catch (error) {
                console.error(error);
                return false;
            }
            return true;
        }
        return false;
    }

    update() {
        const listenerGenerator = this.#listenerGenerator;

        if (listenerGenerator.isDynamic()) {
            const new_listener = 
                /** @type {EliceGeneratorItem<(() => any) | ((...args) => any) | undefined>} */
                (listenerGenerator.getGenerator())
                ();

            if (new_listener !== this.#listener) {
                this.#listener = new_listener;
                return true;
            }
        }

        return false;
    }

    cleanup() {
        // @ts-ignore
        this.#connected_elice = this.#listener = undefined;

        this.#listenerGenerator.setGenerator(undefined, false);
    }
}

/**
 * @template {EliceNode<any>} T
 * @extends {Map<EliceOnLifeListenerValue<T>, EliceLifeEvent>}
 */
export class EliceLifeEventMap extends Map {
    executeAll() {
        this.forEach(event => event.execute());
    }

    updateAll() {
        let updated = false;
        this.forEach(event => updated ||= event.update());
        return updated;
    }

    cleanup() {
        this.forEach(event => event.cleanup());
        super.clear();
    }

    clear() {
        this.cleanup();
    }
}
