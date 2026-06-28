/**
 * Cryptographic helper module using standard Web Crypto API.
 * Provides secure AES-256-GCM encryption and decryption with PBKDF2 key derivation.
 */

// Node.js fallback for testing environments
if (typeof globalThis !== 'undefined' && !globalThis.crypto && typeof require !== 'undefined') {
    try {
        globalThis.crypto = require('crypto').webcrypto;
    } catch (e) {
        console.warn("Web Crypto API is not available on this platform.");
    }
}

const PBKDF2_ITERATIONS = 100000;
const SALT_SIZE = 16;
const IV_SIZE = 12;

/**
 * Encodes a Uint8Array to a URL-safe Base64 string.
 */
function bytesToBase64Url(bytes) {
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    const base64 = btoa(binary);
    return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Decodes a URL-safe Base64 string to a Uint8Array.
 */
function base64UrlToBytes(base64Url) {
    let base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) {
        base64 += '=';
    }
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

/**
 * Imports a password as a raw key for PBKDF2 derivation.
 */
async function getPasswordKey(password) {
    const enc = new TextEncoder();
    return crypto.subtle.importKey(
        "raw",
        enc.encode(password),
        "PBKDF2",
        false,
        ["deriveKey"]
    );
}

/**
 * Derives an AES-GCM 256-bit key from a password key and salt.
 */
async function deriveKey(passwordKey, salt, keyUsage) {
    return crypto.subtle.deriveKey(
        {
            name: "PBKDF2",
            salt: salt,
            iterations: PBKDF2_ITERATIONS,
            hash: "SHA-256"
        },
        passwordKey,
        { name: "AES-GCM", length: 256 },
        false,
        keyUsage
    );
}

/**
 * Encrypts plain text using AES-256-GCM.
 * The derived ciphertext will contain: salt (16 bytes) | IV (12 bytes) | encrypted ciphertext payload.
 * Returns a URL-safe Base64 encoded string.
 */
export async function encryptText(plainText, password) {
    const salt = crypto.getRandomValues(new Uint8Array(SALT_SIZE));
    const iv = crypto.getRandomValues(new Uint8Array(IV_SIZE));
    const passwordKey = await getPasswordKey(password);
    const aesKey = await deriveKey(passwordKey, salt, ["encrypt"]);

    const encoder = new TextEncoder();
    const encodedPlaintext = encoder.encode(plainText);

    const ciphertext = await crypto.subtle.encrypt(
        {
            name: "AES-GCM",
            iv: iv
        },
        aesKey,
        encodedPlaintext
    );

    const combined = new Uint8Array(salt.length + iv.length + ciphertext.byteLength);
    combined.set(salt, 0);
    combined.set(iv, salt.length);
    combined.set(new Uint8Array(ciphertext), salt.length + iv.length);

    return bytesToBase64Url(combined);
}

/**
 * Decrypts a secure URL-safe Base64 encoded ciphertext string using AES-256-GCM.
 * Expects the payload to be formatted as: salt (16 bytes) | IV (12 bytes) | encrypted ciphertext.
 * Returns the decrypted plain text string.
 */
export async function decryptText(encryptedBase64Url, password) {
    try {
        const combined = base64UrlToBytes(encryptedBase64Url);
        if (combined.length < SALT_SIZE + IV_SIZE) {
            throw new Error("Invalid cipher format (too short).");
        }

        const salt = combined.slice(0, SALT_SIZE);
        const iv = combined.slice(SALT_SIZE, SALT_SIZE + IV_SIZE);
        const ciphertext = combined.slice(SALT_SIZE + IV_SIZE);

        const passwordKey = await getPasswordKey(password);
        const aesKey = await deriveKey(passwordKey, salt, ["decrypt"]);

        const decrypted = await crypto.subtle.decrypt(
            {
                name: "AES-GCM",
                iv: iv
            },
            aesKey,
            ciphertext
        );

        const decoder = new TextDecoder();
        return decoder.decode(decrypted);
    } catch (e) {
        throw new Error("Decryption failed. Please verify the password and input data.");
    }
}
