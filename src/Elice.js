import { ElAttribute, ElClass, ElProperty, ElStyle, ElTag, ElXmlNS } from "./ElProperty.js";
import { ElReactor } from "./ElReactor.js";
import { convertToEscape, isClient, isServer } from "./utils/index.js";


// TODO: undefined attribute -> remove, null attribute -> remain, non-value att

export class EliceNode {

    /**
     * child index by parent
     */
    child_index = -1;
    /**
     * child index by parent
     */
    __dynamic_child_index = -1;


    /** @type {EliceChild | undefined} */
    parent = undefined;
    /** @type {EliceChild | undefined} */
    prev = undefined;
    /** @type {EliceChild | undefined} */
    next = undefined;


    /** @type {Node | undefined} */
    connected_node = undefined;


    /** @returns {boolean} */
    isHidden() { return false; }

    /**
     * @param {HTMLElement | Element | DocumentFragment} [renderTarget] 
     * @returns {void}
     */
    render(renderTarget) {}

    reload() {}

    // reappend() {}

    /**
     * connected_node 가 존재할 때 사용하여, 자기자신의 특성을 재할당을 시도
     */
    redrawing() {}

    /** @returns {string} */
    toHtml() { return ''; }

    /** @returns {void} */
    cleanup() {}
}

export class Elice extends EliceNode {

    // TODO: 비동기 우선순위 파악용 만들 것 -> 숫자가 가장 큰 index 가 존재할 경우 작은 index 는 무시
    // static #_next_index = 0;

    // index = -1;



    isMounted = false;
    isUnmounted = false;

    __mountReactor = new ElReactor(() => {
        
    });
    __unmountReactor = new ElReactor(() => {

    });



    /** @type {EliceChild | undefined} */
    __last_child = undefined;



    /** @type {ElTag} */
    tag;
    __tag_is_HTMLElement = false;
    /** @type {ElXmlNS} */
    xmlns;
    /** @type {ElStyle} */
    style;
    /** @type {ElClass} */
    className;

    /** @type {{ key: string, value: ElAttribute }[]} */
    attributes = [];



    /** @type {EliceChildren[]} */
    children = [];
    /** @type {{ index: number, generator: AllowedDynamicEliceChild }[]} */
    __dynamicChildren = [];



    /** @type {HTMLElement | Element | undefined} */
    connected_node = undefined;



    /**
     * @param {ElTagValue | (() => ElTagValue)} tag 
     * @param {ElAttributes} attributes
     */
    constructor(tag, attributes = {}) {
        super();

        let {
            xmlns,
            style,
            className,
            on,
            ref,
            states,
            data,
            ..._attributes
        } = attributes;




        this.tag = ElProperty.__bindInitValue(tag, ElTag);

        this.xmlns = ElProperty.__bindInitValue(xmlns, ElXmlNS);
        this.#__setXmlNSAboutTag();

        this.style = ElProperty.__bindInitValue(style, ElStyle);
        this.className = ElProperty.__bindInitValue(className, ElClass);

        for (const att in _attributes) {
            this.attributes.push({ 
                key: att,
                value: ElProperty.__bindInitValue(att, ElAttribute)
            });
        }


        /* 

            on;
            ref;
            state;

        */


        // this.index = Elice.#_next_index++;
    }


    /**
     * @param  {AllowedEliceChild[]} children 
     */
    appendChildren(...children) {
        for (let i = 0; i < children.length; i++) {
            this.#__setupChild(children[i]);
        }

        return this;
    }
    /**
     * @param  {AllowedEliceChild[]} children 
     */
    appendChildrenArr(children) {
        for (let i = 0; i < children.length; i++) {
            this.#__setupChild(children[i]);
        }
    }
    /**
     * @this {Elice}
     * @param {AllowedEliceChild} child 
     */
    #__setupChild(child) {

        // CMT: 이 함수는 connected_node 에는 영향을 주지 않아야 함
        //      이 함수는 그저 children 과 dynamic_children 에 분류해서 저장할 뿐이여야 함
        //      직접적인 connected_node 와의 상호작용은 render 함수를 따로 만들어서 
        //      전체적으로 다시 한 번 더 루프를 돌 때 할 것

        //      => 그럼 왜 이렇게 루프를 한 번 더 도는가?
        //         서버 측에서는 connected_node 자체가 필요가 없음은 물론
        //         hydrate 시에는 이미 생성된 상태면 곤란할 수 있음
        //         손실은 루프를 한 번 더 돈다라는 것일 뿐

        if (typeof child === 'function') {

            if (typeof /** @type {El} */(child)?.elice === 'object') {
                Elice.#__setupChild__EliceNode(this, /** @type {El} */(child).elice);
            }

            else {
                this.#__setupChild__Dynamic(/** @type {AllowedDynamicEliceChild} */(child));
            }
        }

        else if (Array.isArray(child)) {
            for (let i = 0; i < child.length; i++) {
                this.#__setupChild(child[i]);
            }
        }

        else if (child === undefined || child == null) {
            // not dynamic => ignore
            return;
        }

        else if (typeof child === 'object') {
            Elice.#__setupChild__Object(this, child);
        }

        else {
            const el_child = new EliceText(child);

            this.#__settingChild__EliceChild(el_child);
        }
    }
    /**
     * @param {EliceChild} child 
     * @param {number} [dynamic_index=-1]
     */
    #__settingChild__EliceChild(child, dynamic_index = -1) {
        child.child_index = this.children.length;
        child.__dynamic_child_index = dynamic_index;

        child.parent = this;
        if (this.__last_child) {
            child.prev = this.__last_child;
            child.prev.next = child;
        }

        this.__last_child = child;

        this.children.push(child);
    }
    /**
     * EliceNode로써 처리될 시 false 반환
     * @param {Elice} elice
     * @param {EliceChild} child 
     * @returns {boolean}
     */
    static #__setupChild__EliceNode(elice, child) {
        if (child instanceof EliceNode) {

            if (child.isHidden())
                return false;

            elice.#__settingChild__EliceChild(/** @type {EliceChild} */(child));
            return false;
        }

        return true;
    }
    /**
     * @type {(elice: Elice, child: object) => void}
     */
    static #__setupChild__Object = isServer
        ? function(elice, child) {
            if (
                Elice.#__setupChild__EliceNode(elice, child)
                && isClient && child instanceof Node
            ) {
                // 클라이언트서 각 노드별 처리

                let el_child = undefined;

                if (child instanceof Element) {
                    el_child = new Elice(child);
                    el_child.className.initClass(child.classList);
                    /* @ts-ignore */
                    el_child.style.initStyle(child?.style);
                }

                else if (child instanceof Text) {
                    el_child = new EliceText(child);
                }

                else if (child instanceof Comment) {
                    el_child = new EliceComment(child);
                }

                else return;

                elice.#__settingChild__EliceChild(el_child);
            }
        }
        : Elice.#__setupChild__EliceNode


    /**
     * @param {AllowedDynamicEliceChild} component 
     * @param {boolean} [register=true] register information at __dynamicChildren
     */
    #__setupChild__Dynamic(component, register = true) {
        const child = component();

        const child_index = this.children.length;
        const dynamic_index = this.__dynamicChildren.length;

        if (typeof child === 'function') {

            if (typeof /** @type {El} */(child)?.elice === 'object') {
                Elice.#__setupChild__Dynamic__EliceNode(this, /** @type {El} */(child).elice, dynamic_index);
            }

            else {
                this.#__setupChild__Dynamic(/** @type {AllowedDynamicEliceChild} */(child), false);
            }
        }

        else if (Array.isArray(child)) {
            /** @type {EliceChild[]} */
            const flattened_array = [];

            for (let i = 0; i < child.length; i++) {
                this.#__setupChild__Dynamic__Array(flattened_array, child[i]);
            }

            this.children.push(flattened_array);
        }

        else if (child === undefined || child == null) {
            this.children.push(undefined);
        }

        else if (typeof child === 'object') {
            Elice.#__setupChild__Dynamic__Object(this, child, dynamic_index);
        }

        else {
            const el_child = new EliceText(child);

            this.#__settingChild__EliceChild(el_child, dynamic_index);
        }


        if (register) {
            this.__dynamicChildren.push({
                index: child_index,
                generator: component
            });
        }
    }
    /**
     * @param {EliceChild} child 
     * @param {number} [dynamic_index=-1]
     */
    #__settingChild__Dynamic__EliceChild(child, dynamic_index = -1) {
        child.child_index = this.children.length;
        child.__dynamic_child_index = dynamic_index;

        child.parent = this;
        child.prev = this.__last_child;

        if (!child.isHidden()) {
            if (this.__last_child)
                this.__last_child.next = child;
            this.__last_child = child;
        }

        this.children.push(child);
    }
    /**
     * EliceNode로써 처리될 시 false 반환
     * @param {Elice} elice
     * @param {EliceChild} child 
     * @param {number} [dynamic_index] 
     * @returns {boolean}
     */
    static #__setupChild__Dynamic__EliceNode(elice, child, dynamic_index) {
        if (child instanceof EliceNode) {

            elice.#__settingChild__Dynamic__EliceChild(/** @type {EliceChild} */(child), dynamic_index);
            return false;
        }

        return true;
    }
    /**
     * @type {(elice: Elice, child: object, dynamic_index?: number) => void}
     */
    static #__setupChild__Dynamic__Object = isServer
        ? function(elice, child, dynamic_index) {
            if (
                Elice.#__setupChild__Dynamic__EliceNode(elice, child, dynamic_index)
                && isClient && child instanceof Node
            ) {
                // 클라이언트서 각 노드별 처리

                let el_child = undefined;

                if (child instanceof Element) {
                    el_child = new Elice(child);
                    el_child.className.initClass(child.classList);
                    /* @ts-ignore */
                    el_child.style.initStyle(child?.style);
                }

                else if (child instanceof Text) {
                    el_child = new EliceText(child);
                }

                else if (child instanceof Comment) {
                    el_child = new EliceComment(child);
                }

                else return;

                elice.#__settingChild__Dynamic__EliceChild(el_child, dynamic_index);
            }
        }
        : Elice.#__setupChild__Dynamic__EliceNode


    /**
     * @param {EliceChild[]} arr
     * @param {AllowedEliceChild} child 
     */
    #__setupChild__Dynamic__Array(arr, child) {

        if (typeof child === 'function') {

            if (typeof /** @type {El} */(child)?.elice === 'object') {
                Elice.#__setupChild__Dynamic__Array__EliceNode(this, /** @type {El} */(child).elice, arr);
            }

            else {
                this.#__setupChild__Dynamic__Array(arr, child());
            }
        }

        else if (Array.isArray(child)) {

            for (let i = 0; i < child.length; i++) {
                this.#__setupChild__Dynamic__Array(arr, child[i]);
            }
        }

        else if (child === undefined || child == null) {
            // 칸 예약 불필요
            return;
        }

        else if (typeof child === 'object') {
            Elice.#__setupChild__Dynamic__Array__Object(this, child, arr);
        }

        else {
            const el_child = new EliceText(child);

            this.#__settingChild__Dynamic__Array__EliceChild(el_child);

            arr.push(el_child);
        }
    }
    /**
     * @param {EliceChild} child
     */
    #__settingChild__Dynamic__Array__EliceChild(child) {
        child.child_index = this.children.length;
        child.__dynamic_child_index = this.__dynamicChildren.length;

        child.parent = this;
        if (this.__last_child) {
            child.prev = this.__last_child;
            child.prev.next = child;
        }

        this.__last_child = child;
    }
    /**
     * EliceNode로써 처리될 시 false 반환
     * @param {Elice} elice
     * @param {EliceChild} child
     * @param {EliceChild[]} arr 
     * @returns {boolean}
     */
    static #__setupChild__Dynamic__Array__EliceNode(elice, child, arr) {
        if (child instanceof EliceNode) {

            if (child.isHidden())
                return false;

            elice.#__settingChild__Dynamic__Array__EliceChild(/** @type {EliceChild} */(child));
            arr.push(child);
            return false;
        }

        return true;
    }
    /**
     * @type {(elice: Elice, child: object, arr: EliceChild[]) => void}
     */
    static #__setupChild__Dynamic__Array__Object = isServer
        ? function(elice, child, arr) {
            if (
                Elice.#__setupChild__Dynamic__Array__EliceNode(elice, child, arr)
                && isClient && child instanceof Node
            ) {
                // 클라이언트서 각 노드별 처리

                let el_child = undefined;

                if (child instanceof Element) {
                    el_child = new Elice(child);
                    el_child.className.initClass(child.classList);
                    /* @ts-ignore */
                    el_child.style.initStyle(child?.style);
                }

                else if (child instanceof Text) {
                    el_child = new EliceText(child);
                }

                else if (child instanceof Comment) {
                    el_child = new EliceComment(child);
                }

                else return;

                elice.#__settingChild__Dynamic__Array__EliceChild(el_child);
                arr.push(el_child);
            }
        }
        : Elice.#__setupChild__Dynamic__Array__EliceNode





    /**
     * If tag is not undefined, return true.
     * @returns {boolean}
     */
    isHidden() {
        return !this.tag.getValue();
    }





    /**
     * @param {HTMLElement | Element | DocumentFragment} [renderTarget=document.body] 
     * @returns {void}
     */
    render(renderTarget = document.body) {
        const tag_v = this.tag.getValue();

        if (!tag_v) return;

        const fragment = document.createDocumentFragment();

        const children = this.children;
        for (let i = 0; i < children.length; i++) {
            const child = children[i];

            if (child) {
                if (Array.isArray(child)) {
                    for (let j = 0; j < child.length; j++) {
                        child[j].render(fragment);
                    }
                }
                else {
                    child.render(fragment);
                }
            }
        }

        this.connected_node = ElTag.__generateElement(tag_v, this.__tag_is_HTMLElement, this.xmlns.getURI());

        const connected_node = this.connected_node;

        if (connected_node) {
            this.redrawing();

            connected_node.appendChild(fragment);
            renderTarget.appendChild(connected_node);
        }
    }





    redrawing() {

        const connected_node = /** @type { HTMLElement | Element} */(this.connected_node);

        const className = this.className.getValueStr();
        if (className) {
            connected_node.className = connected_node.className 
                ? connected_node.className + ' ' + className
                : className;
        }

        Object.assign(/** @type {HTMLElement} */(connected_node).style, 
            this.style.getValue()
        );

        const attributes = this.attributes;

        for (let i = 0; i < attributes.length; i++) {
            const att = attributes[i];

            const att_v = att.value.getValue();

            if (att_v === undefined || att_v === null || Number.isNaN(att_v))
                continue;

            connected_node.setAttribute(att.key, att_v);
        }
    }





    /**
     * @returns {string}
     */
    toHtml() {
        return Elice.#__toHtml(this);
    }
    /**
     * @type {(elice: Elice) => string}
     */
    static #__toHtml = isServer
        ? function(elice) {
            if (elice.tag) {
                return elice.#__toHtmlForTag();
            }

            return '';
        }
        : function(elice) {
            const tag = elice.tag.getValue();

            if (typeof tag === "string") {
                return elice.#__toHtmlForTag();
            }
            else if (tag instanceof HTMLElement) {
                return tag.outerHTML;
            }

            return '';
        };
    /**
     * @returns {string}
     */
    #__toHtmlForTag() {
        const children_str = this.#__toHtmlChild(this.children);


        const tag = this.tag.getValue(),
            xmlns = this.xmlns.getURI(),
            className = this.className.getValueStr(),
            style = this.style.getValueStr();


        let attributes = '';
        for (let i = 0; i < this.attributes.length; i++) {
            const val = this.attributes[i].value.getValue();

            if (val !== undefined && val !== null && !Number.isNaN(val))
                attributes += ' ' + this.attributes[i].key + '="' + val + '"';
        }


        let content = tag;


        if (xmlns) content += ' xmlns="' + xmlns + '"';
        if (className) content += ' class="' + className + '"';
        if (style) content += ' style="' + style + '"';


        return '<' + content + '>'
            + children_str
        + '</' + tag + '>';
    }
    /**
     * @param {EliceChildren[] | EliceChildren} child 
     * @returns {string}
     */
    #__toHtmlChild(child) {
        if (!child) return '';

        if (Array.isArray(child)) {
            let result = '';
            for (let i = 0; i < child.length; i++) {
                result += this.#__toHtmlChild(child[i]);
            }
            return result;
        }

        return child.toHtml();
    }





    /**
     * @param {boolean | HTMLElement | Element | undefined} [remove_node] remove this child
     */
    cleanup(remove_node = this.connected_node) {
        if (remove_node && isClient)
            /** @type {HTMLElement} */(this.connected_node).remove();
        this.connected_node = undefined;

        this.parent
            = this.prev
            = this.next
            = undefined;

        this.child_index
            = this.__dynamic_child_index
            = -1;

        this.isUnmounted = true;

        this.tag.cleanup();
        this.xmlns.cleanup();
        this.className.cleanup();
        this.style.cleanup();

        const attributes = this.attributes;

        for (let i = 0; i < attributes.length; i++) {
            attributes[i].value.cleanup();
        }
        attributes.length = 0;

        this.__dynamicChildren.length = 0;
        this.#__cleanupChildren(this.children);
        this.children.length = 0;
    }
    /**
     * @param {EliceChildren[]} children 
     */
    #__cleanupChildren(children) {

        while (children.length > 0) {
            const child = children.pop();

            if (!child) continue;

            if (Array.isArray(child)) {
                this.#__cleanupChildren(child);
                continue;
            }

            child.cleanup(false);
        }
    }





    #__setXmlNSAboutTag() {
        let tmp_xmlns = undefined;

        const tag_v = this.tag.getValue();
        switch (typeof tag_v) {
            case "string": {
                this.__tag_is_HTMLElement = false;
                tmp_xmlns = ElTag.__decideXmlNS(tag_v);
                break;
            }

            case "undefined": {
                this.__tag_is_HTMLElement = false;
                break;
            }

            case "object": {
                if (isServer)
                    throw new Error("Error! Need HTMLElement");

                if (tag_v instanceof HTMLElement) {
                    this.__tag_is_HTMLElement = true;
                    this.connected_node = tag_v;
                }
                else if (tag_v === null) {
                    this.__tag_is_HTMLElement = false;
                    break;
                }
                else {
                    throw new Error("Need HTMLElement");
                }

                return;
            }

            default: 
                this.__tag_is_HTMLElement = false;
                return;
        }

        if (tmp_xmlns && !this.xmlns.getValue())
            this.xmlns.setValue(tmp_xmlns);
    }





    // static getNextIndex() {
    //     return this.#_next_index;
    // }

}





export class EliceText extends EliceNode {

    /** @type {ElAttribute} */
    content;

    /** @type {Text | undefined} */
    connected_node = undefined;

    /**
     * @param {any} content 
     */
    constructor(content) {
        super();
        this.content = ElProperty.__bindInitValue(content, ElAttribute);
    }

    isHidden() {
        const v = this.content.getValue();

        return v === undefined || v === null;
    }

    /**
     * @param {HTMLElement | Element | DocumentFragment} renderTarget 
     */
    render(renderTarget) {
        const content_v = this.content.getValue();

        if (content_v === undefined || content_v === null)
            return;

        this.connected_node = document.createTextNode(content_v);

        renderTarget.appendChild(this.connected_node);
    }

    redrawing() {
        /** @type {Text} */(this.connected_node).textContent = this.content.getValue();
    }

    /**
     * @returns {string} 
     */
    toHtml() {
        return EliceText.#__toHtml(this);
    }
    /**
     * @type {(elice_txt: EliceText) => string}
     */
    static #__toHtml = isServer
        ? function(elice_txt) {
            return elice_txt.isHidden()
                ? ''
                : convertToEscape(elice_txt.content.getValue());
        }
        : function(elice_txt) {
            if (elice_txt.isHidden())
                return '';

            if (elice_txt.connected_node instanceof Text) 
                return convertToEscape(elice_txt.connected_node.textContent);

            return convertToEscape(elice_txt.content.getValue());
        };

    /**
     * @param {boolean | HTMLElement | Element | Node | undefined} [remove_node] remove this child
     */
    cleanup(remove_node = this.connected_node) {
        if (remove_node && isClient)
            /** @type {Text} */(this.connected_node).remove();
        this.connected_node = undefined;

        this.content.cleanup(); 

        this.connected_node
            = this.parent
            = this.prev
            = this.next
            = undefined;

        this.child_index
            = this.__dynamic_child_index
            = -1;
    }
}





export class EliceComment extends EliceNode {

    /** @type {ElAttribute} */
    content;

    /** @type {Comment | undefined} */
    connected_node = undefined;

    /**
     * @param {any} content 
     */
    constructor(content) {
        super();
        this.content = ElProperty.__bindInitValue(content, ElAttribute);
    }

    isHidden() {
        const v = this.content.getValue();

        return v === undefined || v === null;
    }

    /**
     * @param {HTMLElement | Element | DocumentFragment} renderTarget 
     */
    render(renderTarget) {
        const content_v = this.content.getValue();

        if (content_v === undefined || content_v === null)
            return;

        this.connected_node = document.createComment(content_v);

        renderTarget.appendChild(this.connected_node);
    }

    redrawing() {
        /** @type {Comment} */(this.connected_node).textContent = this.content.getValue();
    }

    /**
     * @returns {string}
     */
    toHtml() {
        return EliceComment.#__toHtml(this);
    }
    /**
     * @type {(elice_cmt: EliceComment) => string}
     */
    static #__toHtml = isServer
        ? function(elice_cmt) {
            return elice_cmt.isHidden()
                ? ''
                : '<!--' + convertToEscape(elice_cmt.content.getValue()) + '-->';
        }
        : function(elice_cmt) {
            if (elice_cmt.isHidden())
                return '';

            if (elice_cmt.connected_node instanceof Comment) 
                return '<!--' + convertToEscape(elice_cmt.connected_node.textContent) + '-->';

            return '<!--' + convertToEscape(elice_cmt.content.getValue()) + '-->';
        };

    /**
     * @param {boolean | HTMLElement | Element | Node | undefined} [remove_node] remove this child
     */
    cleanup(remove_node = this.connected_node) {
        if (remove_node && isClient)
            /** @type {Comment} */(this.connected_node).remove();
        this.connected_node = undefined;

        this.content.cleanup(); 

        this.connected_node
            = this.parent
            = this.prev
            = this.next
            = undefined;

        this.child_index
            = this.__dynamic_child_index
            = -1;
    }
}
