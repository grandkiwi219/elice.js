/**
 * @param {string} url_str 
 * @returns {boolean}
 */
export function checkValidURL(url_str) {
    try {
        new URL(url_str);
        return true;
    } catch (error) {
        return false;
    }
}

/**
 * @param {any} value 
 */
export function isEmptyValue(value) {
    return value === undefined 
        || value === null
        || Number.isNaN(value);
}
