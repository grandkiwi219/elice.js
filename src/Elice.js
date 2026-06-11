import { ElAttribute, ElClass, ElProperty, ElStyle, ElTag, ElXmlNS } from "./ElProperty.js";
import { ElReactor } from "./ElReactor.js";
import { convertToEscape, isClient, isEmptyValue, isServer } from "./utils/index.js";


// TODO: undefined attribute -> remove, null attribute -> remain, non-value att

export class Elice {

    // TODO: 비동기 우선순위 파악용 만들 것 -> 숫자가 가장 큰 index 가 존재할 경우 작은 index 는 무시
    // static #_next_index = 0;

    // index = -1;


    /**
     * child index by parent
     */
    child_index = -1;
    /**
     * child index by parent
     */
    __dynamic_child_index = -1;



    isMounted = false;
    isUnmounted = false;

    __mountReactor = new ElReactor(() => {
        
    });
    __unmountReactor = new ElReactor(() => {

    });



    /** @type {EliceChild | undefined} */
    parent = undefined;
    /** @type {EliceChild | undefined} */
    prev = undefined;
    /** @type {EliceChild | undefined} */
    next = undefined;
    /** @type {EliceChild | undefined} */
    __current_child = undefined; 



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
    /** @type {{ index: number, generator: () => boolean }[]} */
    __dynamicChildren = [];



    /** @type {HTMLElement | undefined} */
    connected_element = undefined;



    /**
     * @param {string | undefined | HTMLElement | (() => string | undefined | HTMLElement)} tag 
     * @param {Record<string, any>} attributes
     */
    constructor(tag, attributes = {}) {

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
        Elice.#__setXmlNSAboutTag(this);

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
     * @typedef {{ elice: EliceChild } | any} AllowedEliceChild  | EliceChild | Node | string | number | bigint | boolean | undefined | null
     */
    /**
     * @param  {AllowedEliceChild[]} children 
     */
    appendChildren(...children) {
        for (let i = 0; i < children.length; i++) {
            Elice.#__setupChild.call(this, children[i]);
        }
    }
    /**
     * @this {Elice}
     * @param {AllowedEliceChild} child 
     */
    static #__setupChild(child) {

        // CMT: 이 함수는 connected_element 에는 영향을 주지 않아야 함
        //      이 함수는 그저 children 과 dynamic_children 에 분류해서 저장할 뿐이여야 함
        //      직접적인 connected_element 와의 상호작용은 render 함수를 따로 만들어서 
        //      전체적으로 다시 한 번 더 루프를 돌 때 할 것

        //      => 그럼 왜 이렇게 루프를 한 번 더 도는가?
        //         서버 측에서는 connected_element 자체가 필요가 없음은 물론
        //         hydrate 시에는 이미 생성된 상태면 곤란할 수 있음
        //         손실은 루프를 한 번 더 돈다라는 것일 뿐

        if (typeof child === 'function') {

            if (typeof child?.elice === 'object') {

                if (child?.elice instanceof Elice) {
    
                    if (child.elice.isHidden())
                        return;
    
                    Elice.#__setupChildForElice.call(this, child.elice);
                }

                else if (child?.elice instanceof EliceText) {

                    if (child.elice.isHidden())
                        return;
    
                    Elice.#__setupChildForEliceText.call(this, child.elice);
                }

                else if (child?.elice instanceof EliceComment) {

                    if (child.elice.isHidden())
                        return;
    
                    Elice.#__setupChildForEliceComment.call(this, child.elice);
                }
            }

            else {

                const dynamic_index = (child.elice.__dynamic_child_index = this.__dynamicChildren.length);

                this.__dynamicChildren.push({
                    index: dynamic_index,
                    generator: child
                });

                Elice.#__setupChildForDynamic.call(this, child);
            }
        }

        else if (Array.isArray(child)) {
            for (let i = 0; i < child.length; i++) {
                Elice.#__setupChild.call(this, child[i]);
            }
        }

        else if (child === undefined || child === null || Number.isNaN(child)) {
            // not dynamic => ignore
            return;
        }

        else if (isClient && child instanceof Node) {
            // 클라이언트서 각 노드별 처리

            if (child instanceof HTMLElement) {
                const el_child = new Elice(child);
                el_child.className.initClass(child.classList);
                el_child.style.initStyle(child.style);

                Elice.#__setupChildForElice.call(this, el_child);
            }

            else if (child instanceof Text) {
                
            }

            else if (child instanceof Comment) {

            }
        }

        else if (typeof child === 'object') {

            if (child instanceof Elice) {
    
                if (child.isHidden())
                    return;
    
                Elice.#__setupChildForElice.call(this, child);
            }

            else if (child instanceof EliceText) {

                if (child.isHidden())
                    return;

                Elice.#__setupChildForEliceText.call(this, child);
            }

            else if (child instanceof EliceComment) {

                if (child.isHidden())
                    return;

                Elice.#__setupChildForEliceComment.call(this, child);
            }
        }

        else {
            const content = '' + child;
            // EliceText [ txt(child); ]
        }
    }
    /**
     * @this {Elice}
     * @param {Elice} child 
     */
    static #__setupChildForElice(child) {
        child.child_index = this.children.length;

        child.parent = this;
        child.prev = this.__current_child;

        this.__current_child = child;

        this.children.push(child);
    }
    /**
     * @this {Elice}
     * @param {EliceText} child 
     */
    static #__setupChildForEliceText(child) {


        this.children.push(child);
    }
    /**
     * @this {Elice}
     * @param {EliceComment} child 
     */
    static #__setupChildForEliceComment(child) {


        this.children.push(child);
    }
    /**
     * @this {Elice}
     * @param {AllowedEliceChild} child 
     */
    static #__setupChildForDynamic(child) {

    }





    /**
     * If tag is not undefined, return true.
     * @returns {boolean}
     */
    isHidden() {
        return !this.tag.getValue();
    }





    toHtml() {
        return Elice.#__toHtml(this);
    }
    /**
     * @type {(elice: Elice) => string}
     */
    static #__toHtml = isServer
        ? function(elice) {
            if (elice.tag) {
                const children_str = Elice.#__toHTMLChild(elice.children);
                const tag = elice.tag.getValue(),
                    xmlns = elice.xmlns.getURI();
                    // className = elice.className.getValue(),
                    // style = elice.style.getValue();
                let attributes = '';

                for (let i = 0; i < elice.attributes.length; i++) {
                    const val = elice.attributes[i].value.getValue();

                    if (val !== undefined && val !== null && !Number.isNaN(val))
                        attributes += ' ' + elice.attributes[i].key + '="' + val + '"';
                }

                let content = tag;

                if (xmlns) content += ' xmlns="' + xmlns + '"';
                // if (className) content += ' class="' + className + '"';
                // if (style) content += ' style="' + style + '"';

                return '<' + content + '>'
                    + children_str
                + '</' + tag + '>';
            }

            return '';
        }
        : function(elice) {
            const tag = elice.tag.getValue();

            if (typeof tag === "string") {
                const children_str = Elice.#__toHTMLChild(elice.children);

                return '<' + tag + '>'
                    + children_str
                + '</' + tag + '>';
            }
            else if (tag instanceof HTMLElement) {
                return 'tag'; // - - -
            }

            return '';
        };
    /**
     * @param {EliceChildren} child 
     */
    static #__toHTMLChild(child) {
        if (!child) return '';

        if (Array.isArray(child)) {
            let result = '';
            for (let i = 0; child.length; i++) {
                result += Elice.#__toHTMLChild(child);
            }
            return result;
        }

        return child.toHtml();
    }





    cleanup() {
        Elice.#__cleanup(this);
    }
    /**
     * @param {Elice} elice 
     */
    static #__cleanup(elice) {
        /* elice.connected_element.remove() */;
        elice.connected_element = undefined;

        Elice.#__cleanupChildren(elice.children);
        elice.children.length = 0;
        elice.__dynamicChildren = [];

        elice.parent
            = elice.prev
            = elice.next
            = undefined;

        elice.child_index
            = elice.__dynamic_child_index
            = -1;

        elice.isUnmounted = true;
    }
    /**
     * @param {EliceChildren[]} children 
     */
    static #__cleanupChildren(children) {

        while (children.length > 0) {
            const child = children.pop();

            if (!child) continue;

            if (Array.isArray(child)) {
                Elice.#__cleanupChildren(child);
                continue;
            }

            child.cleanup();
        }
    }





    /**
     * @param {Elice} elice
     */
    static #__setXmlNSAboutTag(elice) {
        let tmp_xmlns = undefined;

        const tag_v = elice.tag.getValue();
        switch (typeof tag_v) {
            case "string": {
                elice.__tag_is_HTMLElement = false;
                tmp_xmlns = ElTag.__decideXmlNS(tag_v);
                break;
            }

            case "undefined": {
                elice.__tag_is_HTMLElement = false;
                break;
            }

            case "object": {
                if (isServer)
                    throw new Error("Error! Need HTMLElement");

                if (tag_v instanceof HTMLElement) {
                    elice.__tag_is_HTMLElement = true;
                    elice.connected_element = tag_v;
                }
                else {
                    throw new Error("Need HTMLElement");
                }

                return;
            }

            default: 
                elice.__tag_is_HTMLElement = false;
                return;
        }

        if (tmp_xmlns && !elice.xmlns.getValue())
            elice.xmlns.setValue(tmp_xmlns);
    }





    // static getNextIndex() {
    //     return this.#_next_index;
    // }

}





export class EliceText {
    
    /** @type {ElAttribute} */
    content;

    /** @type {Text | undefined} */
    connected_node = undefined;

    /** @type {EliceChild | undefined} */
    parent = undefined;
    /** @type {EliceChild | undefined} */
    prev = undefined;
    /** @type {EliceChild | undefined} */
    next = undefined;

    child_index = -1;
    __dynamic_child_index = -1;

    /**
     * @param {any} content 
     */
    constructor(content) {
        this.content = ElProperty.__bindInitValue(content, ElAttribute);
    }

    isHidden() {
        return !isEmptyValue(this.content.getValue());
    }

    toHtml() {
        return this.isHidden()
            ? undefined
            : convertToEscape(this.content.getValue());
    }
    
    cleanup() {
        EliceText.#__cleanup(this);
    }
    /**
     * @param {EliceText} elice_txt 
     */
    static #__cleanup(elice_txt) {
        if (isClient && elice_txt.connected_node)
            elice_txt.connected_node.remove();

        // @ts-ignore
        elice_txt.content 
            = elice_txt.connected_node
            = elice_txt.parent
            = elice_txt.prev
            = elice_txt.next
            = undefined;

        elice_txt.child_index
            = elice_txt.__dynamic_child_index
            = -1;
    }
}





export class EliceComment {

    /** @type {ElAttribute} */
    content;

    /** @type {Comment | undefined} */
    connected_node = undefined;

    /** @type {EliceChild | undefined} */
    parent = undefined;
    /** @type {EliceChild | undefined} */
    prev = undefined;
    /** @type {EliceChild | undefined} */
    next = undefined;

    child_index = -1;
    __dynamic_child_index = -1;

    /**
     * @param {any} content 
     */
    constructor(content) {
        this.content = ElProperty.__bindInitValue(content, ElAttribute);
    }

    isHidden() {
        return !isEmptyValue(this.content.getValue());
    }

    toHtml() {
        return this.isHidden()
            ? undefined
            : '<!--' + convertToEscape(this.content.getValue()) + '-->';
    }
    
    cleanup() {
        EliceComment.#__cleanup(this);
    }
    /**
     * @param {EliceComment} elice_cmt 
     */
    static #__cleanup(elice_cmt) {
        if (isClient && elice_cmt.connected_node)
            elice_cmt.connected_node.remove();

        // @ts-ignore
        elice_cmt.content 
            = elice_cmt.connected_node
            = elice_cmt.parent
            = elice_cmt.prev
            = elice_cmt.next
            = undefined;

        elice_cmt.child_index
            = elice_cmt.__dynamic_child_index
            = -1;
    }
}
