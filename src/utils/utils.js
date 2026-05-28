/**
 * @param {string} style_attribute 
 * @returns {ElCSSStyleProperties | undefined}
 */
export function convertToCSSStyleProperties(style_attribute) {

    /**
     * @type {ElCSSStyleProperties}
     */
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

    if (err_stack)
        console.warn(`CSS formatting is required. ({${err_stack}})`);

    return style;
}

/**
 * @param {string} urlString 
 * @returns {boolean}
 */
export function checkValidURL(urlString) {
    try {
        new URL(urlString);
        return true;
    } catch (error) {
        return false;
    }
}
