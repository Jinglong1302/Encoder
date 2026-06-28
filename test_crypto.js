import { encryptText, decryptText } from './public/crypto.js';

async function runTests() {
    console.log("=== Running Cryptography Module Tests ===");
    let passed = 0;
    let failed = 0;

    const assert = (condition, message) => {
        if (condition) {
            console.log(`[PASS] ${message}`);
            passed++;
        } else {
            console.error(`[FAIL] ${message}`);
            failed++;
        }
    };

    try {
        // Test 1: Successful encryption and decryption
        const originalText = "Hello World! This is a secure transmission payload.";
        const password = "SuperSecretPassword123!";
        
        console.log(`Encrypting text: "${originalText}"`);
        const ciphertext = await encryptText(originalText, password);
        console.log(`Ciphertext (Base64Url): ${ciphertext}`);
        
        const decryptedText = await decryptText(ciphertext, password);
        assert(decryptedText === originalText, "Decrypted text matches the original plaintext.");

        // Test 2: Decryption with wrong password should fail
        try {
            await decryptText(ciphertext, "WrongPassword!");
            assert(false, "Decryption with incorrect password should have failed but succeeded.");
        } catch (err) {
            assert(err.message.includes("Decryption failed"), "Decryption correctly failed with wrong password.");
        }

        // Test 3: Randomized outputs (IV & Salt uniqueness)
        const ciphertext2 = await encryptText(originalText, password);
        assert(ciphertext !== ciphertext2, "Subsequent encryptions of the same text with the same password yield different ciphertexts.");

        // Test 4: Handling empty or special character texts
        const specialText = "🔑 UTF-8 Characters: 🚀 漢語, Русский, Español, & < > \" ' / \\";
        const specialCipher = await encryptText(specialText, password);
        const specialDecrypted = await decryptText(specialCipher, password);
        assert(specialDecrypted === specialText, "Handles special UTF-8 characters and XML/HTML escapes correctly.");

        // Test 5: Structured key-value JSON string encryption and decryption
        const kvData = [
            { k: "api_key", v: "12345-abcde-67890-fghij" },
            { k: "db_pass", v: "Super$ecureD8Pa$$!" },
            { k: "nested_key", v: "Some value with, commas and \"quotes\"" }
        ];
        const kvString = JSON.stringify(kvData);
        console.log(`Encrypting structured JSON key-values: ${kvString}`);
        const kvCipher = await encryptText(kvString, password);
        const kvDecrypted = await decryptText(kvCipher, password);
        assert(kvDecrypted === kvString, "Structured JSON key-value string is decrypted correctly.");
        
        const parsedData = JSON.parse(kvDecrypted);
        assert(Array.isArray(parsedData) && parsedData.length === 3, "Decrypted JSON parsed back into array of correct size.");
        assert(parsedData[1].k === "db_pass" && parsedData[1].v === "Super$ecureD8Pa$$!", "Parsed data fields match original key-value structures.");


    } catch (error) {
        console.error("Unexpected test execution failure:", error);
        failed++;
    }

    console.log("\n=== Test Results Summary ===");
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);

    if (failed > 0) {
        process.exit(1);
    } else {
        console.log("All cryptography tests passed successfully!");
        process.exit(0);
    }
}

runTests();
