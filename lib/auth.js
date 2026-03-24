import { SignJWT, jwtVerify } from 'jose';

const SECRET_KEY = process.env.JWT_SECRET || 'default_secret_key_change_me';
const key = new TextEncoder().encode(SECRET_KEY);

export async function signJWT(payload) {
    return await new SignJWT(payload)
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime('24h') // Token validity
        .sign(key);
}

export async function verifyJWT(token) {
    try {
        const { payload } = await jwtVerify(token, key, {
            algorithms: ['HS256'],
        });
        return payload;
    } catch (error) {
        return null;
    }
}

export function getUserFromRequest(req) {
    // Helper to get user info from headers (set by middleware)
    const userHeader = req.headers.get('x-user');
    if (!userHeader) return null;
    try {
        return JSON.parse(userHeader);
    } catch (e) {
        return null;
    }
}
