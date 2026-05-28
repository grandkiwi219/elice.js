import {  } from "./ElProperty";

export class ElVirtualNode {

    /** @type {ElNodeType} */
    #type = "text";
    
    /**
     * @param {ElNodeType} type
     */
    constructor(type) {
        this.#type = type;
    }

    /**
     * @returns {ElNodeType}
     */
    getType() {
        return this.#type;
    }

}


export class ElTextVirtualNode extends ElVirtualNode {

    /** @type {string | undefined} */
    #text = undefined;
    
    /**
     * @param {string} [text]
     */
    constructor(text) {
        super("text");
        this.#text = text;
    }

    /**
     * @returns {string | undefined} 
     */
    getText() {
        return this.#text;
    }

    /**
     * @param {string} [text] 
     */
    setText(text) {
        this.#text = text;
    }
    
    /**
     * @returns {string}
     */
    toHTML() {
        return this.#text ?? "";
    }

}


export class ElCommentVirtualNode extends ElVirtualNode {
    
    /** @type {string | undefined} */
    #comment = undefined;
    
    /**
     * @param {string} [comment]
     */
    constructor(comment) {
        super("comment");
        this.#comment = comment;
    }

    /**
     * @returns {string | undefined} 
     */
    getComment() {
        return this.#comment;
    }

    /**
     * @param {string} [comment] 
     */
    setComment(comment) {
        this.#comment = comment;
    }
    
    /**
     * @returns {string}
     */
    toHTML() {
        return "<!--" + (this.#comment ?? "") + "-->";
    }

}


export class ElElementVirtualNode extends ElVirtualNode {

}
