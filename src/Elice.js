import { EliceAttribute, EliceClass, EliceStyle, EliceTag, EliceVisible, EliceXmlNS } from "./EliceProperty.js";
import { convertToEscape, isClient, isServer } from "./utils/index.js";
import { __allocateGarbage, __allocateGarbageList, __bindInitValue, __bindLifeEvent, __cleanupGarbage, __decideHydrateTarget, __decideRender, __decideXmlNS, __findPrevChildBy, __generateElement, __replaceAndFindNext, __replaceBetweenThisAndUntilIndex } from "./lib/index.js";
import { EliceRenderPosition, EliceType } from "./types/enum.js";
import { EliceRefList } from "./EliceRef.js";
import { EliceEventMap, EliceLifeEventMap } from "./EliceEvent.js";

// NOTE: undefined attribute -> remove, null attribute -> remain, non-value att

    /* - - - */

// __replaceChild 에서 isMounted = true 인 경우 고려
// === 검사 -> defer

// #__reloadDynamicChildren 작성

// redrawing 


/**
 * @template {AllowedNode} T
 * @template {EliceNode<T>} self
 */
export class EliceNode {

    /**
     * @type {EliceType}
     */
    type = EliceType.EliceNode;


    isMounted = false;
    isUnmounted = false;

    /** @type {Record<EliceLifeEventType, EliceLifeEventMap<self>>} */
    life_events = {
        mount: new EliceLifeEventMap(),
        unmount: new EliceLifeEventMap(),
        update: new EliceLifeEventMap()
    }

    /**
     * protected
     * @virtual
     */
    $__mounted() {
        if (this.isMounted) return;

        this.isMounted = true;
        this.life_events.mount.executeAll();
    }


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

    /** @type {AllowedNode | undefined} */
    __rendered_target = undefined;
    /** @type {EliceRenderPosition} */
    __rendered_position = EliceRenderPosition.beforeend;





    /**
     * @param {{ 
     *  refs?: EliceRefListValue | EliceRefListGenerator, 
     *  visible?: boolean | EliceGeneratorItem<boolean> 
     * }} [attributes] 
     * @param {EliceOnLife<self>} [on]
     */
    constructor(
        { refs = [], visible = true } = { refs: [], visible: true },
        { mount, unmount, update } = { mount: undefined, unmount: undefined, update: undefined }
    ) {

        this.refs.init(refs);
        this.visible = __bindInitValue(visible, EliceVisible);

        __bindLifeEvent(this, "mount", mount);
        __bindLifeEvent(this, "unmount", unmount);
        __bindLifeEvent(this, "update", update);
    }





    /** 
     * @abstract
     * @returns {boolean} 
     */
    isHidden() { return !this.connected_node && !this.visible.getValue(); }

    /**
     * @param {AllowedNode} [renderTarget=document.body] if Text, Comment, select position beforebegin, afterend.
     * @param {number} [position=EliceRenderPosition.beforeend] 
     */
    render(renderTarget = document.body, position = EliceRenderPosition.beforeend) {
        this.$__render(renderTarget, position);

        /* @ts-ignore */
        this.__rendered_target = renderTarget;
        this.__rendered_position = position;
        this.$__mounted();
    }

    /**
     * targetNode 의 자리를 대체합니다.
     * 
     * 단, EliceNode 가 connected_node 가 undefined 인 경우 targetNode 가 그 자리를 대체합니다.
     * @virtual
     * @param {T} targetNode 
     */
    renderReplaceWith(targetNode) {

        if (!this.connected_node && targetNode?.isConnected) {

            this.$__render(targetNode.parentElement || document.body);
            this.connected_node = /** @type {T} */(targetNode);
            /* @ts-ignore */
            this.visible._value = true;
            this.$__showLogic();
        }

        this.__rendered_target = targetNode?.parentElement || document.body;
        this.__rendered_position = EliceRenderPosition.beforeend;
        this.$__mounted();
    }

    /**
     * @virtual
     * @param {AllowedNode | DocumentFragment} [renderTarget=document.body] if DocumentFragment, select position afterbegin, beforeend.
     * @param {number} [position=EliceRenderPosition.beforeend] 
     * @param {(connected_node: T) => void} [rendering=() => undefined]  
     */
    $__render(renderTarget = document.body, position = EliceRenderPosition.beforeend, rendering = () => undefined) {}

    /**
     * @param {AllowedNode} [renderTarget=document.body] if Text, Comment, select position beforebegin, afterend.
     * @param {number} [position=EliceRenderPosition.beforeend] 
     */
    hydrate(renderTarget = document.body, position = EliceRenderPosition.beforeend) {

        if (this.$__hydrateCancelCondition()) return;
        
        hydrateProcessing: {

            if (this.isHidden()) break hydrateProcessing;

            const target = __decideHydrateTarget(renderTarget, position);

            if (target) {
                this.$__hydrateWith(/** @type {T} */(target));
            }
            else {
                this.$__render(renderTarget, position);
                return;
            }
        }

        this.__rendered_target = renderTarget;
        this.__rendered_position = position;
        this.$__mounted();
    }

    /**
     * @param {T} targetNode 
     */
    hydrateWith(targetNode) {

        if (this.$__hydrateCancelCondition()) return;

        hydrateProcessing: {

            if (this.isHidden()) break hydrateProcessing;

            this.$__hydrateWith(targetNode);
        }

        this.__rendered_target = targetNode.parentElement || undefined;
        this.$__mounted();
    }

    /** 
     * @virtual
     * @protected
     * @return {boolean}
     */
    $__hydrateCancelCondition() {
        return false;
    }

    /**
     * @virtual
     * @param {T} node 
     * @returns {boolean}
     */
    $__hydrateWith(node) {
        this.connected_node = /** @type {T} */ (node);
        return true;
    }

    /**
     * @abstract
     */
    reload() {
        let updated = false;

        updated ||= this.refs.update();

        const life_events = this.life_events;
        if (!this.isMounted) 
            updated ||= life_events.mount.updateAll();
        updated ||= life_events.unmount.updateAll();

        if (updated) life_events.update.executeAll();

        life_events.update.updateAll();
    }

    /**
     * @protected
     * @returns {{ 
     *  visible: boolean, 
     *  target: "connected_node" | "__visible_cached_node",
     *  updated: boolean
     * }}
     */
    $__getReloadedVisible() {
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
                : "__visible_cached_node",
            updated: visibleIsChanged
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

        this.$__showLogic();

        this.life_events.update.executeAll();
    }
    /**
     * @protected
     */
    $__showLogic() {

        if (this.parent) {
            this.#reappend();
        }
        else if (this.__rendered_target) {
            if (this.__rendered_target.isConnected)
                __decideRender(this, /** @type {AllowedNode} */(this.connected_node), this.__rendered_position);
            else 
                throw new Error('Can\'t find render target');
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

        this.$__hideLogic();

        this.__visible_cached_node = this.connected_node;
        this.connected_node = undefined;

        this.life_events.update.executeAll();
    }
    /**
     * @protected
     */
    $__hideLogic() {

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
        const prev = this.prev;

        if (prev) {
            const next = prev.next;

            if (next === this)
                return;

            this.next = next;
            prev.next = this;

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
                    /** @type {Node} */(next?.connected_node)?.isConnected
                        ? next.connected_node
                        : /** @type {Node} */(prev.connected_node).isConnected
                            ? /** @type {Node} */ (prev.connected_node).nextSibling
                            : null
                );

            if (next) {
                __replaceBetweenThisAndUntilIndex(this, this, next.child_index, next.children_index);
            }
            else {
                // prev 는 있는데 this.next 가 없다면 끝까지 순회할 것
                __replaceBetweenThisAndUntilIndex(this, this, parent.children.length - 1, -1);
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
     * @param {boolean | AllowedNode | undefined} [remove_node=true] remove this child; normally true
     * @param {boolean} [_progressive=false] progressive cleanup, ignore with parent, sibling
     * @returns {void} 
     */
    cleanup(remove_node = this.connected_node, _progressive = false) {
        const life_events = this.life_events;

        this.isUnmounted = true;
        life_events.unmount.executeAll();

        if (remove_node && isClient)
            /** @type {AllowedNode} */(this.connected_node).remove();

        unregisterInParent: if (!_progressive && this.parent) {
            if (this.connected_node) 
                this.$__hideLogic();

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

        life_events.mount.cleanup();
        life_events.update.cleanup();
        life_events.unmount.cleanup();
    }

}





/**
 * @extends {EliceNode<HTMLElement | Element, Elice>}
 */
export class Elice extends EliceNode {

    type = EliceType.Elice;



    $__mounted() {
        if (this.isMounted) return;

        this.isMounted = true;
        this.life_events.mount.executeAll();
        this.$__mountedChildren();
    }
    /**
     * @protected
     * @param {number} [begin=0] 
     * @param {number} [end=this.children.length] 
     */
    $__mountedChildren(begin = 0, end = this.children.length) {
        const children = this.children;

        for (let i = begin; i < end; i++) {
            this.$__mountedChild(children[i]);
        }
    }
    /**
     * @protected
     * @param {EliceChildren} child 
     */
    $__mountedChild(child) {
        if (child) {
            if (Array.isArray(child)) {
                this.$__mountedChildChildren(child);
                return;
            }
            child.$__mounted();
        }
    }
    /**
     * @protected
     * @param {EliceChild[]} child 
     */
    $__mountedChildChildren(child) {
        for (let i = 0; i < child.length; i++) {
            child[i].$__mounted();
        }
    }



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

    events = new EliceEventMap(this);



    /** @type {EliceChildren[]} */
    children = [];
    /** @type {{ index: number, generator: AllowedDynamicEliceChild }[]} */
    __dynamicChildren = [];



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

        Object.keys(on$).forEach(key => {
            this.events.add(key, on$[key]);
        });
    }


    /**
     * @param  {AllowedEliceChild[]} children 
     */
    appendChildren(...children) {
        this.appendChildrenArr(children);
        return this;
    }
    /**
     * @param  {AllowedEliceChild[]} children 
     */
    appendChildrenArr(children) {
        const additional_children_start_point = this.children.length;

        for (let i = 0; i < children.length; i++) {
            this.#__processChild(children[i]);
        }

        if (!this.isUnmounted && this.isMounted) {
            const fragment = document.createDocumentFragment();
            this.$__renderChildren(fragment, additional_children_start_point);
            this.$__mountedChildren(additional_children_start_point);
        }
    }


    /**
     * @param {EliceChild} child 
     * @param {number} child_index 
     * @param {number} [dynamic_index=-1]
     */
    #__attachChildInfo_base(child, child_index, dynamic_index = -1) {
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
     * @param {EliceChild} child 
     * @param {number} child_index 
     */
    #__attachChildInfo(child, child_index) {
        this.#__attachChildInfo_base(child, child_index);

        this.children.push(child);
    }

    /**
     * @param {AllowedEliceChild} child 
     */
    #__processChild(child) {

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
                Elice.#__processChild_EliceNode(this, /** @type {El} */(child).elice, this.children.length);
            }

            else {
                const result = this.#__processChild_dynamic(
                    /** @type {AllowedDynamicEliceChild} */(child), 
                    this.children.length, 
                    this.__dynamicChildren.length
                );

                this.children.push(result.child);
                this.__dynamicChildren.push(result.dynamic_info);
            }
        }

        else if (typeof_child === 'string') {
            this.#__attachChildInfo(new EliceText(child), this.children.length);
        }

        else if (Array.isArray(child)) {

            if (child.length > 0) {

                const result = { value: [] };

                for (let i = 0; i < child.length; i++) {
                    this.#__processChild_identifying_array(result.value, child[i], this.children.length, -1);
                }

                if (result.value.length !== 0) {
                    this.children.push(result.child);
                }
            }
        }

        else if (child === undefined || child == null) {
            // not dynamic => ignore
            return;
        }

        else if (typeof_child === 'object') {
            Elice.#__processChild_Object(this, child, this.children.length);
        }

        else {
            this.#__attachChildInfo(new EliceText(child), this.children.length);
        }
    }
    /**
     * EliceNode로써 처리될 시 false 반환
     * @param {Elice} elice
     * @param {EliceChild} child 
     * @param {number} child_index 
     * @returns {boolean}
     */
    static #__processChild_EliceNode(elice, child, child_index) {
        if (child instanceof EliceNode) {

            if (child.isHidden())
                return false;

            elice.#__attachChildInfo(/** @type {EliceChild} */(child), child_index);
            return false;
        }

        return true;
    }
    /**
     * @type {(elice: Elice, child: object, child_index: number) => void}
     */
    static #__processChild_Object = isServer
        ? function(elice, child, child_index) {
            if (
                Elice.#__processChild_EliceNode(elice, child, child_index)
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

                elice.#__attachChildInfo(el_child, child_index);
            }
        }
        : Elice.#__processChild_EliceNode


    /**
     * @typedef {{ value: EliceChildren }} ChildResultStore
     * @typedef {{ 
     *  child: EliceChildren, 
     *  dynamic_info: { 
     *      index: number, 
     *      generator: AllowedDynamicEliceChild 
     *  } 
     * }} DynamicChildInfoData
     */

    /**
     * @param {AllowedDynamicEliceChild} component 
     * @param {number} child_index 
     * @param {number} dynamic_index 
     * @returns {DynamicChildInfoData}
     */
    #__processChild_dynamic(component, child_index, dynamic_index) {
        const child = component();

        const typeof_child = typeof child;

        /** @type {ChildResultStore} */
        const result = { value: undefined };

        if (typeof_child === 'function') {

            if (typeof /** @type {El} */(child)?.elice === 'object') {
                Elice.#__processChild_EliceNode_identifying(this, result, /** @type {El} */(child).elice, child_index, dynamic_index);
            }

            else {
                result.value
                    = this.#__processChild_identifying(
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

        else if (typeof_child === 'string') {
            this.#__attachChildInfo_identifying(result, new EliceText(child), child_index, dynamic_index);
        }

        else if (Array.isArray(child)) {

            if (child.length > 0) {

                result.value = [];

                for (let i = 0; i < child.length; i++) {
                    this.#__processChild_identifying_array(result.value, child[i], child_index, dynamic_index);
                }

                if (result.value.length === 0) 
                    result.value = undefined;
            }
        }

        else if (child === undefined || child == null) {}

        else if (typeof_child === 'object') {
            Elice.#__processChild_Object_identifying(this, result, child, child_index, dynamic_index);
        }

        else {
            this.#__attachChildInfo_identifying(result, new EliceText(child), child_index, dynamic_index);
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
     * @param {ChildResultStore} result 
     * @param {EliceChild} child 
     * @param {number} child_index 
     * @param {number} [dynamic_index=-1]
     */
    #__attachChildInfo_identifying(result, child, child_index, dynamic_index) {
        this.#__attachChildInfo_base(child, child_index, dynamic_index);

        result.value = child;
    }

    /**
     * @param {AllowedEliceChild} child 
     * @param {number} child_index 
     * @param {number} dynamic_index 
     * @returns {EliceChildren}
     */
    #__processChild_identifying(child, child_index, dynamic_index) {

        const typeof_child = typeof child;

        /** @type {ChildResultStore} */
        const result = { value: undefined };

        if (typeof_child === 'function') {

            if (typeof /** @type {El} */(child)?.elice === 'object') {
                Elice.#__processChild_EliceNode_identifying(this, result, /** @type {El} */(child).elice, child_index, dynamic_index);
            }

            else {
                result.value
                    = this.#__processChild_identifying(
                        /** @type {AllowedDynamicEliceChild} */(child)(),
                        child_index,
                        dynamic_index
                    );
            }
        }

        else if (typeof_child === 'string') {
            this.#__attachChildInfo_identifying(result, new EliceText(child), child_index, dynamic_index);
        }

        else if (Array.isArray(child)) {

            if (child.length > 0) {

                result.value = [];

                for (let i = 0; i < child.length; i++) {
                    this.#__processChild_identifying_array(result.value, child[i], child_index, dynamic_index);
                }

                if (result.value.length === 0) 
                    result.value = undefined;
            }
        }

        else if (child === undefined || child == null) {}

        else if (typeof_child === 'object') {
            Elice.#__processChild_Object_identifying(this, result, child, child_index, dynamic_index);
        }

        else {
            this.#__attachChildInfo_identifying(result, new EliceText(child), child_index, dynamic_index);
        }

        return result.value;
    }
    /**
     * EliceNode로써 처리될 시 false 반환
     * @param {Elice} elice
     * @param {ChildResultStore} result 
     * @param {EliceChild} child 
     * @param {number} child_index 
     * @param {number} [dynamic_index] 
     * @returns {boolean}
     */
    static #__processChild_EliceNode_identifying(elice, result, child, child_index, dynamic_index) {
        if (child instanceof EliceNode) {

            elice.#__attachChildInfo_identifying(result, /** @type {EliceChild} */(child), child_index, dynamic_index);
            return false;
        }

        return true;
    }
    /**
     * @type {(
     *  elice: Elice, 
     *  result: ChildResultStore, 
     *  child: object, 
     *  child_index: number, 
     *  dynamic_index?: number
     * ) => void}
     */
    static #__processChild_Object_identifying = isServer
        ? function(elice, result, child, child_index, dynamic_index) {
            if (
                Elice.#__processChild_EliceNode_identifying(elice, result, child, child_index, dynamic_index)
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

                elice.#__attachChildInfo_identifying(result, el_child, child_index, dynamic_index);
            }
        }
        : Elice.#__processChild_EliceNode_identifying


    /**
     * @param {EliceChild[]} arr 
     * @param {EliceChild} child
     * @param {number} child_index 
     * @param {number} dynamic_index 
     * @param {number} children_index 
     */
    #__attachChildInfo_identifying_array(arr, child, child_index, dynamic_index, children_index) {
        this.#__attachChildInfo_base(child, child_index, dynamic_index);

        child.children_index = children_index;

        arr.push(child);
    }

    /**
     * @param {EliceChild[]} arr
     * @param {AllowedEliceChild} child 
     * @param {number} child_index 
     * @param {number} dynamic_index 
     */
    #__processChild_identifying_array(arr, child, child_index, dynamic_index) {

        const typeof_child = typeof child;

        if (typeof_child === 'function') {

            if (typeof /** @type {El} */(child)?.elice === 'object') {
                Elice.#__processChild_EliceNode_identifying_array(this, arr, /** @type {El} */(child).elice, child_index, dynamic_index);
            }

            else {
                this.#__processChild_identifying_array(arr, /** @type {function} */(child)(), child_index, dynamic_index);
            }
        }

        else if (typeof_child === 'string') {
            this.#__attachChildInfo_identifying_array(arr, new EliceText(child), child_index, dynamic_index, arr.length);
        }

        else if (Array.isArray(child)) {

            for (let i = 0; i < child.length; i++) {
                this.#__processChild_identifying_array(arr, child[i], child_index, dynamic_index);
            }
        }

        else if (child === undefined || child == null) {
            // 칸 예약 불필요
            return;
        }

        else if (typeof_child === 'object') {
            Elice.#__processChild_Object_identifying_array(this, arr, child, child_index, dynamic_index);
        }

        else {
            this.#__attachChildInfo_identifying_array(arr, new EliceText(child), child_index, dynamic_index, arr.length);
        }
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
    static #__processChild_EliceNode_identifying_array(elice, arr, child, child_index, dynamic_index) {
        if (child instanceof EliceNode) {

            elice.#__attachChildInfo_identifying_array(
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
    static #__processChild_Object_identifying_array = isServer
        ? function(elice, arr, child, child_index, dynamic_index) {
            if (
                Elice.#__processChild_EliceNode_identifying_array(elice, arr, child, child_index, dynamic_index)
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

                elice.#__attachChildInfo_identifying_array(
                    arr, 
                    el_child, 
                    child_index, 
                    dynamic_index, 
                    arr.length
                );
            }
        }
        : Elice.#__processChild_EliceNode_identifying_array





    /**
     * @param {AllowedEliceChild} child 
     * @param {number} child_index 
     * @param {number} dynamic_index 
     */
    __replaceChild(child, child_index, dynamic_index) {

        if (this.connected_node) {

            const base_last_child
                = this.#__temp_child
                = __findPrevChildBy(this, child_index);

            const result = this.#__processChild_identifying(child, child_index, dynamic_index);

            if (this.#__temp_child && this.#__temp_child !== base_last_child)
                __replaceAndFindNext(this.#__temp_child);

            const old_child = this.children[child_index];

            this.children[child_index] = result;

            if (result) {

                if (Array.isArray(result)) {

                    const fragment = document.createDocumentFragment();

                    for (let i = 0; i < result.length; i++)
                        result[i].$__render(fragment);

                    this.connected_node.insertBefore(
                        fragment, 
                        /** @type {EliceChild} */(this.#__temp_child).next?.connected_node || null
                    );

                    this.$__mountedChildChildren(result);
                }
                else {
                    this.#__replaceChildWithCheckingPosition(result, base_last_child);
                    result.$__mounted();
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
            result.$__render(/** @type {AllowedNode} */(result.next.connected_node), EliceRenderPosition.beforebegin);
        }
        else if (base_last_child?.connected_node?.isConnected) {
            result.$__render(/** @type {AllowedNode} */(base_last_child.connected_node), EliceRenderPosition.afterend);
        }
        else {
            result.$__render(this.connected_node);
        }
    }





    /**
     * If tag is not undefined and invisible, return true.
     * @returns {boolean}
     */
    isHidden() {
        return !this.visible.getValue() || !this.tag.getValue();
    }





    /**
     * @param {HTMLElement | Element} targetNode 
     */
    renderReplaceWith(targetNode) {
        this.__rendered_target = targetNode?.parentElement || document.body;
        this.__rendered_position = EliceRenderPosition.beforeend;

        this.$__render(
            this.__rendered_target,
            this.__rendered_position,
            (connected_node) => targetNode.replaceWith(connected_node)
        );

        if (!this.connected_node && targetNode?.isConnected) {
            this.connected_node = targetNode;
            /* @ts-ignore */
            this.visible._value = true;
            this.$__showLogic();
            this.tag.setValue(targetNode.tagName);
        }

        this.$__mounted();
    }

    /**
     * @param {AllowedNode | DocumentFragment} [renderTarget=document.body] 
     * @param {number} [position=EliceRenderPosition.beforeend] 
     * @param {(connected_node: HTMLElement | Element) => void} [rendering=() => __decideRender(this, renderTarget, position)]  
     */
    $__render(
        renderTarget = document.body,
        position = EliceRenderPosition.beforeend, 
        rendering = () => __decideRender(this, renderTarget, position),
    ) {
        const tag_v = this.tag.getValue();
        this.$__setupForTag(tag_v);

        if (!tag_v) return;

        const fragment = document.createDocumentFragment();

        this.$__renderChildren(fragment);

        const connected_node = __generateElement(tag_v, this.__tag_is_HTMLElement, this.xmlns.getURI());

        if (connected_node) {
            if (this.__tag_is_HTMLElement) {
                this.style.updateValue();
                this.className.updateValue();
            } 
            this.#drawing(connected_node);

            connected_node.appendChild(fragment);

            if (this.visible.getValue()) {
                this.connected_node = connected_node;
                this.events.attachAll();
                rendering(connected_node);
            }
            else {
                this.connected_node = connected_node;
                this.events.attachAll();
                this.__visible_cached_node = connected_node;
                this.connected_node = undefined;
            }

        }
    }

    /**
     * @protected
     * @param {AllowedNode | DocumentFragment | undefined} render_target 
     * @param {number} [begin=0] 
     * @param {number} [end=this.children.length] 
     */
    $__renderChildren(render_target, begin = 0, end = this.children.length) {
        const children = this.children;

        for (let i = begin; i < end; i++) {
            const child = children[i];

            if (child) {
                if (Array.isArray(child)) {
                    for (let j = 0; j < child.length; j++) {
                        child[j].$__render(render_target);
                    }
                }
                else {
                    child.$__render(render_target);
                }
            }
        }
    }





    /**
     * @protected 
     * @return {boolean}
     */
    $__hydrateCancelCondition() {
        return !this.tag.isDynamic() && !this.tag.getValue();
    }

    /**
     * @param {HTMLElement | Element} node 
     * @returns {boolean}
     */
    $__hydrateWith(node) {
        let error = false;

        const childNodes = node.childNodes;
        const traversedChildren = this.#__traverseChildren();

        processing: for (let i = 0; i < childNodes.length; i++) {
            const childNode = childNodes[i];

            while (true) {
                const iteratorChild = traversedChildren.next();
    
                // over
                if (iteratorChild.done) {
                    error = true;
                    break processing;
                }

                const child = /** @type {IteratorYieldResult<EliceChild>} */(iteratorChild).value;

                if (child.isHidden()) continue;

                if (child.$__hydrateWith(childNode)) break;

                error = true;
                break processing;
            }
        }

        // under
        while (true) {
            const remaining = traversedChildren.next();

            if (remaining.done) break;

            const remainingChild = /** @type {IteratorYieldResult<EliceChild>} */(remaining).value;

            if (!remainingChild.isHidden()) {
                error = true;
                break;
            }
        }

        if (error)
            this.renderReplaceWith(node);
        else 
            this.connected_node = /** @type {HTMLElement | Element} */(node);

        this.events.attachAll();

        return true;
    }





    reload() {
        let reloaded = false;

        reloaded ||= this.refs.update();

        const life_events = this.life_events;
        if (!this.isMounted) 
            reloaded ||= life_events.mount.updateAll();
        reloaded ||= life_events.unmount.updateAll();

        const {
            visible,
            target,
            updated
        } = this.$__getReloadedVisible();

        reloaded ||= updated;

        if (this.tag.updateValue()) {

            this.#__replaceElement(visible, target);

            this.events.updateAll(true);

            reloaded = true;

        }
        else if (this.connected_node) {

            // tmp
            this.#__replaceElement(visible, target);
            this.events.updateAll(true);
            reloaded = true;


            // reloaded ||= this.#__overrideAttributes();

            // reloaded ||= this.#__reloadDynamicChildren();

            // reloaded ||= this.events.updateAll();

        }

        if (reloaded) life_events.update.executeAll();

        life_events.update.updateAll();
    }
    /**
     * @param {boolean} visible 
     * @param {"connected_node" | "__visible_cached_node"} target 
     */
    #__replaceElement(visible, target) {

        this.xmlns.updateValue();
        this.$__setupForTag();

        const new_connected_node = __generateElement(
            this.tag.getValue(), 
            this.__tag_is_HTMLElement, 
            this.xmlns.getURI()
        );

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
                this.$__showLogic();
            }

            this.$__mountedChildren();

            __cleanupGarbage();
        }
        else {
            this.$__hideLogic();

            this.connected_node
                = this.__visible_cached_node 
                = undefined;
        }

    }
    /**
     * @returns {boolean}
     */
    #__overrideAttributes() {

        let updated = false;

        const connected_node = /** @type {HTMLElement | Element} */(this.connected_node);
            
        // class

        const className = this.className;

        /** @type {Set<string> | EliceClassValue | null | undefined} */
        let old_val = className.getValue();
        if (Array.isArray(old_val)) {
            old_val = new Set(old_val);
        }

        if (className.updateValue()) {

            const new_val = className.getValue();

            if (new_val) {

                const new_classes = new Set(new_val);

                if (old_val) {

                    const toRemove = old_val.difference(new_classes);
                    const toAdd = new_classes.difference(old_val);
        
                    if (toRemove.size > 0)  connected_node.classList.remove(...toRemove), updated = true;
                    if (toAdd.size > 0)     connected_node.classList.add(...toAdd)      , updated = true;
                }
                else {
                    connected_node.classList.add(...new_classes)
                    updated = true;
                }

            }
            else if (new_val === undefined) {
                if (old_val !== undefined) {
                    connected_node.removeAttribute('class');
                    updated = true;
                }
            }
            else if (new_val === null) {
                if (old_val !== null) { 
                    connected_node.className = '';
                    updated = true;
                }
            }
        }


        // style

        const style = this.style;

        /** @type {EliceStyleValue | undefined} */
        let old_style = style.getValueStr();

        if (style.updateValue()) {

            const val = style.getValueStr();

            if (val) {
                if (old_style !== val) {
                    /** @type {HTMLElement} */(connected_node).style.cssText = val;
                    updated = true;
                }
            }
            else if (val === null) {
                if (old_style !== null) {
                    /** @type {HTMLElement} */(connected_node).style.cssText = '';
                    updated = true;
                }
            }
            else {
                if (old_style !== val) {
                    connected_node.removeAttribute('style');
                    updated = true;
                }
            }
        }


        // attributes

        const attributes = this.attributes;

        for (let i = 0; i < attributes.length; i++) {
            const att = attributes[i];

            if (att.value.updateValue()) {

                updated = true;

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

        return updated;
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
                = __findPrevChildBy(this, index);

            const result = this.#__processChild_identifying(generator(), index, i);

            const oldChildren = this.children[index];

            if (Array.isArray(oldChildren)) {
                __allocateGarbageList(oldChildren);
            }
            else {
                if (oldChildren) 
                    __allocateGarbage(oldChildren);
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
                            cChild.$__render(fragment);
                    }

                    continue;
                }

                if (child.connected_node) 
                    fragment.appendChild(child.connected_node);
                if (!child.isMounted)
                    child.$__render(fragment);
            }
        }

        /** @type {HTMLElement | Element} */
        target.appendChild(fragment);
    }

    /**
     * 일부 뭉쳐진 children 들을 교체
     * @param {HTMLElement | Element} [new_connected_node] 
     * @returns {boolean}
     */
    #__reloadDynamicChildren(new_connected_node = this.connected_node) {

        let updated = false;

        const dynamic_children = this.__dynamicChildren;
        const children = this.children;

        for (let i = 0; i < dynamic_children.length; i++) {

            const { 
                index, 
                generator 
            } = dynamic_children[i];

            const base_last_child
                = this.#__temp_child
                = __findPrevChildBy(this, index);

            const result = this.#__processChild_identifying(generator(), index, i);

            if (this.#__temp_child && this.#__temp_child !== base_last_child)
                __replaceAndFindNext(this.#__temp_child);


            // - - -
        }

        return updated;
    }





    /**
     * @param {boolean} [include_events=false] 
     */
    redrawing(include_events = false) {
        if (this.isHidden()) return;

        this.#drawing(/** @type {HTMLElement} */(this.connected_node));

        if (include_events) {
            this.events.detachAll();
            this.events.attachAll();
        }
    }
    /**
     * @param {HTMLElement | Element} target
     */
    #drawing(target) {

        const className = this.className.getValue();
        if (className) {
            if (className.length > 0)
                target.classList.add(...className);
            else 
                target.setAttribute('class', '');
        }
        else if (className === null) {
            target.setAttribute('class', '');
        }
        else {
            target.removeAttribute('class');
        }

        const style = this.style.getValueStr();
        if (style) {
            /** @type {HTMLElement} */(target).style.cssText = style;
        }
        else if (style === null) {
            /** @type {HTMLElement} */(target).style.cssText = '';
        }
        else {
            target.removeAttribute('style');
        }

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
            if (elice.isMounted) {
                return elice.connected_node?.outerHTML ?? '';
            }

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

            if (val !== undefined) {
                if (val === null)   attributes += ' ' + this.attributes[i].key;
                else                attributes += ' ' + this.attributes[i].key + '="' + val + '"';
            }
        }


        let content = tag;


        if (xmlns) content += ' xmlns="' + xmlns + '"';

        if (className)                  content += ' class="' + className + '"';
        else if (className === null)    content += ' class';

        if (style)                  content += ' style="' + style + '"';
        else if (style === null)    content += ' style';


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

        super.cleanup(remove_node, _progressive);

        this.events.cleanup();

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
                    child[j].cleanup(false, true);
                }
                continue;
            }

            child.cleanup(false, true);
        }

        this.children = [];
    }





    /**
     * @protected
     * @param {EliceTagValue} tag_v 
     */
    $__setupForTag(tag_v = this.tag.getValue()) {
        let tmp_xmlns = undefined;

        const xmlns_value = this.xmlns.getValue();
        if (xmlns_value === undefined && this.parent)
            this.xmlns.setValue(this.parent.xmlns.getValue());

        switch (typeof tag_v) {
            case "string": {
                this.__tag_is_HTMLElement = false;
                tmp_xmlns = __decideXmlNS(tag_v);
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
                    this.style.initStyle(tag_v.style.cssText);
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

    /**
     * @param {EliceChildren[]} [children=this.children] 
     * @returns {Generator<EliceChild, void, unknown>}
     */
    *#__traverseChildren(children = this.children) {
        for (let i = 0; i < children.length; i++) {
            const child = children[i];
            if (child) {
                if (Array.isArray(child)) {
                    this.#__traverseChildChildren(child);
                }
                else {
                    yield child;
                }
            }
        }
    }
    /**
     * @param {EliceChild[]} children
     * @returns {Generator<EliceChild, void, unknown>}
     */
    *#__traverseChildChildren(children) {
        for (let j = 0; j < children.length; j++) {
            yield children[j];
        }
    }
}





/**
 * @template {Text | Comment} T
 * @template {EliceContent<T>} self
 * @extends {EliceNode<T, self>}
 */
export class EliceContent extends EliceNode {

    type = EliceType.EliceContent;

    /** @type {EliceAttribute} */
    content;
    __content_is_Node = false;

    /**
     * @param {any} content 
     * @param {EliceContentAttributes<EliceContent>} [attributes] 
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
     * @param {T} targetNode 
     */
    renderReplaceWith(targetNode) {
        this.__rendered_target = targetNode?.parentElement || document.body;
        this.__rendered_position = EliceRenderPosition.beforeend;

        this.$__render(
            this.__rendered_target,
            this.__rendered_position,
            (connected_node) => targetNode.replaceWith(connected_node)
        );

        if (!this.connected_node && targetNode?.isConnected) {
            this.connected_node = targetNode;
            /* @ts-ignore */
            this.visible._value = true;
            this.$__showLogic();
            this.content.setValue(targetNode.textContent);
        }

        this.$__mounted();
    }

    /**
     * @virtual
     * @param {AllowedNode | DocumentFragment} [renderTarget=document.body] 
     * @param {number} [position=EliceRenderPosition.beforeend] 
     * @param {(connected_node: T) => void} [rendering=() => __decideRender(this, renderTarget, position)] 
     */
    $__render(renderTarget = document.body, position = EliceRenderPosition.beforeend, rendering = () => __decideRender(this, renderTarget, position)) {

        const content_v = this.content.getValue();

        rendering: {
            
            if (content_v === undefined || content_v === null)
                break rendering;

            let connected_node = undefined;
    
            if (this.__content_is_Node) {
                connected_node = /** @type {T} */(content_v);
            }
            else {
                connected_node = this.$__generateNode(content_v);
            }
    
            if (this.visible.getValue()) {
                this.connected_node = connected_node;
                rendering(connected_node);
            }
            else 
                this.__visible_cached_node = connected_node;
        }
    }

    /**
     * @protected 
     * @return {boolean}
     */
    $__hydrateCancelCondition() {
        return !this.content.isDynamic() && !this.content.getValue();
    }

    reload() {
        let updated = false;

        updated ||= this.refs.update();

        const life_events = this.life_events;
        if (!this.isMounted) 
            updated ||= life_events.mount.updateAll();
        updated ||= life_events.unmount.updateAll(); 


        if (this.content.updateValue()) {
            this.#reloadTrue(this.$__getReloadedVisible());
            updated = true;
        }
        else if (/* visibleIsChanged */this.visible.updateValue()) {
            if (/* visible */this.visible.getValue()) {
                this.connected_node = this.__visible_cached_node;
                this.__visible_cached_node = undefined;
                this.$__showLogic();
                updated = true;
            }
            else 
                this.hide();
        }


        if (updated) life_events.update.executeAll();

        life_events.update.updateAll();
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
                    this.$__showLogic();
            }
            else {
                this[target] = val;
                if (visible) this.$__showLogic();
            }
    
            return;
        }
    
        if (node) {
            node.textContent = val;
            if (visible && !node.isConnected)
                this.$__showLogic();
        }
        else if (this.__visible_cached_node) {
            this.__visible_cached_node.textContent = val;
            this.connected_node = /** @type {T} */(this.__visible_cached_node);
            if (visible) this.$__showLogic();
        }
        else {
            this[target] = this.$__generateNode(val);
            if (visible) this.$__showLogic();
        }
    }

    redrawing() {
        if (this.isHidden()) return;

        /** @type {T} */(this.connected_node).textContent = this.content.getValue();
    }

    /**
     * @returns {string} 
     */
    toHtml() {
        return EliceContent.#__toHtml(this, this.$__generateHtml);
    }
    /**
     * @type {(elice_content: EliceContent, generateHtml: (content: any) => string) => string}
     */
    static #__toHtml = isServer
        ? function(elice_content, generateHtml) {
            return elice_content.isHidden()
                ? ''
                : generateHtml(convertToEscape(elice_content.content.getValue()));
        }
        : function(elice_content, generateHtml) {
            if (elice_content.isHidden())
                return '';

            if (elice_content.__content_is_Node) 
                return generateHtml(convertToEscape(/** @type {Text | Comment} */(elice_content.connected_node).textContent));

            return generateHtml(convertToEscape(elice_content.content.getValue()));
        };

    /**
     * @param {boolean | AllowedNode | undefined} [remove_node] remove this child
     * @param {boolean} [_progressive] progressive cleanup with parent, sibling
     */
    cleanup(remove_node = this.connected_node, _progressive) {

        super.cleanup(remove_node, _progressive);

        this.content.cleanup(); 
    }

    #setContentType() {
        const val = this.content.getValue();

        if (typeof val === "object") {
            
            if (isServer)
                throw new Error(`Error! Need ${this.$__nodeType} Node`);
    
            if (val === null) {
                this.__content_is_Node = false;
            }
            else if (val instanceof this.$__nodeClass()) {
                this.__content_is_Node = true;
            }
            else {
                throw new Error(`Need ${this.$__nodeType} Node`);
            }
    
            return;
        }

        this.__content_is_Node = false;
    }


    /** 
     * @abstract
     * @protected 
     */
    $__nodeType = 'Text';

    /** 
     * @abstract
     * @protected
     * @type {() => (new (data?: string | undefined) => Text | Comment)}
     */
    $__nodeClass = () => Text;

    /**
     * @abstract
     * @protected
     * @param {*} content 
     * @returns {T}
     */
    $__generateNode(content) {
        return /** @type {T} */(document.createTextNode(content));
    }

    /**
     * @abstract
     * @protected
     * @param {*} content
     * @returns {string} 
     */
    $__generateHtml(content) {
        return content;
    }
}





/**
 * @extends {EliceContent<Text, EliceText>}
 */
export class EliceText extends EliceContent {

    type = EliceType.EliceText;

    $__hydrateWith(node) {
        this.connected_node = /** @type {Text} */(node);

        if (this.next?.type === EliceType.EliceText) {
            return this.#__hydrateSplitText(node);
        }
        else if (this.__rendered_target) {
            if (!this.#__hydrateSplitText(node)) {
                // recovery
                try {
                    node.splitText(node.textContent.length);
                    this.redrawing();
                }
                catch (e) {
                    console.error(e);
                    this.render(node?.parentElement ?? undefined);
                }
            }
        }

        return true;
    }

    /**
     * @param {Text} node 
     */
    #__hydrateSplitText(node) {
        const length = ('' + this.content.getValue()).length;

        if (node.textContent.length > length) {
            node.splitText(length);
            return true;
        }
        else return false;
    }
}





/**
 * @extends {EliceContent<Comment, EliceComment>}
 */
export class EliceComment extends EliceContent {

    type = EliceType.EliceComment;

    $__nodeType = 'Comment';

    $__nodeClass = () => Comment;

    $__generateNode(content) {
        return document.createComment(content);
    }

    $__generateHtml(content) {
        return '<!--' + content + '-->';
    }
}
