import { EliceAttribute, EliceClass, EliceProperty, EliceStyle, EliceTag, EliceVisible, EliceXmlNS } from "./EliceProperty.js";
import { EliceReactor } from "./EliceReactor.js";
import { convertToEscape, isClient, isServer } from "./utils/index.js";
import { __bindInitValue, __decideRender, __replaceAndFindNext, __replaceBetweenThisAndUntilIndex } from "./lib/index.js";
import { EliceRenderPosition } from "./types/enum.js";
import { EliceRefList } from "./EliceRef.js";

    /* 우선순위: 하 */

// NOTE: undefined attribute -> remove, null attribute -> remain, non-value att

// TODO: 자식이 부모의 xmlns 따라가게 하기

    /* 우선순위: 상 */

// TODO: EliceNode -> 데이터 이전 method

// children 에게 isMounted = true 하고 이벤트 온 하도록 하는 거 만들기?

// ref, state prop -> 하는 역할 { ref: Elice, enable: true | false } -> true: ref 이용 가능, false: ref 이용 취소
// state -> Set 이용

/**
 * @enum {number}
 */
export const EliceType = {
    EliceNode: -1,
    Elice: 1,
    EliceText: 2,
    EliceComment: 3
}

/**
 * @template {AllowedNode} T
 */
export class EliceNode {

    /**
     * @type {EliceType}
     */
    type = EliceType.EliceNode;


    isMounted = false;
    isUnmounted = false;

    // __on$mount;
    // __on$unmount;
    // __on$update;


    refs = new EliceRefList(this);


    /** @type {EliceVisible} */
    visible;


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


    /** @type {T | undefined} */
    connected_node = undefined;
    /** @type {T | undefined} */
    __visible_cached_node = undefined;
    /** @type {HTMLElement | Element | undefined} */
    __rendered_target = undefined;
    /** @type {EliceRenderPosition} */
    __rendered_position = EliceRenderPosition.beforeend;





    /**
     * @param {{ 
     *  refs?: EliceRefListValue | EliceRefListGenerator, 
     *  visible?: boolean | EliceGeneratorItem<boolean> 
     * }} [attributes] 
     * @param {{ mount?: any, unmount?: any, update?: any }} [on]
     */
    constructor(
        { refs = [], visible = true } = { refs: [], visible: true },
        { mount, unmount, update } = { mount: undefined, unmount: undefined, update: undefined }
    ) {

        this.refs.init(refs);

        this.visible = __bindInitValue(visible, EliceVisible);
    }





    /** 
     * @abstract
     * @returns {boolean} 
     */
    isHidden() { return true; }

    /**
     * @virtual
     * @param {HTMLElement | Element | Text | Comment | DocumentFragment} [renderTarget=document.body] if DocumentFragment, select position afterbegin, beforeend; if Text, Comment, select position beforebegin, afterend.
     * @param {number} [position=EliceRenderPosition.beforeend] 
     * @param {boolean} [_storing=true] If renderTarget is obvious, pass true as a parameter
     * @returns {void}
     */
    render(renderTarget = document.body, position = EliceRenderPosition.beforeend, _storing = true) {
        if (_storing)
            /* @ts-ignore */
            this.__rendered_target = renderTarget,
            this.__rendered_position = position;
    }

    /**
     * @virtual
     */
    reload() {
        this.refs.update();
    }

    /**
     * @protected
     * @returns {{ 
     *  visible: boolean, 
     *  target: "connected_node" | "__visible_cached_node" 
     * }}
     */
    __getReloadedVisible() {
        const visibleIsChanged = this.visible.updateValue();

        const visible = this.visible.getValue();

        if (visibleIsChanged) {
            if (visible) {
                this.connected_node = this.__visible_cached_node;
                this.__visible_cached_node = undefined;
            }
            else 
                this.hide();
        }

        return {
            visible,
            target: visible
                ? "connected_node"
                : "__visible_cached_node"
        };
    }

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
        ) return;

        /* @ts-ignore */
        const old_value = this.visible._value;
        /* @ts-ignore */
        this.visible._value = true;

        if (this.isHidden()) {
            /* @ts-ignore */
            this.visible._value = old_value;
            return;
        }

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
            __decideRender(this, /** @type {AllowedNode} */(this.connected_node), this.__rendered_position);
        }
        else {
            this.cleanup();
            throw new Error('This object was not rendered');
        }
    }

    hide() {
        if (!this.connected_node) return;

        /* @ts-ignore */
        this.visible._value = false;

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

            // if (this.next) {
            //     if (/** @type {AllowedNode} */(this.next.connected_node).isConnected) {
            //         /** @type {Element} */
            //         (parent.connected_node)
            //             .insertBefore(
            //                 /** @type {Element} */(this.connected_node),
            //                 /** @type {AllowedNode} */(this.next.connected_node)
            //             );
            //     }
            //     else if (/** @type {AllowedNode} */(prev.connected_node).isConnected) {
            //         /** @type {AllowedNode} */
            //         (prev.connected_node).after(/** @type {Element} */(this.connected_node));
            //     }
            //     else {
            //         // elice.js 메소드 사용을 방해한 것을 확인

            //         /** @type {Element} */
            //         (parent.connected_node)
            //             .appendChild(/** @type {Element} */(this.connected_node));
            //     }
            // }
            // else {
            //     /** @type {Element} */
            //     (parent.connected_node)
            //         .appendChild(/** @type {Element} */(this.connected_node));
            // }

            /** @type {Element} */
            (parent.connected_node)
                .insertBefore(
                    /** @type {Element} */(this.connected_node),
                    this.next?.connected_node || null
                );

            if (this.next) {
                __replaceBetweenThisAndUntilIndex(this, /** @type {EliceChild} */(/** @type {unknown} */(this)), this.next.child_index, this.next.children_index);
            }
            else {
                // prev 는 있는데 this.next 가 없다면 끝까지 순회할 것
                __replaceBetweenThisAndUntilIndex(this, /** @type {EliceChild} */(/** @type {unknown} */(this)), parent.children.length - 1, -1);
            }

        }

        else {
            /** @type {Element} */
            (parent.connected_node)
                .prepend(/** @type {Element} */(this.connected_node));

            // next 붙이기 작업 
            // -> rehide 는 prev 에 관심이 있을 뿐 next 에는 관심이 없음
            __replaceAndFindNext(this);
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
            __replaceBetweenThisAndUntilIndex(this, this.prev, this.next.child_index, this.next.children_index);
        }
        else {
            // reload 는 parent 가 없는 경우
            // 바로 return 하여 작업이 실행되지 않게 하기 때문에 무시한다
            __replaceBetweenThisAndUntilIndex(this, this.prev, /** @type {Elice} */(this.parent).children.length - 1, -1);
        }

        if (this.prev)
            this.prev.next = this.next;
    }

    /**
     * connected_node 가 존재할 때 사용하여, 자기자신의 특성을 재할당을 시도
     * @abstract
     */
    redrawing() {}

    /** 
     * @abstract
     * @returns {string} 
     */
    toHtml() { return ''; }

    // NOTE: Elice -> cleanup -> _progressive=false 추가
    // 용도: true 라면, parent 의 children 에 대한 자신의 정보를 지우기를 무시
    // 반대상황: false 라면, parent 에서 자신의 정보를 제거
    /**
     * @virtual
     * @param {boolean} [_progressive=false]  
     * @returns {void} 
     */
    cleanup(_progressive = false) {
        unregisterInParent: if (!_progressive && this.parent) {
            if (this.connected_node) 
                this.__hideLogic();

            if (this.children_index > -1) {
                break unregisterInParent;
            }

            this.parent.children[this.child_index] = undefined;
        }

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

        this.refs.cleanup();
        this.visible.cleanup();

        this.isUnmounted = true;
        // unmount event dispatch
    }

}





/**
 * @extends {EliceNode<HTMLElement | Element>}
 */
export class Elice extends EliceNode {

    type = EliceType.Elice;



    /** @type {EliceChild | undefined} */
    #__temp_child = undefined;


    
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
    /**
     * reload 시 발생하는 쓰레기 요소 임시 보관
     *  @type {EliceChild[]} 
     */
    #__garbageChildren = [];
    /**
     * #__garbageChildren 에 모인 children 값들을 cleanup 메소드로 정리
     */
    #__cleanupGarbage() {
        const gc = this.#__garbageChildren;

        for (let i = 0; i < gc.length; i++) {
            gc[i].cleanup(undefined, true);
        }

        this.#__garbageChildren = [];
    }



    /**
     * @param {EliceTagValue | EliceTagGenerator} [tag] 
     * @param {EliceAttributes} [attributes]
     */
    constructor(tag, attributes = {}) {

        const {
            xmlns,
            style,
            className,
            on = {},
            refs,
            data = {},
            visible = true,
            ...attributes$
        } = attributes;

        const {
            mount,
            unmount,
            update,
            ...on$
        } = on;

        super({ refs, visible }, { mount, unmount, update });




        this.tag = __bindInitValue(tag, EliceTag);

        this.style = __bindInitValue(style, EliceStyle);
        this.className = __bindInitValue(className, EliceClass);
        
        this.xmlns = __bindInitValue(xmlns, EliceXmlNS);
        this.#__setupForTag();

        for (const dt in data) {
            this.attributes.push({ 
                key: 'data-' + dt,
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
     * @param {EliceChild} child 
     * @param {number} child_index 
     * @param {number} [dynamic_index=-1]
     */
    #__settingEliceChild(child, child_index, dynamic_index = -1) {
        child.child_index = child_index;
        child.__dynamic_child_index = dynamic_index;

        child.parent = this;
        child.prev = this.#__temp_child;

        if (!child.isHidden()) {
            if (this.#__temp_child)
                this.#__temp_child.next = child;
            this.#__temp_child = child;
        }
    }

    /**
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

        const typeof_child = typeof child;

        if (typeof_child === 'function') {

            if (typeof /** @type {El} */(child)?.elice === 'object') {
                Elice.#__setupChild__EliceNode(this, /** @type {El} */(child).elice, this.children.length);
            }

            else {
                const result = this.#__setupChild__Dynamic(
                    /** @type {AllowedDynamicEliceChild} */(child), 
                    this.children.length, 
                    this.__dynamicChildren.length
                );

                this.children.push(result.child);
                this.__dynamicChildren.push(result.dynamic_info);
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

        else if (typeof_child === 'object') {
            Elice.#__setupChild__Object(this, child, this.children.length);
        }

        else {
            const el_child = new EliceText(child);

            this.#__settingChild__EliceChild(el_child, this.children.length);
        }
    }
    /**
     * @param {EliceChild} child 
     * @param {number} child_index 
     */
    #__settingChild__EliceChild(child, child_index) {
        this.#__settingEliceChild(child, child_index);

        this.children.push(child);
    }
    /**
     * EliceNode로써 처리될 시 false 반환
     * @param {Elice} elice
     * @param {EliceChild} child 
     * @param {number} child_index 
     * @returns {boolean}
     */
    static #__setupChild__EliceNode(elice, child, child_index) {
        if (child instanceof EliceNode) {

            if (child.isHidden())
                return false;

            elice.#__settingChild__EliceChild(/** @type {EliceChild} */(child), child_index);
            return false;
        }

        return true;
    }
    /**
     * @type {(elice: Elice, child: object, child_index: number) => void}
     */
    static #__setupChild__Object = isServer
        ? function(elice, child, child_index) {
            if (
                Elice.#__setupChild__EliceNode(elice, child, child_index)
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

                elice.#__settingChild__EliceChild(el_child, child_index);
            }
        }
        : Elice.#__setupChild__EliceNode


    /**
     * @typedef {{ value: EliceChildren }} DynamicChildResultStore
     * @typedef {{ 
     *  child: EliceChildren, 
     *  dynamic_info: { 
     *      index: number, 
     *      generator: AllowedDynamicEliceChild 
     *  } 
     * }} DynamicChildInfo
     */
    /**
     * @param {AllowedDynamicEliceChild} component 
     * @param {number} child_index 
     * @param {number} dynamic_index 
     * @returns {DynamicChildInfo}
     */
    #__setupChild__Dynamic(component, child_index, dynamic_index) {
        const child = component();

        const typeof_child = typeof child;

        /** @type {DynamicChildResultStore} */
        const result = { value: undefined };

        if (typeof_child === 'function') {

            if (typeof /** @type {El} */(child)?.elice === 'object') {
                Elice.#__setupChild__Dynamic__EliceNode(this, result, /** @type {El} */(child).elice, child_index, dynamic_index);
            }

            else {
                result.value
                    = this.__identifyDynamicChild(
                        /** @type {AllowedDynamicEliceChild} */(child),
                        child_index,
                        dynamic_index
                    );

                // component 에 대해
                /* 
                    만약 
                    function once() {
                    
                        실행 문구

                        return function() {
                            ...
                        }
                    }
                    가 존재할 때 once는 한 번만 실행하고플 때
                    어떻게 처리할 것인가
                */
            }
        }

        else if (Array.isArray(child)) {

            if (child.length > 0) {

                result.value = [];

                for (let i = 0; i < child.length; i++) {
                    this.#__setupChild__Dynamic__Array(result.value, child[i], child_index, dynamic_index);
                }

                if (result.value.length === 0) 
                    result.value = undefined;
            }
        }

        else if (child === undefined || child == null) {}

        else if (typeof_child === 'object') {
            Elice.#__setupChild__Dynamic__Object(this, result, child, child_index, dynamic_index);
        }

        else {
            const el_child = new EliceText(child);

            // NOTE: 이미 앞에서 undefined 와 null 은 걸러진 상태이다.
            //       그런 상태에서 isHidden 을 검사하는 것은 비효율적이다
            //       🤔

            this.#__settingChild__Dynamic__EliceChild(result, el_child, child_index, dynamic_index);
        }

        return {
            child: result.value,
            dynamic_info: {
                index: child_index,
                generator: component
            }
        }
    }
    /**
     * @param {DynamicChildResultStore} result 
     * @param {EliceChild} child 
     * @param {number} child_index 
     * @param {number} [dynamic_index=-1]
     */
    #__settingChild__Dynamic__EliceChild(result, child, child_index, dynamic_index) {
        this.#__settingEliceChild(child, child_index, dynamic_index);

        result.value = child;
    }
    /**
     * EliceNode로써 처리될 시 false 반환
     * @param {Elice} elice
     * @param {DynamicChildResultStore} result 
     * @param {EliceChild} child 
     * @param {number} child_index 
     * @param {number} [dynamic_index] 
     * @returns {boolean}
     */
    static #__setupChild__Dynamic__EliceNode(elice, result, child, child_index, dynamic_index) {
        if (child instanceof EliceNode) {

            elice.#__settingChild__Dynamic__EliceChild(result, /** @type {EliceChild} */(child), child_index, dynamic_index);
            return false;
        }

        return true;
    }
    /**
     * @type {(
     *  elice: Elice, 
     *  result: DynamicChildResultStore, 
     *  child: object, 
     *  child_index: number, 
     *  dynamic_index?: number
     * ) => void}
     */
    static #__setupChild__Dynamic__Object = isServer
        ? function(elice, result, child, child_index, dynamic_index) {
            if (
                Elice.#__setupChild__Dynamic__EliceNode(elice, result, child, child_index, dynamic_index)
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

                elice.#__settingChild__Dynamic__EliceChild(result, el_child, child_index, dynamic_index);
            }
        }
        : Elice.#__setupChild__Dynamic__EliceNode


    /**
     * @param {EliceChild[]} arr
     * @param {AllowedEliceChild} child 
     * @param {number} child_index 
     * @param {number} dynamic_index 
     */
    #__setupChild__Dynamic__Array(arr, child, child_index, dynamic_index) {

        const typeof_child = typeof child;

        if (typeof_child === 'function') {

            if (typeof /** @type {El} */(child)?.elice === 'object') {
                Elice.#__setupChild__Dynamic__Array__EliceNode(this, arr, /** @type {El} */(child).elice, child_index, dynamic_index);
            }

            else {
                this.#__setupChild__Dynamic__Array(arr, /** @type {function} */(child)(), child_index, dynamic_index);
            }
        }

        else if (Array.isArray(child)) {

            for (let i = 0; i < child.length; i++) {
                this.#__setupChild__Dynamic__Array(arr, child[i], child_index, dynamic_index);
            }
        }

        else if (child === undefined || child == null) {
            // 칸 예약 불필요
            return;
        }

        else if (typeof_child === 'object') {
            Elice.#__setupChild__Dynamic__Array__Object(this, arr, child, child_index, dynamic_index);
        }

        else {
            const el_child = new EliceText(child);

            this.#__settingChild__Dynamic__Array__EliceChild(arr, el_child, child_index, dynamic_index, arr.length);
        }
    }
    /**
     * @param {EliceChild[]} arr 
     * @param {EliceChild} child
     * @param {number} child_index 
     * @param {number} dynamic_index 
     * @param {number} children_index 
     */
    #__settingChild__Dynamic__Array__EliceChild(arr, child, child_index, dynamic_index, children_index) {
        this.#__settingEliceChild(child, child_index, dynamic_index);

        child.children_index = children_index;

        arr.push(child);
    }
    /**
     * EliceNode로써 처리될 시 false 반환
     * @param {Elice} elice
     * @param {EliceChild[]} arr 
     * @param {EliceChild} child
     * @param {number} child_index 
     * @param {number} dynamic_index 
     * @returns {boolean}
     */
    static #__setupChild__Dynamic__Array__EliceNode(elice, arr, child, child_index, dynamic_index) {
        if (child instanceof EliceNode) {

            if (child.isHidden())
                return false;

            elice.#__settingChild__Dynamic__Array__EliceChild(
                arr, 
                /** @type {EliceChild} */(child), 
                child_index, 
                dynamic_index, 
                arr.length
            );
            return false;
        }

        return true;
    }
    /**
     * @type {(
     *  elice: Elice, 
     *  arr: EliceChild[], 
     *  child: object, 
     *  child_index: number, 
     *  dynamic_index: number
     * ) => void}
     */
    static #__setupChild__Dynamic__Array__Object = isServer
        ? function(elice, arr, child, child_index, dynamic_index) {
            if (
                Elice.#__setupChild__Dynamic__Array__EliceNode(elice, arr, child, child_index, dynamic_index)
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

                elice.#__settingChild__Dynamic__Array__EliceChild(
                    arr, 
                    el_child, 
                    child_index, 
                    dynamic_index, 
                    arr.length
                );
            }
        }
        : Elice.#__setupChild__Dynamic__Array__EliceNode


    /**
     * @param {AllowedEliceChild} child 
     * @param {number} child_index 
     * @param {number} dynamic_index 
     * @returns {EliceChildren}
     */
    __identifyDynamicChild(child, child_index, dynamic_index) {

        const typeof_child = typeof child;

        /** @type {DynamicChildResultStore} */
        const result = { value: undefined };

        if (typeof_child === 'function') {

            if (typeof /** @type {El} */(child)?.elice === 'object') {
                Elice.#__setupChild__Dynamic__EliceNode(this, result, /** @type {El} */(child).elice, child_index, dynamic_index);
            }

            else {
                result.value
                    = this.__identifyDynamicChild(
                        /** @type {AllowedDynamicEliceChild} */(child)(),
                        child_index,
                        dynamic_index
                    );
            }
        }

        else if (Array.isArray(child)) {

            if (child.length > 0) {

                result.value = [];

                for (let i = 0; i < child.length; i++) {
                    this.#__setupChild__Dynamic__Array(result.value, child[i], child_index, dynamic_index);
                }

                if (result.value.length === 0) 
                    result.value = undefined;
            }
        }

        else if (child === undefined || child == null) {}

        else if (typeof_child === 'object') {
            Elice.#__setupChild__Dynamic__Object(this, result, child, child_index, dynamic_index);
        }

        else {
            const el_child = new EliceText(child);

            this.#__settingChild__Dynamic__EliceChild(result, el_child, child_index, dynamic_index);
        }

        return result.value;
    }


    /**
     * 
     * @param {AllowedEliceChild} child 
     * @param {number} child_index 
     * @param {number} dynamic_index 
     */
    __replaceChild(child, child_index, dynamic_index) {

        if (this.connected_node) {

            const base_last_child
                = this.#__temp_child
                = this.#__findPrevChildBy(child_index);

            const result = this.__identifyDynamicChild(child, child_index, dynamic_index);

            if (this.#__temp_child && this.#__temp_child !== base_last_child)
                __replaceAndFindNext(this.#__temp_child);

            const old_child = this.children[child_index];

            this.children[child_index] = result;

            if (result) {

                if (Array.isArray(result)) {

                    const fragment = document.createDocumentFragment();

                    for (let i = 0; i < result.length; i++)
                        result[i].render(fragment, undefined, false);

                    this.connected_node.insertBefore(fragment, /** @type {EliceChild} */(this.#__temp_child).next?.connected_node || null);
                }
                else {
                    this.#__replaceChildWithCheckingPosition(result, base_last_child);
                }
            }

            if (old_child) {

                if (Array.isArray(old_child)) {
                    for (let i = 0; i < old_child.length; i++)
                        old_child[i].cleanup(undefined, true);
                    return;
                }

                old_child.cleanup(undefined, true);
            }
        }
    }
    /**
     * @param {EliceChild} result 
     * @param {EliceChild | undefined} base_last_child 
     */
    #__replaceChildWithCheckingPosition(result, base_last_child) {
        if (result.next?.connected_node?.isConnected) {
            result.render(result.next.connected_node, EliceRenderPosition.beforebegin, false);
        }
        else if (base_last_child?.connected_node?.isConnected) {
            result.render(base_last_child.connected_node, EliceRenderPosition.afterend, false);
        }
        else {
            result.render(this.connected_node, undefined, false);
        }
    }





    /**
     * If tag is not undefined, return true.
     * @returns {boolean}
     */
    isHidden() {
        return !this.visible.getValue() || !this.tag.getValue();
    }





    /**
     * @param {HTMLElement | Element | Text | Comment | DocumentFragment} [renderTarget=document.body] if DocumentFragment, select position afterbegin, beforeend; if Text, Comment, select position beforebegin, afterend.
     * @param {number} [position=EliceRenderPosition.beforeend] 
     * @param {boolean} [_storing=true] 
     */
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
                }
                else {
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
            }
            else 
                this.__visible_cached_node = connected_node;

            if (_storing)
                /* @ts-ignore */
                this.__rendered_target = renderTarget,
                this.__rendered_position = position;
        }

        this.isMounted = true;
        // mount event dispatch
    }





    reload() {
        super.reload();

        const {
            visible,
            target
        } = this.__getReloadedVisible();

        if (this.tag.updateValue()) {

            this.#__replaceElement(visible, target);

        }
        else if (this.connected_node) {

            // 임시

            this.#__replaceElement(visible, target);

            // this.#__overrideAttributes();

            // this.#__reloadDynamicChildren();

        }

        // TODO: on, ref, states, data, visible

        // TODO: update event?
    }
    /**
     * @param {boolean} visible 
     * @param {"connected_node" | "__visible_cached_node"} target 
     */
    #__replaceElement(visible, target) {

        this.xmlns.updateValue();
        this.#__setupForTag();

        const new_connected_node = EliceTag
            .__generateElement(this.tag.getValue(), this.__tag_is_HTMLElement, this.xmlns.getURI());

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
            }
            else if (disconnected_node && disconnected_node.isConnected) {
                disconnected_node.replaceWith(new_connected_node);
                this.#__attachChildren(new_connected_node);
            }
            else {
                this.#__attachChildren(new_connected_node);

                this.__showLogic();
            }

            this.#__cleanupGarbage();
        }
        else {
            this.__hideLogic();

            this.connected_node
                = this.__visible_cached_node 
                = undefined;
        }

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

    /**
     * this.children 을 재계산
     */
    #__reloadChildren() {
        
        const dynamics = this.__dynamicChildren;

        for (let i = 0; i < dynamics.length; i++) {
            const {
                index,
                generator
            } = dynamics[i];

            const base_last_child
                = this.#__temp_child
                = this.#__findPrevChildBy(index);

            const result = this.__identifyDynamicChild(generator(), index, i);

            const oldChildren = this.children[index];

            if (Array.isArray(oldChildren)) {
                this.#__garbageChildren.push(...oldChildren);
            }
            else {
                if (oldChildren) 
                    this.#__garbageChildren.push(oldChildren);
            }

            this.children[index] = result;

            if (this.#__temp_child && this.#__temp_child !== base_last_child)
                // 사이에 있을 것들에 대해 변경하기 위해
                __replaceAndFindNext(this.#__temp_child);
        }
    }

    /**
     * @param {HTMLElement | Element} target 
     */
    #__attachChildren(target) {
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
                        else if (!cChild.isMounted)
                            cChild.render(fragment);
                    }

                    continue;
                }

                if (child.connected_node) 
                    fragment.appendChild(child.connected_node);
                if (!child.isMounted)
                    child.render(fragment);
            }
        }

        /** @type {HTMLElement | Element} */
        target.appendChild(fragment);
    }

    /**
     * 일부 뭉쳐진 children 들을 교체
     * @param {HTMLElement | Element} [new_connected_node] 
     */
    #__reloadDynamicChildren(new_connected_node = this.connected_node) {
        // 작성 필요
    }

    /**
     * @param {number} index 
     * @returns {EliceChild | undefined}
     */
    #__findPrevChildBy(index) {

        const child = this.children[index];

        if (child) {

            if (Array.isArray(child)) {
                return child[0].prev;
            }
    
            return child.prev;
        }

        // else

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

        this.#drawing(/** @type {HTMLElement} */(this.connected_node));
    }
    /**
     * @param {HTMLElement | Element} target
     */
    #drawing(target) {

        const className = this.className.getValue();
        if (className && className.length > 0) {
            target.classList.add(...className);
        }

        Object.assign(/** @type {HTMLElement} */(target).style, 
            this.style.getValue()
        );

        const attributes = this.attributes;

        for (let i = 0; i < attributes.length; i++) {
            const att = attributes[i];

            const att_v = att.value.getValue();

            if (att_v === undefined) {
                target.removeAttribute(att.key);
                continue;
            }

            if (att_v === null) {
                target.setAttribute(att.key, '');
                continue;
            }

            target.setAttribute(att.key, att_v);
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
     * @param {boolean | HTMLElement | Element | undefined} [remove_node=true] remove this child; normally true
     * @param {boolean} [_progressive] progressive cleanup with parent, sibling
     */
    cleanup(remove_node = this.connected_node, _progressive) {
        if (remove_node && isClient)
            /** @type {HTMLElement} */(this.connected_node).remove();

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





/**
 * @extends {EliceNode<Text>}
 */
export class EliceText extends EliceNode {

    type = EliceType.EliceText;

    /** @type {EliceAttribute} */
    content;
    __content_is_Node = false;

    /**
     * @param {any} content 
     * @param {EliceContentAttributes} [attributes] 
     */
    constructor(content, attributes = {}) {

        const {
            on = {},
            refs,
            visible
        } = attributes;

        super({ refs, visible }, on);

        this.content = __bindInitValue(content, EliceAttribute);
        this.#setContentType();
    }

    isHidden() {
        const v = this.content.getValue();

        return !this.visible.getValue() || v === undefined || v === null;
    }

    /**
     * @param {HTMLElement | Element | Text | Comment | DocumentFragment} [renderTarget=document.body] if DocumentFragment, select position afterbegin, beforeend; if Text, Comment, select position beforebegin, afterend.
     * @param {number} [position=EliceRenderPosition.beforeend] 
     * @param {boolean} [_storing=true] 
     */
    render(renderTarget = document.body, position = EliceRenderPosition.beforeend, _storing = true) {
        const content_v = this.content.getValue();

        if (content_v === undefined || content_v === null)
            return;

        let connected_node;

        if (this.__content_is_Node) {
            connected_node = /** @type {Text} */(content_v);
        }
        else {
            connected_node = document.createTextNode(content_v);
        }

        if (this.visible.getValue()) {
            this.connected_node = connected_node;
            __decideRender(this, renderTarget, position);
        }
        else 
            this.__visible_cached_node = connected_node;

        if (_storing)
            /* @ts-ignore */
            this.__rendered_target = renderTarget,
            this.__rendered_position = position;

        this.isMounted = true;
        // mount event dispatch
    }

    reload() {
        super.reload();

        const visible_state = this.__getReloadedVisible();


        if (this.content.updateValue()) {
            this.#reloadTrue(visible_state);
        }
        else if (visible_state.visible) {
            this.__showLogic();
        }
    }
    /**
     * @param {{ 
     *  visible: boolean, 
     *  target: "connected_node" | "__visible_cached_node" 
     * }} visible 
     */
    #reloadTrue({ visible, target }) {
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
                if (visible && !node.isConnected)
                    this.__showLogic();
            }
            else {
                this[target] = val;
                if (visible) this.__showLogic();
            }
    
            return;
        }
    
        if (node) {
            node.textContent = val;
            if (visible && !node.isConnected)
                this.__showLogic();
        }
        else if (this.__visible_cached_node) {
            this.__visible_cached_node.textContent = val;
            this.connected_node = /** @type {Text} */(this.__visible_cached_node);
            if (visible) this.__showLogic();
        }
        else {
            this[target] = document.createTextNode(val);
            if (visible) this.__showLogic();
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
     * @param {boolean} [_progressive] progressive cleanup with parent, sibling
     */
    cleanup(remove_node = this.connected_node, _progressive) {
        if (remove_node && isClient)
            /** @type {Text} */(this.connected_node).remove();

        this.content.cleanup(); 

        super.cleanup(_progressive);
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





/**
 * @extends {EliceNode<Comment>}
 */
export class EliceComment extends EliceNode {

    type = EliceType.EliceComment;

    /** @type {EliceAttribute} */
    content;
    __content_is_Node = false;

    /**
     * @param {any} content 
     * @param {EliceContentAttributes} [attributes] 
     */
    constructor(content, attributes = {}) {

        const {
            on = {},
            refs,
            visible
        } = attributes;

        super({ refs, visible }, on);

        this.content = __bindInitValue(content, EliceAttribute);
        this.#setContentType();
    }

    isHidden() {
        const v = this.content.getValue();

        return !this.visible.getValue() || v === undefined || v === null;
    }

    /**
     * @param {HTMLElement | Element | Text | Comment | DocumentFragment} [renderTarget=document.body] if DocumentFragment, select position afterbegin, beforeend; if Text, Comment, select position beforebegin, afterend.
     * @param {number} [position=EliceRenderPosition.beforeend] 
     * @param {boolean} [_storing=true] 
     */
    render(renderTarget = document.body, position = EliceRenderPosition.beforeend, _storing = true) {
        const content_v = this.content.getValue();

        if (content_v === undefined || content_v === null)
            return;

        let connected_node;

        if (this.__content_is_Node) {
            connected_node = /** @type {Comment} */(content_v);
        }
        else {
            connected_node = document.createComment(content_v);
        }

        if (this.visible.getValue()) {
            this.connected_node = connected_node;
            __decideRender(this, renderTarget, position);
        }
        else 
            this.__visible_cached_node = connected_node;

        if (_storing)
            /* @ts-ignore */
            this.__rendered_target = renderTarget,
            this.__rendered_position = position;

        this.isMounted = true;
        // mount event dispatch
    }

    redrawing() {
        if (this.isHidden()) return;

        /** @type {Comment} */(this.connected_node).textContent = this.content.getValue();
    }

    reload() {
        super.reload();

        const visible_state = this.__getReloadedVisible();


        if (this.content.updateValue()) {
            this.#reloadTrue(visible_state);
        }
        else if (visible_state.visible) {
            this.__showLogic();
        }
    }
    /**
     * @param {{ 
     *  visible: boolean, 
     *  target: "connected_node" | "__visible_cached_node" 
     * }} visible 
     */
    #reloadTrue({ visible, target }) {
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
                if (visible && !node.isConnected)
                    this.__showLogic();
            }
            else {
                this[target] = val;
                if (visible) this.__showLogic();
            }
    
            return;
        }
    
        if (node) {
            node.textContent = val;
            if (visible && !node.isConnected)
                this.__showLogic();
        }
        else if (this.__visible_cached_node) {
            this.__visible_cached_node.textContent = val;
            this.connected_node = /** @type {Comment} */(this.__visible_cached_node);
            if (visible) this.__showLogic();
        }
        else {
            this[target] = document.createComment(val);
            if (visible) this.__showLogic();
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
     * @param {boolean} [_progressive] progressive cleanup with parent, sibling
     */
    cleanup(remove_node = this.connected_node, _progressive) {
        if (remove_node && isClient)
            /** @type {Comment} */(this.connected_node).remove();

        this.content.cleanup(); 

        super.cleanup(_progressive);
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
