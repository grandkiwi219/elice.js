import { EliceAttribute, EliceClass, EliceProperty, EliceStyle, EliceTag, EliceXmlNS } from "./EliceProperty.js";
import { EliceReactor } from "./EliceReactor.js";
import { convertToEscape, isClient, isServer } from "./utils/index.js";


// NOTE: undefined attribute -> remove, null attribute -> remain, non-value att

// TODO: 자식이 부모의 xmlns 따라가게 하기

// TODO: Elice -> toHtml -> isServer -> if HTMLElement -> outerHTML? 수정해야 할 수 있음

/**
 * @enum {number}
 */
export const EliceType = {
    EliceNode: -1,
    Elice: 1,
    EliceText: 2,
    EliceComment: 3
}

export class EliceNode {

    /**
     * @type {EliceType}
     */
    __type = EliceType.EliceNode;


    isMounted = false;
    isUnmounted = false;


    /**
     * child index by parent
     */
    child_index = -1;
    /**
     * children index by parent.children->[...,[this], ...]
     */
    children_index = -1;
    /**
     * child index by parent
     */
    __dynamic_child_index = -1;


    /** @type {Elice | undefined} */
    parent = undefined;
    /** @type {EliceChild | undefined} */
    prev = undefined;
    /** @type {EliceChild | undefined} */
    next = undefined;


    /** @type {AllowedNode | undefined} */
    connected_node = undefined;
    /** @type {AllowedNode | undefined} */
    __visible_cached_node = undefined;
    /** @type {HTMLElement | Element | undefined} */
    __rendered_target = undefined;


    /** @type {EliceAttribute} */
    // visible = new EliceAttribute;


    /** @returns {boolean} */
    isHidden() { return true; }

    /**
     * @param {HTMLElement | Element | DocumentFragment} [renderTarget] 
     * @param {boolean} [_storing=true] If renderTarget is obvious, pass true as a parameter
     * @returns {void}
     */
    render(renderTarget, _storing = true) {}

    reload() {}

    // show, hide 는 reappend, rehide 와는 다르게 좀 더 무거운 작업을 도맡을 것
    // -> __visible_cached_node 변수 생성하고 여기서 저장되어 있고 connected_node 가 undefined 일 때 동작하기
    //      -> 만약 그렇지 않으면 __visible_cached_node 를 undefined 로 만든 후 connected_node 를 사용할 것

    //      -> 그니까 show 일 땐, connected_node 가 있으면 작업 리턴, 없으면 __visible_cached_node 확인 
    //         그래도 없다면, 리턴
    //          -> 근데 문제는 __visible_cached_node 가 있을 때, tag.getValue() === undefined 이면 리턴 하면서 __visible_cached_node = undefined

    //      -> hide 일 땐, connected_node 가 undefined 일 때 리턴, 그렇지 않으면 __visible_cached_node 에다가 저장 후 connected_node = undefined
    //                                                              -> 덮어씌우기 동작

    //      ㄴ> 각 노드마다 override 해서 super.show() 앞에서 tag value 혹은 content value 확인할 것
    show() {
        if (
            this.connected_node 
            || !this.__visible_cached_node
            || this.isHidden()
        ) return;

        this.connected_node = this.__visible_cached_node;
        this.__visible_cached_node = undefined;

        this.__showLogic();
    }
    /**
     * @protected
     */
    __showLogic() {

        if (this.parent) {
            this.#reappend();
        }
        else if (this.__rendered_target) {
            this.__rendered_target.appendChild(/** @type {AllowedNode} */(this.connected_node));
        }
        else {
            this.cleanup();
            throw new Error('This object was not rendered');
        }
    }

    hide() {
        if (!this.connected_node) return;

        this.__hideLogic();

        this.__visible_cached_node = this.connected_node;
        this.connected_node = undefined;
    }
    /**
     * @protected
     */
    __hideLogic() {

        if (this.parent) {
            this.#rehide();
        }
        else if (this.__rendered_target) {
            /** @type {AllowedNode} */(this.connected_node).remove();
        }
        else {
            this.cleanup();
            throw new Error('This object was not rendered');
        }
    }

    /** 
     * connected_node 가 존재할 때, 자기자신을 tag 가 undefined 일 경우일 때 사용하여,
     * 다시 할당
     * - children 이 모두 적용되었을 것을 상정하고 append
     * 
     * - parent 가 존재
     * - parent 의 자식들 중 - reload 과정에서 isHidden 으로 결정난 자식들은 스스로 prev와 next 를 정리했음을 상정
     */
    #reappend() {
        // 이미 각 노드가 reload 시 prev, next 를 정리했음을 상정
        // -> this.prev 가 없다면 child_index + @ 
        // -> !isHidden() 인 노드를 prev 로 받아들일 것

        // - prev 의 next 를 this.next 에 적용 후 this 로 적용

        // 문제점: reload 한다고 해도 원래 undefined 였던 요소가 사이에 끼어있다면?
        // -> 해결책: - @, + @ 인 부분을 검색해야 함
        //  -> 추가: 자신의 child_index 가 0일 경우와 this.parent.children.length === this.child_index 일 경우?

        // => 해결책: rehide 에서 사후처리를 담당하여 문제를 걱정할 이유를 만들어 주지 않음

        // 문제점: 새로 생긴 this 에 대해 this.next 사이의 EliceChild가 갈고리를 걸 필요가 있음

        const parent = /** @type {Elice} */(this.parent);

        if (this.prev) {
            const prev = this.prev;

            if (prev.next === /** @type {EliceChild} */(/** @type {unknown} */(this)))
                return;

            this.next = prev.next;
            prev.next = /** @type {EliceChild} */(/** @type {unknown} */(this));

            if (this.next) {
                if (/** @type {AllowedNode} */(this.next.connected_node).isConnected) {
                    /** @type {Element} */
                    (parent.connected_node)
                        .insertBefore(
                            /** @type {Element} */(this.connected_node),
                            /** @type {AllowedNode} */(this.next.connected_node)
                        );
                }
                else if (/** @type {AllowedNode} */(prev.connected_node).isConnected) {
                    /** @type {AllowedNode} */
                    (prev.connected_node).after(/** @type {Element} */(this.connected_node));
                }
                else {
                    // elice.js 메소드 사용을 방해한 것을 확인

                    /** @type {Element} */
                    (parent.connected_node)
                        .appendChild(/** @type {Element} */(this.connected_node));
                }
            }
            else {
                /** @type {Element} */
                (parent.connected_node)
                    .appendChild(/** @type {Element} */(this.connected_node));
            }

            if (this.next) {
                this.#__replaceBetweenThisAndUntilIndex(this, /** @type {EliceChild} */(/** @type {unknown} */(this)), this.next.child_index, this.next.children_index);
            }
            else {
                // prev 는 있는데 this.next 가 없다면 끝까지 순회할 것
                this.#__replaceBetweenThisAndUntilIndex(this, /** @type {EliceChild} */(/** @type {unknown} */(this)), parent.children.length - 1, -1);
            }

        }

        else {
            /** @type {Element} */
            (parent.connected_node)
                .prepend(/** @type {Element} */(this.connected_node));

            // next 붙이기 작업 
            // -> rehide 는 prev 에 관심이 있을 뿐 next 에는 관심이 없음
            this.#__replaceAndFindNext(this);
        }
    }

    /**
     * reappend 와는 반대되는 개념으로,
     * 제거 후 prev 와 next 까지 범위를 정리
     */
    #rehide() {
        /** @type {HTMLElement} */(this.connected_node).remove();

        // this.prev 사이까지는 this.prev 를 가리키고 this.next 에는 관심이 없다.
        // 따라서 this.prev 와 this 사이는 건들지 않음
        // 그렇다는 건 this.next 와 this 사이를 건들여야 함

        // 그 사이 EliceChildren 에 대해서는 #.prev 를 this.prev 로 교체를 해주는 작업이 필요
        // 그리고 마지막은 this.next 까지 혹은 this.parent.children.length 를 벗어난 경우까지 반복
        // this.next 가 있는 경우 -> this.next.prev = this.prev

        if (this.next) {
            this.#__replaceBetweenThisAndUntilIndex(this, this.prev, this.next.child_index, this.children_index);
        }
        else {
            // reload 는 parent 가 없는 경우
            // 바로 return 하여 작업이 실행되지 않게 하기 때문에 무시한다
            this.#__replaceBetweenThisAndUntilIndex(this, this.prev, /** @type {Elice} */(this.parent).children.length - 1, -1);
        }

        if (this.prev)
            this.prev.next = this.next;
    }

    /**
     * connected_node 가 존재할 때 사용하여, 자기자신의 특성을 재할당을 시도
     */
    redrawing() {}

    /** @returns {string} */
    toHtml() { return ''; }

    /** @returns {void} */
    cleanup() {
        this.connected_node
            = this.__visible_cached_node
            = this.__rendered_target
            = this.parent
            = this.prev
            = this.next
            = undefined;

        this.child_index
            = this.children_index
            = this.__dynamic_child_index
            = -1;

        this.isUnmounted = true;
    }

    /**
     * until_index 까지 모든 EliceChildren 에 대해 변경
     * @param {EliceNode} elice 
     * @param {EliceChild | undefined} prev_target #.prev = prev_target
     * @param {number} until_index elice.next.child_index or elice.parent.children.length
     * @param {number} until_children_index elice.next.children_index
     */
    #__replaceBetweenThisAndUntilIndex(elice, prev_target, until_index, until_children_index) {
        const p_children = /** @type {Elice} */(elice.parent).children;

        if (elice.children_index > -1) {

            const p_c_children = /** @type {EliceChild[]} */(p_children[elice.child_index]);

            let uci = p_c_children.length;

            let skip = false;

            if (elice.child_index === until_index) {
                uci = until_children_index;
                skip = true;
            }

            for (let i = elice.children_index + 1; i <= uci; i++) {
                p_c_children[i].prev = prev_target;
            }

            if (skip) return;
        }

        if (until_children_index > -1) {
            const p_c_children = /** @type {EliceChild[]} */(p_children[until_index]);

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
    /**
     * this.next 를 할당해야할 경우
     * @param {EliceNode} elice 
     * @param {EliceChild | undefined} [prev_target=elice.prev] > #.prev = prev_target
     */
    #__replaceAndFindNext(elice, prev_target = elice.prev) {
        const p_children = /** @type {Elice} */(elice.parent).children;

        if (elice.children_index > -1) {
            const p_c_children = /** @type {EliceChild[]} */(p_children[elice.child_index]);

            for (let i = elice.children_index + 1; i <= p_c_children.length; i++) {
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
}






export class Elice extends EliceNode {

    __type = EliceType.Elice;



    /** @type {EliceChild | undefined} */
    __last_child = undefined;


    
    /** @type {EliceTag} */
    tag;
    __tag_is_HTMLElement = false;
    /** @type {EliceXmlNS} */
    xmlns;
    /** @type {EliceStyle} */
    style;
    /** @type {EliceClass} */
    className;

    /** @type {{ key: string, value: EliceAttribute }[]} */
    attributes = [];



    /** @type {EliceChildren[]} */
    children = [];
    /** @type {{ index: number, generator: AllowedDynamicEliceChild }[]} */
    __dynamicChildren = [];



    /** @type {HTMLElement | Element | undefined} */
    connected_node = undefined;



    /**
     * @param {EliceTagValue | EliceTagGenerator} tag 
     * @param {EliceAttributes} attributes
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
            visible,
            ..._attributes
        } = attributes;




        this.tag = EliceProperty.__bindInitValue(tag, EliceTag);

        this.xmlns = EliceProperty.__bindInitValue(xmlns, EliceXmlNS);
        this.#__setupForTag();

        this.style = EliceProperty.__bindInitValue(style, EliceStyle);
        this.className = EliceProperty.__bindInitValue(className, EliceClass);

        for (const att in _attributes) {
            this.attributes.push({ 
                key: att,
                value: EliceProperty.__bindInitValue(_attributes[att], EliceAttribute)
            });
        }


        /* 

            on;
            ref;
            states;
            data;

        */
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

            this.#__settingChild__Dynamic__Array__EliceChild(el_child, arr.length);

            arr.push(el_child);
        }
    }
    /**
     * @param {EliceChild} child
     * @param {number} children_index 
     */
    #__settingChild__Dynamic__Array__EliceChild(child, children_index) {
        child.child_index = this.children.length;
        child.__dynamic_child_index = this.__dynamicChildren.length;

        child.children_index = children_index;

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

            elice.#__settingChild__Dynamic__Array__EliceChild(/** @type {EliceChild} */(child), arr.length);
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
                }

                else if (child instanceof Text) {
                    el_child = new EliceText(child);
                }

                else if (child instanceof Comment) {
                    el_child = new EliceComment(child);
                }

                else return;

                elice.#__settingChild__Dynamic__Array__EliceChild(el_child, arr.length);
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
    render(renderTarget = document.body, _storing = true) {
        const tag_v = this.tag.getValue();

        if (!tag_v) return;

        const fragment = document.createDocumentFragment();

        const children = this.children;
        for (let i = 0; i < children.length; i++) {
            const child = children[i];

            if (child) {
                if (Array.isArray(child)) {
                    for (let j = 0; j < child.length; j++) {
                        child[j].render(fragment, false);
                    }
                }
                else {
                    child.render(fragment, false);
                }
            }
        }

        this.connected_node = EliceTag.__generateElement(tag_v, this.__tag_is_HTMLElement, this.xmlns.getURI());

        const connected_node = this.connected_node;

        if (connected_node) {
            this.#drawing();

            connected_node.appendChild(fragment);
            renderTarget.appendChild(connected_node);

            if (_storing)
                /* @ts-ignore */
                this.__rendered_target = renderTarget;
        }
    }





    reload() {
        if (this.tag.updateValue()) {

            this.#__replaceElement();

        }
        else if (this.connected_node) {

            this.#__overrideAttributes();

            this.#__reloadDynamicChildren();

        }

        // 특성 및 이벤트 혹은 상태 등만을 관찰


    }
    #__overrideAttributes() {

        const connected_node = /** @type {HTMLElement | Element} */(this.connected_node);
            
        // class

        const className = this.className;

        const old_classes = new Set(className.getValue() || []);

        if (this.className.updateValue()) {
            const new_classes = new Set(this.className.getValue() || []);

            const toRemove = old_classes.difference(new_classes);
            const toAdd = new_classes.difference(old_classes);

            if (toRemove.size > 0)  connected_node.classList.remove(...toRemove);
            if (toAdd.size > 0)     connected_node.classList.add(...toAdd);
        }

        // style

        this.style.updateValue();

        // attributes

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
                    connected_node.setAttribute(att.key, '');
                    continue;
                }
    
                connected_node.setAttribute(att.key, att_v);
            }
        }

    }
    #__replaceElement() {

        this.xmlns.updateValue();
        this.#__setupForTag();

        const new_connected_node = EliceTag
            .__generateElement(this.tag.getValue(), this.__tag_is_HTMLElement, this.xmlns.getURI());

        if (new_connected_node) {

            const disconnected_node = this.connected_node;

            if (disconnected_node && disconnected_node.isConnected) {
                this.#__reloadChildren();
                disconnected_node.replaceWith(new_connected_node);
                this.connected_node = new_connected_node;
                this.#__attachChildren();
            }
            else {
                this.#__reloadDynamicChildren(new_connected_node);
                this.connected_node = new_connected_node;
                this.__showLogic();
            }

            // att

            this.className.updateValue();
            this.style.updateValue();

            const attributes = this.attributes;

            for (let i = 0; i < attributes.length; i++) {
                attributes[i].value.updateValue();
            }

            this.#drawing();

        }
        else {
            this.__hideLogic();

            this.connected_node
                = this.__visible_cached_node 
                = undefined;
        }

    }

    #__reloadChildren() {
        
        const dynamics = this.__dynamicChildren;

        for (let i = 0; i < dynamics.length; i++) {
            const {
                index,
                generator
            } = dynamics[i];

            // setup, setting children 메소드들 최적화 후?
        }

    }

    #__attachChildren() {
        const fragment = document.createDocumentFragment();

        const children = this.children;

        for (let i = 0; i < children.length; i++) {
            const child = children[i];

            if (child) {

                if (Array.isArray(child)) {

                    for (let j = 0; j < child.length; j++) {
                        const cChild = child[j];
                        if (cChild.connected_node) 
                            fragment.appendChild(cChild.connected_node);
                    }

                    continue;
                }

                if (child.connected_node) 
                    fragment.appendChild(child.connected_node);
            }
        }
    }

    /**
     * 일부 뭉쳐진 children 들을 교체
     * @param {HTMLElement | Element} [new_connected_node] 
     */
    #__reloadDynamicChildren(new_connected_node = this.connected_node) {
        // setup, setting children 메소드들 최적화 후?
    }





    redrawing() {
        if (this.isHidden()) return;

        this.#drawing();
    }
    #drawing() {

        const connected_node = /** @type {HTMLElement | Element} */(this.connected_node);

        const className = this.className.getValue();
        if (className && className.length > 0) {
            connected_node.classList.add(...className);
        }

        Object.assign(/** @type {HTMLElement} */(connected_node).style, 
            this.style.getValue()
        );

        const attributes = this.attributes;

        for (let i = 0; i < attributes.length; i++) {
            const att = attributes[i];

            const att_v = att.value.getValue();

            if (att_v === undefined) {
                connected_node.removeAttribute(att.key);
                continue;
            }

            if (att_v === null) {
                connected_node.setAttribute(att.key, '');
                continue;
            }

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

            if (val !== undefined && val !== null)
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

        super.cleanup();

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

        const children = this.children;
        for (let i = 0; i < children.length; i++) {
            const child = children[i];

            if (!child) return;

            if (Array.isArray(child)) {
                for (let j = 0; j < child.length; j++) {
                    child[j].cleanup(false);
                }
                continue;
            }

            child.cleanup(false);
        }

        this.children = [];
    }





    #__setupForTag() {
        let tmp_xmlns = undefined;

        const tag_v = this.tag.getValue();
        switch (typeof tag_v) {
            case "string": {
                this.__tag_is_HTMLElement = false;
                tmp_xmlns = EliceTag.__decideXmlNS(tag_v);
                break;
            }

            case "undefined": {
                this.__tag_is_HTMLElement = false;
                break;
            }

            case "object": {
                if (isServer)
                    throw new Error("Error! Need HTMLElement");

                if (tag_v === null) {
                    this.__tag_is_HTMLElement = false;
                    break;
                }
                else if (tag_v instanceof HTMLElement) {
                    this.__tag_is_HTMLElement = true;

                    this.className.initClass(tag_v.classList);
                    this.style.initStyle(tag_v.style);
                }
                else {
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

        if (tmp_xmlns && !this.xmlns.getValue())
            this.xmlns.setValue(tmp_xmlns);
    }

}





export class EliceText extends EliceNode {

    __type = EliceType.EliceText;

    /** @type {EliceAttribute} */
    content;
    __content_is_Node = false;

    /** @type {Text | undefined} */
    connected_node = undefined;

    /**
     * @param {any} content 
     * @param {*} [attributes] 
     */
    constructor(content, attributes) {
        super();
        this.content = EliceProperty.__bindInitValue(content, EliceAttribute);
        this.#setContentType();

        const {
            states,
            visible
        } = attributes;
    }

    isHidden() {
        const v = this.content.getValue();

        return v === undefined || v === null;
    }

    /**
     * @param {HTMLElement | Element | DocumentFragment} renderTarget 
     */
    render(renderTarget, _storing) {
        const content_v = this.content.getValue();

        if (content_v === undefined || content_v === null)
            return;

        if (this.__content_is_Node) {
            this.connected_node = /** @type {Text} */(content_v);
        }
        else {
            this.connected_node = document.createTextNode(content_v);
        }

        renderTarget.appendChild(this.connected_node);

        if (_storing)
            /* @ts-ignore */
            this.__rendered_target = renderTarget;
    }

    reload() {
        if (this.content.updateValue()) {
            this.#setContentType();

            const val = this.content.getValue();

            if (val === undefined || val === null) {

                this.hide();

                return;
            }

            if (this.__content_is_Node) {

                if (this.connected_node) {
                    this.connected_node.replaceWith(val);
                }
                else {
                    this.connected_node = val;
                    this.__showLogic();
                }

                return;
            }

            if (this.connected_node) {
                this.connected_node.textContent = val;
            }
            else if (this.__visible_cached_node) {
                this.__visible_cached_node.textContent = val;
                this.connected_node = /** @type {Text} */(this.__visible_cached_node);
                this.__showLogic();
            }
            else {
                this.connected_node = document.createTextNode(val);
                this.__showLogic();
            }
        }
    }

    redrawing() {
        if (this.isHidden()) return;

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

            if (elice_txt.__content_is_Node) 
                return convertToEscape(/** @type {Text} */(elice_txt.connected_node).textContent);

            return convertToEscape(elice_txt.content.getValue());
        };

    /**
     * @param {boolean | AllowedNode | undefined} [remove_node] remove this child
     */
    cleanup(remove_node = this.connected_node) {
        if (remove_node && isClient)
            /** @type {Text} */(this.connected_node).remove();

        this.content.cleanup(); 

        super.cleanup();
    }

    #setContentType() {
        const val = this.content.getValue();

        if (typeof val === "object") {
            
            if (isServer)
                throw new Error("Error! Need Text Node");
    
            if (val === null) {
                this.__content_is_Node = false;
            }
            else if (val instanceof Text) {
                this.__content_is_Node = true;
            }
            else {
                throw new Error("Need Text Node");
            }
    
            return;
        }

        this.__content_is_Node = false;
    }
}





export class EliceComment extends EliceNode {

    __type = EliceType.EliceComment;

    /** @type {EliceAttribute} */
    content;
    __content_is_Node = false;

    /** @type {Comment | undefined} */
    connected_node = undefined;

    /**
     * @param {any} content 
     * @param {*} [attributes] 
     */
    constructor(content, attributes) {
        super();
        this.content = EliceProperty.__bindInitValue(content, EliceAttribute);
        this.#setContentType();

        const {
            states,
            visible
        } = attributes;
    }

    isHidden() {
        const v = this.content.getValue();

        return v === undefined || v === null;
    }

    /**
     * @param {HTMLElement | Element | DocumentFragment} renderTarget 
     */
    render(renderTarget, _storing) {
        const content_v = this.content.getValue();

        if (content_v === undefined || content_v === null)
            return;

        if (this.__content_is_Node) {
            this.connected_node = /** @type {Comment} */(content_v);
        }
        else {
            this.connected_node = document.createComment(content_v);
        }

        renderTarget.appendChild(this.connected_node);

        if (_storing)
            /* @ts-ignore */
            this.__rendered_target = renderTarget;
    }

    redrawing() {
        if (this.isHidden()) return;

        /** @type {Comment} */(this.connected_node).textContent = this.content.getValue();
    }

    reload() {
        if (this.content.updateValue()) {
            this.#setContentType();

            const val = this.content.getValue();

            if (val === undefined || val === null) {

                this.hide();

                return;
            }

            if (this.__content_is_Node) {

                if (this.connected_node) {
                    this.connected_node.replaceWith(val);
                }
                else {
                    this.connected_node = val;
                    this.__showLogic();
                }

                return;
            }

            if (this.connected_node) {
                this.connected_node.textContent = val;
            }
            else if (this.__visible_cached_node) {
                this.__visible_cached_node.textContent = val;
                this.connected_node = /** @type {Comment} */(this.__visible_cached_node);
                this.__showLogic();
            }
            else {
                this.connected_node = document.createComment(val);
                this.__showLogic();
            }
        }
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

            if (elice_cmt.__content_is_Node) 
                return '<!--' + convertToEscape(/** @type {Comment} */(elice_cmt.connected_node).textContent) + '-->';

            return '<!--' + convertToEscape(elice_cmt.content.getValue()) + '-->';
        };

    /**
     * @param {boolean | AllowedNode | undefined} [remove_node] remove this child
     */
    cleanup(remove_node = this.connected_node) {
        if (remove_node && isClient)
            /** @type {Comment} */(this.connected_node).remove();

        this.content.cleanup(); 

        super.cleanup();
    }
    
    #setContentType() {
        const val = this.content.getValue();

        if (typeof val === "object") {
            
            if (isServer)
                throw new Error("Error! Need Comment Node");
    
            if (val === null) {
                this.__content_is_Node = false;
            }
            else if (val instanceof Comment) {
                this.__content_is_Node = true;
            }
            else {
                throw new Error("Need Comment Node");
            }
    
            return;
        }

        this.__content_is_Node = false;
    }
}
