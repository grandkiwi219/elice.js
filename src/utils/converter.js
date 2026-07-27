/**
 * @param {string} style_attribute 
 * @returns {EliceCSSStyleProperties}
 */
export function convertToCSSStyleProperties(style_attribute) {
    if (!style_attribute) return {};

    const style = {};

    const style_str_arr = style_attribute.split(";");
    let err_stack = 0;

    for (let i = 0; i < style_str_arr.length; i++) {
        const style_str = style_str_arr[i].trim();

        if (!style_str) continue;

        const colon_index = style_str.indexOf(":");
        if (colon_index === -1) {
            err_stack++;
            continue;
        }

        const key = style_str.slice(0, colon_index).trim();
        const value = style_str.slice(colon_index + 1).trim();

        if (key) {
            style[key] = value;
        } else {
            err_stack++;
        }
    }

    if (err_stack > 0) {
        console.warn(`CSS formatting is required. (${err_stack})`);
    }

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
 */
export function convertToEscape(string) {
    const str = '' + string;
    const match = matchHtmlRegExp.exec(str);

    if (!match) return str;

    let html = '',
        lastIndex = 0,
        escape = '';

    for (let i = match.index; i < str.length; i++) {
        switch (str.charCodeAt(i)) {
            case 34:
                escape = '&quot;'; // "
                break;
            case 38:
                escape = '&amp;'; // &
                break;
            case 39:
                escape = '&#39;'; // '
                break;
            case 60:
                escape = '&lt;'; // <
                break;
            case 62:
                escape = '&gt;'; // >
                break;
            case 96:
                escape = '&#96;'; // `
                break;
            default:
                continue;
        }

        if (lastIndex !== i)
            html += str.substring(lastIndex, i);
        lastIndex = i + 1;
        html += escape;
    }

    return lastIndex !== str.length
        ? html + str.substring(lastIndex, str.length)
        : html;
}

const kebab_cache = {};

/**
 * @param {string} key 
 * @returns {string}
 */
export function convertToKebabCase(key) {
    if (kebab_cache[key]) {
        return kebab_cache[key];
    }

    const result = key.replace(/[A-Z]/g, match => "-" + match.toLowerCase());

    kebab_cache[key] = result;

    return result;
}
