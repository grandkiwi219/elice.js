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
