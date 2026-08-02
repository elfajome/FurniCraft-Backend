
/** Strip HTML tags and trim user-provided text fields. */

export const sanitizeText = (text) => {
    if (text == null) return null;
    return String(text).replace(/<[^>]+>/g, '').trim();
}


export const sanitizeFields = (obj, fields) => { // Sanitize specified fields in an object
    const out = {...obj};
    for (const field of fields) { // Loop through each field to sanitize
        if (out[field] != null) { // Check if the field exists in the object
            out[field] = sanitizeText(out[field]); // Sanitize the field value
        }
    }
    return out;
}
