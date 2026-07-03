/**
 * elice.js - UMD bundle
 * @version v0.1.0
 * @license MIT
 * @copyright 2026 - grand kiwi
 */
(function(global, factory) {
    typeof exports === "object" && typeof module !== "undefined" ? factory(exports) : typeof define === "function" && define.amd ? define([ "exports" ], factory) : (global = typeof globalThis !== "undefined" ? globalThis : global || self, 
    factory(global.elice = {}));
})(this, function(exports) {
    "use strict";
    class EliceGenerator {
        #generator=undefined;
        #generator_is_function=false;
        constructor(generator = undefined) {
            this.#generator_is_function = typeof generator === "function";
            this.#generator = generator;
        }
        getGenerator() {
            return this.#generator;
        }
        setGenerator(new_generator = undefined) {
            this.#generator_is_function = typeof new_generator === "function";
            this.#generator = new_generator;
        }
        isDynamic() {
            return this.#generator_is_function;
        }
    }
    function convertToCSSStyleProperties(style_attribute) {
        const style = {};
        const style_str_arr = style_attribute.split(";");
        let err_stack = 0;
        style_str_arr.forEach(style_str => {
            const key_value = style_str.split(":");
            try {
                style[key_value[0].trim()] = key_value[1].trim();
            } catch (error) {
                err_stack++;
            }
        });
        if (err_stack) console.warn(`CSS formatting is required. ({${err_stack}})`);
        return style;
    }
    const matchHtmlRegExp = /["'&<>]/;
    /**
     * Escape special characters in the given string of text.
     * @param {any} string The string to escape for inserting into HTML
     * @returns {string}
     * 
     * escape-html
     * @license MIT
     * @copyright Copyright(c) 2012-2013 TJ Holowaychuk
     * @copyright Copyright(c) 2015 Andreas Lubbe
     * @copyright Copyright(c) 2015 Tiancheng "Timothy" Gu
     * @see https://github.com/component/escape-html
     */    function convertToEscape(string) {
        const str = "" + string;
        const match = matchHtmlRegExp.exec(str);
        if (!match) return str;
        let html = "", lastIndex = 0, escape = "";
        for (let i = match.index; i < str.length; i++) {
            switch (str.charCodeAt(i)) {
              case 34:
                escape = "&quot;";
                break;

              case 38:
                escape = "&amp;";
                break;

              case 39:
                escape = "&#39;";
                break;

              case 60:
                escape = "&lt;";
                break;

              case 62:
                escape = "&gt;";
                break;

              case 96:
                escape = "&#96;";
                break;

              default:
                continue;
            }
            if (lastIndex !== i) html += str.substring(lastIndex, i);
            lastIndex = i + 1;
            html += escape;
        }
        return lastIndex !== str.length ? html + str.substring(lastIndex, str.length) : html;
    }
    const kebab_cache = {};
    function convertToKebabCase(key) {
        if (kebab_cache[key]) {
            return kebab_cache[key];
        }
        const result = key.replace(/[A-Z]/g, match => "-" + match.toLowerCase());
        kebab_cache[key] = result;
        return result;
    }
    function checkValidURL(url_str) {
        try {
            new URL(url_str);
            return true;
        } catch (error) {
            return false;
        }
    }
    const isClient = typeof window !== "undefined";
    const isServer = typeof window === "undefined";
    class EliceProperty extends EliceGenerator {
        _value=undefined;
        constructor(value = undefined, generator = undefined) {
            super(generator);
            this._value = value;
        }
        getValue() {
            return this._value;
        }
        setValue(new_value = undefined) {
            this._value = new_value;
            return true;
        }
        updateValue() {
            if (!this.isDynamic()) return false;
            const old_value = this._value;
            this.setValue(this.getGenerator()());
            return old_value !== this._value;
        }
        cleanup() {
            this.setValue();
            this.setGenerator();
        }
    }
    class EliceAttribute extends EliceProperty {
        constructor(value, generator) {
            super(value, generator);
        }
    }
    class EliceStyle extends EliceProperty {
        #init_style=undefined;
        constructor(value, generator) {
            super(undefined, generator);
            this.setValue(value);
        }
        initStyle(style = undefined) {
            this.#init_style = style;
        }
        getValueStr() {
            const val = this._value;
            if (!val) return "";
            if (typeof val === "string") return val;
            if (typeof val === "object") {
                let cssString = "";
                const keys = Object.keys(val);
                for (let i = 0; i < keys.length; i++) {
                    const key = keys[i];
                    const value = val[key];
                    if (value != null && value !== "") {
                        if (cssString) cssString += " ";
                        cssString += convertToKebabCase(key) + ": " + value + ";";
                    }
                }
                return cssString;
            }
            return "";
        }
        setValue(new_value = undefined) {
            switch (typeof new_value) {
              case "string":
                {
                    const result = convertToCSSStyleProperties(new_value);
                    if (result) this._value = result; else return false;
                    break;
                }

              case "object":
                {
                    this._value = new_value;
                    break;
                }

              case "undefined":
                {
                    this._value = undefined;
                    break;
                }

              default:
                return false;
            }
            return true;
        }
        updateValue() {
            if (!this.isDynamic()) return false;
            this.setValue(this.getGenerator()(this.#init_style));
            return true;
        }
        cleanup() {
            super.cleanup();
            this.#init_style = undefined;
        }
    }
    class EliceClass extends EliceProperty {
        #init_class=undefined;
        #str_value="";
        constructor(value, generator) {
            super(undefined, generator);
            this.setValue(value);
        }
        initClass(classList = undefined) {
            this.#init_class = classList;
        }
        getValueStr() {
            return this.#str_value;
        }
        setValue(new_value = undefined) {
            if (typeof new_value === "string") {
                this.#processValue(new_value);
            } else if (Array.isArray(new_value)) {
                this.#filterArrayValue(new_value);
            } else if (!new_value) {
                this.#str_value = "";
                this._value = undefined;
            } else return false;
            return true;
        }
        updateValue() {
            if (!this.isDynamic()) return false;
            const old_value = this.#str_value;
            this.setValue(this.getGenerator()(this.#init_class));
            return old_value !== this.#str_value;
        }
        #filterArrayValue(value) {
            this._value = value;
            this.#str_value = value.join(" ");
        }
        #processValue(value) {
            this.#str_value = value;
            this._value = value.split(" ");
        }
        toString() {
            return this.#str_value;
        }
        cleanup() {
            super.cleanup();
            this.#init_class = undefined;
            this.#str_value = "";
        }
    }
    class EliceXmlNS extends EliceProperty {
        #URI=undefined;
        constructor(value, generator) {
            super(value, generator);
            this.setValue(value);
        }
        setValue(new_value = undefined) {
            switch (new_value) {
              case "MathML":
                {
                    this.#URI = "http://www.w3.org/1998/Math/MathML";
                    break;
                }

              case "HTML":
                {
                    this.#URI = "http://www.w3.org/1999/xhtml";
                    break;
                }

              case "SVG":
                {
                    this.#URI = "http://www.w3.org/2000/svg";
                    break;
                }

              case undefined:
              case null:
                {
                    this.#URI = undefined;
                    this._value = undefined;
                    break;
                }

              default:
                {
                    if (new_value && checkValidURL(new_value)) {
                        this.#URI = new_value;
                        break;
                    }
                    return false;
                }
            }
            this._value = new_value;
            return true;
        }
        updateValue() {
            if (!this.isDynamic()) return false;
            const old_value = this.#URI;
            this.setValue(this.getGenerator()());
            return old_value !== this.#URI;
        }
        getURI() {
            return this.#URI;
        }
        cleanup() {
            super.cleanup();
            this.#URI = undefined;
        }
    }
    class EliceTag extends EliceProperty {
        constructor(value, generator) {
            super(value, generator);
        }
        static __decideXmlNS(tag) {
            let tmp_xmlns = undefined;
            switch (tag) {
              case "svg":
                tmp_xmlns = "SVG";
                break;
            }
            return tmp_xmlns;
        }
        static __generateElement(tag, __tag_is_HTMLElement, xmlns) {
            if (__tag_is_HTMLElement) {
                return tag;
            }
            if (typeof tag === "string") {
                if (xmlns) {
                    return document.createElementNS(xmlns, tag);
                } else {
                    return document.createElement(tag);
                }
            }
            return undefined;
        }
    }
    class EliceVisible extends EliceProperty {
        _value=false;
        constructor(value, generator) {
            super(undefined, generator);
            this.setValue(value);
        }
        getValue() {
            return this._value;
        }
        setValue(new_value = false) {
            this._value = typeof new_value === "boolean" ? new_value : false;
            return true;
        }
    }
    function __replaceBetweenThisAndUntilIndex(elice, prev_target, until_index, until_children_index) {
        const p_children = elice.parent.children;
        if (elice.children_index > -1) {
            const p_c_children = p_children[elice.child_index];
            let uci = p_c_children.length;
            let skip = false;
            if (elice.child_index === until_index) {
                uci = until_children_index;
                skip = true;
            }
            for (let i = elice.children_index + 1; i < uci; i++) {
                p_c_children[i].prev = prev_target;
            }
            if (skip) return;
        }
        if (until_children_index > -1) {
            const p_c_children = p_children[until_index];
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
    function __replaceAndFindNext(elice, prev_target = elice.prev) {
        const p_children = elice.parent.children;
        if (elice.children_index > -1) {
            const p_c_children = p_children[elice.child_index];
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
    const EliceRenderPosition = {
        beforebegin: 1,
        afterbegin: 2,
        beforeend: 3,
        afterend: 4
    };
    const EliceType = {
        EliceNode: -1,
        Elice: 1,
        EliceText: 2,
        EliceComment: 3
    };
    function __decideRender(elice, renderTarget, position = EliceRenderPosition.beforeend) {
        switch (position) {
          case EliceRenderPosition.beforebegin:
            renderTarget.before(elice.connected_node);
            break;

          case EliceRenderPosition.afterbegin:
            renderTarget.prepend(elice.connected_node);
            break;

          case EliceRenderPosition.afterend:
            renderTarget.after(elice.connected_node);
            break;

          default:
            renderTarget.appendChild(elice.connected_node);
            break;
        }
    }
    function __bindInitValue(value, ElProp) {
        let val, fn;
        if (typeof value === "function") {
            val = value();
            fn = value;
        } else {
            val = value;
            fn = undefined;
        }
        return new ElProp(val, fn);
    }
    function createRef() {
        return new EliceRef;
    }
    class EliceRefBase {
        __connectElice(elice) {}
        __disconnectElice(elice) {}
    }
    class EliceRef {
        #connected_elice=undefined;
        get elice() {
            return this.#connected_elice;
        }
        __connectElice(elice) {
            this.#connected_elice = elice;
        }
        __disconnectElice(elice) {
            this.#connected_elice = undefined;
        }
    }
    class EliceRefList {
        #connected_elice;
        #list=new Set;
        generator=new EliceGenerator;
        constructor(elice) {
            this.#connected_elice = elice;
        }
        #setValue(value) {
            if (Array.isArray(value)) {
                for (let i = 0; i < value.length; i++) {
                    value[i].__connectElice(this.#connected_elice);
                    this.#list.add(value[i]);
                }
            } else {
                value.forEach(i => i.__connectElice(this.#connected_elice));
                this.#list = value;
            }
        }
        init(refs) {
            if (typeof refs === "function") {
                this.#setValue(refs());
                this.generator.setGenerator(refs);
            } else {
                this.#setValue(refs);
                this.generator.setGenerator();
            }
        }
        update() {
            if (this.generator.isDynamic()) {
                const result = this.generator.getGenerator()();
                if (Array.isArray(result)) {
                    const new_set = new Set;
                    for (let i = 0; i < result.length; i++) {
                        result[i].__connectElice(this.#connected_elice);
                        new_set.add(result[i]);
                    }
                    this.#disconnectDifferenceBy(new_set);
                    this.#list = new_set;
                    return;
                }
                this.#disconnectDifferenceBy(result);
                result.forEach(i => i.__connectElice(this.#connected_elice));
                this.#list = result;
            }
        }
        #disconnectDifferenceBy(new_set) {
            for (const diff of this.#list.difference(new_set)) diff.__disconnectElice(this.#connected_elice);
        }
        cleanup() {
            this.#connected_elice = undefined;
            this.generator.setGenerator();
            this.#list.forEach(i => i.__disconnectElice(this.#connected_elice));
            this.#list = undefined;
        }
    }
    class EliceNode {
        type=EliceType.EliceNode;
        isMounted=false;
        isUnmounted=false;
        refs=new EliceRefList(this);
        visible;
        child_index=-1;
        children_index=-1;
        __dynamic_child_index=-1;
        parent=undefined;
        prev=undefined;
        next=undefined;
        connected_node=undefined;
        __visible_cached_node=undefined;
        __rendered_target=undefined;
        __rendered_position=EliceRenderPosition.beforeend;
        constructor({refs: refs = [], visible: visible = true} = {
            refs: [],
            visible: true
        }, {mount: mount, unmount: unmount, update: update} = {
            mount: undefined,
            unmount: undefined,
            update: undefined
        }) {
            this.refs.init(refs);
            this.visible = __bindInitValue(visible, EliceVisible);
        }
        isHidden() {
            return true;
        }
        render(renderTarget = document.body, position = EliceRenderPosition.beforeend, _storing = true) {
            if (_storing) this.__rendered_target = renderTarget, this.__rendered_position = position;
        }
        reload() {
            this.refs.update();
        }
        __getReloadedVisible() {
            const visibleIsChanged = this.visible.updateValue();
            const visible = this.visible.getValue();
            if (visibleIsChanged) {
                if (visible) {
                    this.connected_node = this.__visible_cached_node;
                    this.__visible_cached_node = undefined;
                } else this.hide();
            }
            return {
                visible: visible,
                target: visible ? "connected_node" : "__visible_cached_node"
            };
        }
        show() {
            if (this.connected_node || !this.__visible_cached_node) return;
            const old_value = this.visible._value;
            this.visible._value = true;
            if (this.isHidden()) {
                this.visible._value = old_value;
                return;
            }
            this.connected_node = this.__visible_cached_node;
            this.__visible_cached_node = undefined;
            this.__showLogic();
        }
        __showLogic() {
            if (this.parent) {
                this.#reappend();
            } else if (this.__rendered_target) {
                __decideRender(this, this.connected_node, this.__rendered_position);
            } else {
                this.cleanup();
                throw new Error("This object was not rendered");
            }
        }
        hide() {
            if (!this.connected_node) return;
            this.visible._value = false;
            this.__hideLogic();
            this.__visible_cached_node = this.connected_node;
            this.connected_node = undefined;
        }
        __hideLogic() {
            if (this.parent) {
                this.#rehide();
            } else if (this.__rendered_target) {
                this.connected_node.remove();
            } else {
                this.cleanup();
                throw new Error("This object was not rendered");
            }
        }
        #reappend() {
            const parent = this.parent;
            if (this.prev) {
                const prev = this.prev;
                if (prev.next === this) return;
                this.next = prev.next;
                prev.next = this;
                parent.connected_node.insertBefore(this.connected_node, this.next?.connected_node || null);
                if (this.next) {
                    __replaceBetweenThisAndUntilIndex(this, this, this.next.child_index, this.next.children_index);
                } else {
                    __replaceBetweenThisAndUntilIndex(this, this, parent.children.length - 1, -1);
                }
            } else {
                parent.connected_node.prepend(this.connected_node);
                __replaceAndFindNext(this);
            }
        }
        #rehide() {
            this.connected_node.remove();
            if (this.next) {
                __replaceBetweenThisAndUntilIndex(this, this.prev, this.next.child_index, this.next.children_index);
            } else {
                __replaceBetweenThisAndUntilIndex(this, this.prev, this.parent.children.length - 1, -1);
            }
            if (this.prev) this.prev.next = this.next;
        }
        redrawing() {}
        toHtml() {
            return "";
        }
        cleanup(_progressive = false) {
            unregisterInParent: if (!_progressive && this.parent) {
                if (this.connected_node) this.__hideLogic();
                if (this.children_index > -1) {
                    break unregisterInParent;
                }
                this.parent.children[this.child_index] = undefined;
            }
            this.connected_node = this.__visible_cached_node = this.__rendered_target = this.parent = this.prev = this.next = undefined;
            this.child_index = this.children_index = this.__dynamic_child_index = -1;
            this.refs.cleanup();
            this.visible.cleanup();
            this.isUnmounted = true;
        }
    }
    class Elice extends EliceNode {
        type=EliceType.Elice;
        #__temp_child=undefined;
        tag;
        __tag_is_HTMLElement=false;
        xmlns;
        style;
        className;
        attributes=[];
        children=[];
        __dynamicChildren=[];
        #__garbageChildren=[];
        #__cleanupGarbage() {
            const gc = this.#__garbageChildren;
            for (let i = 0; i < gc.length; i++) {
                gc[i].cleanup(undefined, true);
            }
            this.#__garbageChildren = [];
        }
        constructor(tag, attributes = {}) {
            const {xmlns: xmlns, style: style, className: className, on: on = {}, refs: refs, data: data = {}, visible: visible = true, ...attributes$} = attributes;
            const {mount: mount, unmount: unmount, update: update, ...on$} = on;
            super({
                refs: refs,
                visible: visible
            }, {
                mount: mount,
                unmount: unmount,
                update: update
            });
            this.tag = __bindInitValue(tag, EliceTag);
            this.style = __bindInitValue(style, EliceStyle);
            this.className = __bindInitValue(className, EliceClass);
            this.xmlns = __bindInitValue(xmlns, EliceXmlNS);
            this.#__setupForTag();
            for (const dt in data) {
                this.attributes.push({
                    key: "data-" + dt,
                    value: __bindInitValue(data[dt], EliceAttribute)
                });
            }
            for (const att in attributes$) {
                this.attributes.push({
                    key: att,
                    value: __bindInitValue(attributes$[att], EliceAttribute)
                });
            }
        }
        appendChildren(...children) {
            for (let i = 0; i < children.length; i++) {
                this.#__setupChild(children[i]);
            }
            return this;
        }
        appendChildrenArr(children) {
            for (let i = 0; i < children.length; i++) {
                this.#__setupChild(children[i]);
            }
        }
        #__settingEliceChild(child, child_index, dynamic_index = -1) {
            child.child_index = child_index;
            child.__dynamic_child_index = dynamic_index;
            child.parent = this;
            child.prev = this.#__temp_child;
            if (!child.isHidden()) {
                if (this.#__temp_child) this.#__temp_child.next = child;
                this.#__temp_child = child;
            }
        }
        #__setupChild(child) {
            const typeof_child = typeof child;
            if (typeof_child === "function") {
                if (typeof child?.elice === "object") {
                    Elice.#__setupChild__EliceNode(this, child.elice, this.children.length);
                } else {
                    const result = this.#__setupChild__Dynamic(child, this.children.length, this.__dynamicChildren.length);
                    this.children.push(result.child);
                    this.__dynamicChildren.push(result.dynamic_info);
                }
            } else if (Array.isArray(child)) {
                for (let i = 0; i < child.length; i++) {
                    this.#__setupChild(child[i]);
                }
            } else if (child === undefined || child == null) {
                return;
            } else if (typeof_child === "object") {
                Elice.#__setupChild__Object(this, child, this.children.length);
            } else {
                const el_child = new EliceText(child);
                this.#__settingChild__EliceChild(el_child, this.children.length);
            }
        }
        #__settingChild__EliceChild(child, child_index) {
            this.#__settingEliceChild(child, child_index);
            this.children.push(child);
        }
        static #__setupChild__EliceNode(elice, child, child_index) {
            if (child instanceof EliceNode) {
                if (child.isHidden()) return false;
                elice.#__settingChild__EliceChild(child, child_index);
                return false;
            }
            return true;
        }
        static #__setupChild__Object=isServer ? function(elice, child, child_index) {
            if (Elice.#__setupChild__EliceNode(elice, child, child_index) && isClient && child instanceof Node) {
                let el_child = undefined;
                if (child instanceof Element) {
                    el_child = new Elice(child);
                } else if (child instanceof Text) {
                    el_child = new EliceText(child);
                } else if (child instanceof Comment) {
                    el_child = new EliceComment(child);
                } else return;
                elice.#__settingChild__EliceChild(el_child, child_index);
            }
        } : Elice.#__setupChild__EliceNode;
        #__setupChild__Dynamic(component, child_index, dynamic_index) {
            const child = component();
            const typeof_child = typeof child;
            const result = {
                value: undefined
            };
            if (typeof_child === "function") {
                if (typeof child?.elice === "object") {
                    Elice.#__setupChild__Dynamic__EliceNode(this, result, child.elice, child_index, dynamic_index);
                } else {
                    result.value = this.__identifyDynamicChild(child, child_index, dynamic_index);
                }
            } else if (Array.isArray(child)) {
                if (child.length > 0) {
                    result.value = [];
                    for (let i = 0; i < child.length; i++) {
                        this.#__setupChild__Dynamic__Array(result.value, child[i], child_index, dynamic_index);
                    }
                    if (result.value.length === 0) result.value = undefined;
                }
            } else if (child === undefined || child == null) ; else if (typeof_child === "object") {
                Elice.#__setupChild__Dynamic__Object(this, result, child, child_index, dynamic_index);
            } else {
                const el_child = new EliceText(child);
                this.#__settingChild__Dynamic__EliceChild(result, el_child, child_index, dynamic_index);
            }
            return {
                child: result.value,
                dynamic_info: {
                    index: child_index,
                    generator: component
                }
            };
        }
        #__settingChild__Dynamic__EliceChild(result, child, child_index, dynamic_index) {
            this.#__settingEliceChild(child, child_index, dynamic_index);
            result.value = child;
        }
        static #__setupChild__Dynamic__EliceNode(elice, result, child, child_index, dynamic_index) {
            if (child instanceof EliceNode) {
                elice.#__settingChild__Dynamic__EliceChild(result, child, child_index, dynamic_index);
                return false;
            }
            return true;
        }
        static #__setupChild__Dynamic__Object=isServer ? function(elice, result, child, child_index, dynamic_index) {
            if (Elice.#__setupChild__Dynamic__EliceNode(elice, result, child, child_index, dynamic_index) && isClient && child instanceof Node) {
                let el_child = undefined;
                if (child instanceof Element) {
                    el_child = new Elice(child);
                } else if (child instanceof Text) {
                    el_child = new EliceText(child);
                } else if (child instanceof Comment) {
                    el_child = new EliceComment(child);
                } else return;
                elice.#__settingChild__Dynamic__EliceChild(result, el_child, child_index, dynamic_index);
            }
        } : Elice.#__setupChild__Dynamic__EliceNode;
        #__setupChild__Dynamic__Array(arr, child, child_index, dynamic_index) {
            const typeof_child = typeof child;
            if (typeof_child === "function") {
                if (typeof child?.elice === "object") {
                    Elice.#__setupChild__Dynamic__Array__EliceNode(this, arr, child.elice, child_index, dynamic_index);
                } else {
                    this.#__setupChild__Dynamic__Array(arr, child(), child_index, dynamic_index);
                }
            } else if (Array.isArray(child)) {
                for (let i = 0; i < child.length; i++) {
                    this.#__setupChild__Dynamic__Array(arr, child[i], child_index, dynamic_index);
                }
            } else if (child === undefined || child == null) {
                return;
            } else if (typeof_child === "object") {
                Elice.#__setupChild__Dynamic__Array__Object(this, arr, child, child_index, dynamic_index);
            } else {
                const el_child = new EliceText(child);
                this.#__settingChild__Dynamic__Array__EliceChild(arr, el_child, child_index, dynamic_index, arr.length);
            }
        }
        #__settingChild__Dynamic__Array__EliceChild(arr, child, child_index, dynamic_index, children_index) {
            this.#__settingEliceChild(child, child_index, dynamic_index);
            child.children_index = children_index;
            arr.push(child);
        }
        static #__setupChild__Dynamic__Array__EliceNode(elice, arr, child, child_index, dynamic_index) {
            if (child instanceof EliceNode) {
                if (child.isHidden()) return false;
                elice.#__settingChild__Dynamic__Array__EliceChild(arr, child, child_index, dynamic_index, arr.length);
                return false;
            }
            return true;
        }
        static #__setupChild__Dynamic__Array__Object=isServer ? function(elice, arr, child, child_index, dynamic_index) {
            if (Elice.#__setupChild__Dynamic__Array__EliceNode(elice, arr, child, child_index, dynamic_index) && isClient && child instanceof Node) {
                let el_child = undefined;
                if (child instanceof Element) {
                    el_child = new Elice(child);
                } else if (child instanceof Text) {
                    el_child = new EliceText(child);
                } else if (child instanceof Comment) {
                    el_child = new EliceComment(child);
                } else return;
                elice.#__settingChild__Dynamic__Array__EliceChild(arr, el_child, child_index, dynamic_index, arr.length);
            }
        } : Elice.#__setupChild__Dynamic__Array__EliceNode;
        __identifyDynamicChild(child, child_index, dynamic_index) {
            const typeof_child = typeof child;
            const result = {
                value: undefined
            };
            if (typeof_child === "function") {
                if (typeof child?.elice === "object") {
                    Elice.#__setupChild__Dynamic__EliceNode(this, result, child.elice, child_index, dynamic_index);
                } else {
                    result.value = this.__identifyDynamicChild(child(), child_index, dynamic_index);
                }
            } else if (Array.isArray(child)) {
                if (child.length > 0) {
                    result.value = [];
                    for (let i = 0; i < child.length; i++) {
                        this.#__setupChild__Dynamic__Array(result.value, child[i], child_index, dynamic_index);
                    }
                    if (result.value.length === 0) result.value = undefined;
                }
            } else if (child === undefined || child == null) ; else if (typeof_child === "object") {
                Elice.#__setupChild__Dynamic__Object(this, result, child, child_index, dynamic_index);
            } else {
                const el_child = new EliceText(child);
                this.#__settingChild__Dynamic__EliceChild(result, el_child, child_index, dynamic_index);
            }
            return result.value;
        }
        __replaceChild(child, child_index, dynamic_index) {
            if (this.connected_node) {
                const base_last_child = this.#__temp_child = this.#__findPrevChildBy(child_index);
                const result = this.__identifyDynamicChild(child, child_index, dynamic_index);
                if (this.#__temp_child && this.#__temp_child !== base_last_child) __replaceAndFindNext(this.#__temp_child);
                const old_child = this.children[child_index];
                this.children[child_index] = result;
                if (result) {
                    if (Array.isArray(result)) {
                        const fragment = document.createDocumentFragment();
                        for (let i = 0; i < result.length; i++) result[i].render(fragment, undefined, false);
                        this.connected_node.insertBefore(fragment, this.#__temp_child.next?.connected_node || null);
                    } else {
                        this.#__replaceChildWithCheckingPosition(result, base_last_child);
                    }
                }
                if (old_child) {
                    if (Array.isArray(old_child)) {
                        for (let i = 0; i < old_child.length; i++) old_child[i].cleanup(undefined, true);
                        return;
                    }
                    old_child.cleanup(undefined, true);
                }
            }
        }
        #__replaceChildWithCheckingPosition(result, base_last_child) {
            if (result.next?.connected_node?.isConnected) {
                result.render(result.next.connected_node, EliceRenderPosition.beforebegin, false);
            } else if (base_last_child?.connected_node?.isConnected) {
                result.render(base_last_child.connected_node, EliceRenderPosition.afterend, false);
            } else {
                result.render(this.connected_node, undefined, false);
            }
        }
        isHidden() {
            return !this.visible.getValue() || !this.tag.getValue();
        }
        render(renderTarget = document.body, position = EliceRenderPosition.beforeend, _storing = true) {
            const tag_v = this.tag.getValue();
            if (!tag_v) return;
            const fragment = document.createDocumentFragment();
            const children = this.children;
            for (let i = 0; i < children.length; i++) {
                const child = children[i];
                if (child) {
                    if (Array.isArray(child)) {
                        for (let j = 0; j < child.length; j++) {
                            child[j].render(fragment, undefined, false);
                        }
                    } else {
                        child.render(fragment, undefined, false);
                    }
                }
            }
            const connected_node = EliceTag.__generateElement(tag_v, this.__tag_is_HTMLElement, this.xmlns.getURI());
            if (connected_node) {
                this.#drawing(connected_node);
                connected_node.appendChild(fragment);
                if (this.visible.getValue()) {
                    this.connected_node = connected_node;
                    __decideRender(this, renderTarget, position);
                } else this.__visible_cached_node = connected_node;
                if (_storing) this.__rendered_target = renderTarget, this.__rendered_position = position;
            }
            this.isMounted = true;
        }
        reload() {
            super.reload();
            const {visible: visible, target: target} = this.__getReloadedVisible();
            if (this.tag.updateValue()) {
                this.#__replaceElement(visible, target);
            } else if (this.connected_node) {
                this.#__replaceElement(visible, target);
            }
        }
        #__replaceElement(visible, target) {
            this.xmlns.updateValue();
            this.#__setupForTag();
            const new_connected_node = EliceTag.__generateElement(this.tag.getValue(), this.__tag_is_HTMLElement, this.xmlns.getURI());
            if (new_connected_node) {
                this.className.updateValue();
                this.style.updateValue();
                const attributes = this.attributes;
                for (let i = 0; i < attributes.length; i++) {
                    attributes[i].value.updateValue();
                }
                const disconnected_node = this[target];
                this.#__reloadChildren();
                this[target] = new_connected_node;
                this.#drawing(new_connected_node);
                if (!visible) {
                    this.#__attachChildren(new_connected_node);
                } else if (disconnected_node && disconnected_node.isConnected) {
                    disconnected_node.replaceWith(new_connected_node);
                    this.#__attachChildren(new_connected_node);
                } else {
                    this.#__attachChildren(new_connected_node);
                    this.__showLogic();
                }
                this.#__cleanupGarbage();
            } else {
                this.__hideLogic();
                this.connected_node = this.__visible_cached_node = undefined;
            }
        }
        #__overrideAttributes() {
            const connected_node = this.connected_node;
            const className = this.className;
            const old_classes = new Set(className.getValue() || []);
            if (this.className.updateValue()) {
                const new_classes = new Set(this.className.getValue() || []);
                const toRemove = old_classes.difference(new_classes);
                const toAdd = new_classes.difference(old_classes);
                if (toRemove.size > 0) connected_node.classList.remove(...toRemove);
                if (toAdd.size > 0) connected_node.classList.add(...toAdd);
            }
            this.style.updateValue();
            const attributes = this.attributes;
            for (let i = 0; i < attributes.length; i++) {
                const att = attributes[i];
                if (att.value.updateValue()) {
                    const att_v = att.value.getValue();
                    if (att_v === undefined) {
                        connected_node.removeAttribute(att.key);
                        continue;
                    }
                    if (att_v === null) {
                        connected_node.setAttribute(att.key, "");
                        continue;
                    }
                    connected_node.setAttribute(att.key, att_v);
                }
            }
        }
        #__reloadChildren() {
            const dynamics = this.__dynamicChildren;
            for (let i = 0; i < dynamics.length; i++) {
                const {index: index, generator: generator} = dynamics[i];
                const base_last_child = this.#__temp_child = this.#__findPrevChildBy(index);
                const result = this.__identifyDynamicChild(generator(), index, i);
                const oldChildren = this.children[index];
                if (Array.isArray(oldChildren)) {
                    this.#__garbageChildren.push(...oldChildren);
                } else {
                    if (oldChildren) this.#__garbageChildren.push(oldChildren);
                }
                this.children[index] = result;
                if (this.#__temp_child && this.#__temp_child !== base_last_child) __replaceAndFindNext(this.#__temp_child);
            }
        }
        #__attachChildren(target) {
            const fragment = document.createDocumentFragment();
            const children = this.children;
            for (let i = 0; i < children.length; i++) {
                const child = children[i];
                if (child) {
                    if (Array.isArray(child)) {
                        for (let j = 0; j < child.length; j++) {
                            const cChild = child[j];
                            if (cChild.connected_node) fragment.appendChild(cChild.connected_node); else if (!cChild.isMounted) cChild.render(fragment);
                        }
                        continue;
                    }
                    if (child.connected_node) fragment.appendChild(child.connected_node);
                    if (!child.isMounted) child.render(fragment);
                }
            }
            target.appendChild(fragment);
        }
        #__reloadDynamicChildren(new_connected_node = this.connected_node) {}
        #__findPrevChildBy(index) {
            const child = this.children[index];
            if (child) {
                if (Array.isArray(child)) {
                    return child[0].prev;
                }
                return child.prev;
            }
            for (let i = index - 1; i >= 0; i--) {
                const child = this.children[i];
                if (child) {
                    if (Array.isArray(child)) {
                        for (let j = child.length - 1; j >= 0; j--) {
                            if (!child[j].isHidden()) {
                                return child[j];
                            }
                        }
                        continue;
                    }
                    if (!child.isHidden()) {
                        return child;
                    }
                }
            }
            return undefined;
        }
        redrawing() {
            if (this.isHidden()) return;
            this.#drawing(this.connected_node);
        }
        #drawing(target) {
            const className = this.className.getValue();
            if (className && className.length > 0) {
                target.classList.add(...className);
            }
            Object.assign(target.style, this.style.getValue());
            const attributes = this.attributes;
            for (let i = 0; i < attributes.length; i++) {
                const att = attributes[i];
                const att_v = att.value.getValue();
                if (att_v === undefined) {
                    target.removeAttribute(att.key);
                    continue;
                }
                if (att_v === null) {
                    target.setAttribute(att.key, "");
                    continue;
                }
                target.setAttribute(att.key, att_v);
            }
        }
        toHtml() {
            return Elice.#__toHtml(this);
        }
        static #__toHtml=isServer ? function(elice) {
            if (elice.tag) {
                return elice.#__toHtmlForTag();
            }
            return "";
        } : function(elice) {
            const tag = elice.tag.getValue();
            if (typeof tag === "string") {
                return elice.#__toHtmlForTag();
            } else if (tag instanceof HTMLElement) {
                return tag.outerHTML;
            }
            return "";
        };
        #__toHtmlForTag() {
            const children_str = this.#__toHtmlChild(this.children);
            const tag = this.tag.getValue(), xmlns = this.xmlns.getURI(), className = this.className.getValueStr(), style = this.style.getValueStr();
            let attributes = "";
            for (let i = 0; i < this.attributes.length; i++) {
                const val = this.attributes[i].value.getValue();
                if (val !== undefined && val !== null) attributes += " " + this.attributes[i].key + '="' + val + '"';
            }
            let content = tag;
            if (xmlns) content += ' xmlns="' + xmlns + '"';
            if (className) content += ' class="' + className + '"';
            if (style) content += ' style="' + style + '"';
            return "<" + content + ">" + children_str + "</" + tag + ">";
        }
        #__toHtmlChild(child) {
            if (!child) return "";
            if (Array.isArray(child)) {
                let result = "";
                for (let i = 0; i < child.length; i++) {
                    result += this.#__toHtmlChild(child[i]);
                }
                return result;
            }
            return child.toHtml();
        }
        cleanup(remove_node = this.connected_node, _progressive) {
            if (remove_node && isClient) this.connected_node.remove();
            super.cleanup(_progressive);
            this.tag.cleanup();
            this.xmlns.cleanup();
            this.className.cleanup();
            this.style.cleanup();
            const attributes = this.attributes;
            for (let i = 0; i < attributes.length; i++) {
                attributes[i].value.cleanup();
            }
            this.attributes = [];
            this.__dynamicChildren = [];
            this.#__cleanupGarbage();
            const children = this.children;
            for (let i = 0; i < children.length; i++) {
                const child = children[i];
                if (!child) return;
                if (Array.isArray(child)) {
                    for (let j = 0; j < child.length; j++) {
                        child[j].cleanup(false, true);
                    }
                    continue;
                }
                child.cleanup(false, true);
            }
            this.children = [];
        }
        #__setupForTag() {
            let tmp_xmlns = undefined;
            const tag_v = this.tag.getValue();
            switch (typeof tag_v) {
              case "string":
                {
                    this.__tag_is_HTMLElement = false;
                    tmp_xmlns = EliceTag.__decideXmlNS(tag_v);
                    break;
                }

              case "undefined":
                {
                    this.__tag_is_HTMLElement = false;
                    break;
                }

              case "object":
                {
                    if (isServer) throw new Error("Error! Need HTMLElement");
                    if (tag_v === null) {
                        this.__tag_is_HTMLElement = false;
                        break;
                    } else if (tag_v instanceof HTMLElement) {
                        this.__tag_is_HTMLElement = true;
                        this.className.initClass(tag_v.classList);
                        this.style.initStyle(tag_v.style);
                    } else {
                        throw new Error("Need HTMLElement");
                    }
                    return;
                }

              default:
                this.__tag_is_HTMLElement = false;
                break;
            }
            this.className.initClass();
            this.style.initStyle();
            if (tmp_xmlns && !this.xmlns.getValue()) this.xmlns.setValue(tmp_xmlns);
        }
    }
    class EliceText extends EliceNode {
        type=EliceType.EliceText;
        content;
        __content_is_Node=false;
        constructor(content, attributes = {}) {
            const {on: on = {}, refs: refs, visible: visible} = attributes;
            super({
                refs: refs,
                visible: visible
            }, on);
            this.content = __bindInitValue(content, EliceAttribute);
            this.#setContentType();
        }
        isHidden() {
            const v = this.content.getValue();
            return !this.visible.getValue() || v === undefined || v === null;
        }
        render(renderTarget = document.body, position = EliceRenderPosition.beforeend, _storing = true) {
            const content_v = this.content.getValue();
            if (content_v === undefined || content_v === null) return;
            let connected_node;
            if (this.__content_is_Node) {
                connected_node = content_v;
            } else {
                connected_node = document.createTextNode(content_v);
            }
            if (this.visible.getValue()) {
                this.connected_node = connected_node;
                __decideRender(this, renderTarget, position);
            } else this.__visible_cached_node = connected_node;
            if (_storing) this.__rendered_target = renderTarget, this.__rendered_position = position;
            this.isMounted = true;
        }
        reload() {
            super.reload();
            const visible_state = this.__getReloadedVisible();
            if (this.content.updateValue()) {
                this.#reloadTrue(visible_state);
            } else if (visible_state.visible) {
                this.__showLogic();
            }
        }
        #reloadTrue({visible: visible, target: target}) {
            this.#setContentType();
            const val = this.content.getValue();
            if (val === undefined || val === null) {
                this.hide();
                return;
            }
            const node = this[target];
            if (this.__content_is_Node) {
                if (node) {
                    node.textContent = val.textContent;
                    if (visible && !node.isConnected) this.__showLogic();
                } else {
                    this[target] = val;
                    if (visible) this.__showLogic();
                }
                return;
            }
            if (node) {
                node.textContent = val;
                if (visible && !node.isConnected) this.__showLogic();
            } else if (this.__visible_cached_node) {
                this.__visible_cached_node.textContent = val;
                this.connected_node = this.__visible_cached_node;
                if (visible) this.__showLogic();
            } else {
                this[target] = document.createTextNode(val);
                if (visible) this.__showLogic();
            }
        }
        redrawing() {
            if (this.isHidden()) return;
            this.connected_node.textContent = this.content.getValue();
        }
        toHtml() {
            return EliceText.#__toHtml(this);
        }
        static #__toHtml=isServer ? function(elice_txt) {
            return elice_txt.isHidden() ? "" : convertToEscape(elice_txt.content.getValue());
        } : function(elice_txt) {
            if (elice_txt.isHidden()) return "";
            if (elice_txt.__content_is_Node) return convertToEscape(elice_txt.connected_node.textContent);
            return convertToEscape(elice_txt.content.getValue());
        };
        cleanup(remove_node = this.connected_node, _progressive) {
            if (remove_node && isClient) this.connected_node.remove();
            this.content.cleanup();
            super.cleanup(_progressive);
        }
        #setContentType() {
            const val = this.content.getValue();
            if (typeof val === "object") {
                if (isServer) throw new Error("Error! Need Text Node");
                if (val === null) {
                    this.__content_is_Node = false;
                } else if (val instanceof Text) {
                    this.__content_is_Node = true;
                } else {
                    throw new Error("Need Text Node");
                }
                return;
            }
            this.__content_is_Node = false;
        }
    }
    class EliceComment extends EliceNode {
        type=EliceType.EliceComment;
        content;
        __content_is_Node=false;
        constructor(content, attributes = {}) {
            const {on: on = {}, refs: refs, visible: visible} = attributes;
            super({
                refs: refs,
                visible: visible
            }, on);
            this.content = __bindInitValue(content, EliceAttribute);
            this.#setContentType();
        }
        isHidden() {
            const v = this.content.getValue();
            return !this.visible.getValue() || v === undefined || v === null;
        }
        render(renderTarget = document.body, position = EliceRenderPosition.beforeend, _storing = true) {
            const content_v = this.content.getValue();
            if (content_v === undefined || content_v === null) return;
            let connected_node;
            if (this.__content_is_Node) {
                connected_node = content_v;
            } else {
                connected_node = document.createComment(content_v);
            }
            if (this.visible.getValue()) {
                this.connected_node = connected_node;
                __decideRender(this, renderTarget, position);
            } else this.__visible_cached_node = connected_node;
            if (_storing) this.__rendered_target = renderTarget, this.__rendered_position = position;
            this.isMounted = true;
        }
        redrawing() {
            if (this.isHidden()) return;
            this.connected_node.textContent = this.content.getValue();
        }
        reload() {
            super.reload();
            const visible_state = this.__getReloadedVisible();
            if (this.content.updateValue()) {
                this.#reloadTrue(visible_state);
            } else if (visible_state.visible) {
                this.__showLogic();
            }
        }
        #reloadTrue({visible: visible, target: target}) {
            this.#setContentType();
            const val = this.content.getValue();
            if (val === undefined || val === null) {
                this.hide();
                return;
            }
            const node = this[target];
            if (this.__content_is_Node) {
                if (node) {
                    node.textContent = val.textContent;
                    if (visible && !node.isConnected) this.__showLogic();
                } else {
                    this[target] = val;
                    if (visible) this.__showLogic();
                }
                return;
            }
            if (node) {
                node.textContent = val;
                if (visible && !node.isConnected) this.__showLogic();
            } else if (this.__visible_cached_node) {
                this.__visible_cached_node.textContent = val;
                this.connected_node = this.__visible_cached_node;
                if (visible) this.__showLogic();
            } else {
                this[target] = document.createComment(val);
                if (visible) this.__showLogic();
            }
        }
        toHtml() {
            return EliceComment.#__toHtml(this);
        }
        static #__toHtml=isServer ? function(elice_cmt) {
            return elice_cmt.isHidden() ? "" : "\x3c!--" + convertToEscape(elice_cmt.content.getValue()) + "--\x3e";
        } : function(elice_cmt) {
            if (elice_cmt.isHidden()) return "";
            if (elice_cmt.__content_is_Node) return "\x3c!--" + convertToEscape(elice_cmt.connected_node.textContent) + "--\x3e";
            return "\x3c!--" + convertToEscape(elice_cmt.content.getValue()) + "--\x3e";
        };
        cleanup(remove_node = this.connected_node, _progressive) {
            if (remove_node && isClient) this.connected_node.remove();
            this.content.cleanup();
            super.cleanup(_progressive);
        }
        #setContentType() {
            const val = this.content.getValue();
            if (typeof val === "object") {
                if (isServer) throw new Error("Error! Need Comment Node");
                if (val === null) {
                    this.__content_is_Node = false;
                } else if (val instanceof Comment) {
                    this.__content_is_Node = true;
                } else {
                    throw new Error("Need Comment Node");
                }
                return;
            }
            this.__content_is_Node = false;
        }
    }
    function el(tag = undefined, attributes = {}) {
        const processor = new Elice(tag, attributes);
        function appendChildren(...children) {
            processor.appendChildrenArr(children);
            return appendChildren;
        }
        Object.defineProperty(appendChildren, "elice", {
            get() {
                return processor;
            }
        });
        Object.defineProperty(appendChildren, "element", {
            get() {
                return processor.connected_node;
            }
        });
        return appendChildren;
    }
    function txt(content = undefined, attributes = {}) {
        const processor = new EliceText(content, attributes);
        const result = () => undefined;
        Object.defineProperty(result, "elice", {
            get() {
                return processor;
            }
        });
        Object.defineProperty(result, "node", {
            get() {
                return processor.connected_node;
            }
        });
        return result;
    }
    function cmt(content = undefined, attributes = {}) {
        const processor = new EliceComment(content, attributes);
        const result = () => undefined;
        Object.defineProperty(result, "elice", {
            get() {
                return processor;
            }
        });
        Object.defineProperty(result, "node", {
            get() {
                return processor.connected_node;
            }
        });
        return result;
    }
    function defer(deferElGenerator, placeholderEl, errorEl) {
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
                    };
                    break decidePlaceHolder;

                  case EliceType.EliceText:
                    returnsPlaceholderEl.elice.render = function(...args) {
                        EliceText.prototype.render.call(this, ...args);
                        remoteController();
                    };
                    break decidePlaceHolder;

                  case EliceType.EliceComment:
                    returnsPlaceholderEl.elice.render = function(...args) {
                        EliceComment.prototype.render.call(this, ...args);
                        remoteController();
                    };
                    break decidePlaceHolder;
                }
            }
            returnsPlaceholderEl = new EliceNode;
            returnsPlaceholderEl.render = function(...args) {
                EliceNode.prototype.render.call(this, ...args);
                remoteController();
            };
            elice_node = true;
        }
        function remoteController() {
            const elice = elice_node ? returnsPlaceholderEl : returnsPlaceholderEl.elice;
            isClient && deferElGenerator().then(val => {
                if (elice.isUnmounted) return;
                if (elice.parent) {
                    elice.parent.__replaceChild(val, elice.child_index, elice.__dynamic_child_index);
                    return;
                } else if (elice.__rendered_target) {
                    const wrapper = new Elice;
                    wrapper.appendChildren(val);
                    const result = wrapper.children;
                    wrapper.children = [];
                    wrapper.cleanup();
                    result.forEach(r => {
                        if (!r) return;
                        if (Array.isArray(r)) {
                            switch (elice.__rendered_position) {
                              case EliceRenderPosition.beforebegin:
                              case EliceRenderPosition.afterend:
                                {
                                    for (let i = r.length - 1; i >= 0; i--) {
                                        r[i].render(elice.__rendered_target, elice.__rendered_position);
                                    }
                                    break;
                                }

                              default:
                                {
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
            }).catch(e => {
                if (elice.isUnmounted) return;
                console.error(e);
                if (!errorEl) return;
                if (elice.parent) {
                    elice.parent.__replaceChild(errorEl, elice.child_index, elice.__dynamic_child_index);
                    return;
                } else if (elice.__rendered_target) {
                    errorEl.elice.render(elice.__rendered_target, elice.__rendered_position);
                }
                elice.cleanup();
            });
        }
        return returnsPlaceholderEl;
    }
    function createState(initial_state) {
        return new EliceState(initial_state);
    }
    class EliceState extends EliceRef {
        #connected_elice=new Set;
        #state;
        #typeof_state;
        constructor(initial_state) {
            super();
            this.#state = initial_state;
            this.#typeof_state = typeof initial_state;
        }
        __connectElice(elice) {
            this.#connected_elice.add(elice);
        }
        __disconnectElice(elice) {
            this.#connected_elice.delete(elice);
        }
        get value() {
            return this.#state;
        }
        set value(new_state) {
            const t = typeof new_state;
            if (t === this.#typeof_state) {
                if (t === "object") {
                    this.#updateState(new_state, t);
                } else if (!Object.is(this.#state, new_state)) {
                    this.#updateState(new_state, t);
                }
            } else {
                this.#updateState(new_state, t);
            }
        }
        #updateState(new_state, typeof_new_state = typeof new_state) {
            this.#state = new_state;
            this.#typeof_state = typeof_new_state;
            this.#connected_elice.forEach(el => {
                el.reload();
            });
        }
    }
    class EliceMark {
        #mark;
        constructor(init_mark = false) {
            this.#mark = init_mark;
        }
        setMark(new_mark = true) {
            this.#mark = new_mark;
        }
        getMark() {
            return this.#mark;
        }
    }
    class EliceReactor {
        #handler;
        constructor(handler) {
            this.#handler = handler;
        }
        sendReaction(...args) {
            this.#handler(...args);
        }
    }
    exports.Elice = Elice;
    exports.EliceAttribute = EliceAttribute;
    exports.EliceClass = EliceClass;
    exports.EliceComment = EliceComment;
    exports.EliceGenerator = EliceGenerator;
    exports.EliceMark = EliceMark;
    exports.EliceNode = EliceNode;
    exports.EliceProperty = EliceProperty;
    exports.EliceReactor = EliceReactor;
    exports.EliceRef = EliceRef;
    exports.EliceRefBase = EliceRefBase;
    exports.EliceRefList = EliceRefList;
    exports.EliceRenderPosition = EliceRenderPosition;
    exports.EliceState = EliceState;
    exports.EliceStyle = EliceStyle;
    exports.EliceTag = EliceTag;
    exports.EliceText = EliceText;
    exports.EliceType = EliceType;
    exports.EliceVisible = EliceVisible;
    exports.EliceXmlNS = EliceXmlNS;
    exports.cmt = cmt;
    exports.createRef = createRef;
    exports.createState = createState;
    exports.defer = defer;
    exports.el = el;
    exports.txt = txt;
});
