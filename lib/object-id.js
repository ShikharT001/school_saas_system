export function normalizeObjectIdValue(value) {
    if (!value) return null;

    if (typeof value === 'string') {
        return value;
    }

    if (typeof value === 'object') {
        if (typeof value.$oid === 'string') {
            return value.$oid;
        }

        if (typeof value.toHexString === 'function') {
            return value.toHexString();
        }

        if (value.buffer && typeof value.buffer === 'object') {
            const bytes = Object.values(value.buffer);
            if (bytes.length === 12 && bytes.every((item) => Number.isInteger(item))) {
                return Buffer.from(bytes).toString('hex');
            }
        }

        if (typeof value.toString === 'function') {
            const asString = value.toString();
            if (asString && asString !== '[object Object]') {
                return asString;
            }
        }
    }

    return null;
}
