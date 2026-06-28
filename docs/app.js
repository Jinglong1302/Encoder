import { encryptText, decryptText } from './crypto.js';

// DOM Elements - Navigation & Panels
const tabs = {
    encode: {
        btn: document.getElementById('tab-btn-encode'),
        panel: document.getElementById('panel-encode')
    },
    decode: {
        btn: document.getElementById('tab-btn-decode'),
        panel: document.getElementById('panel-decode')
    }
};

// Input Format Toggles (Text vs Key-Value)
const btnModeText = document.getElementById('btn-mode-text');
const btnModeKv = document.getElementById('btn-mode-kv');
const encodeTextGroup = document.getElementById('encode-text-group');
const encodeKvGroup = document.getElementById('encode-kv-group');
const kvInputsContainer = document.getElementById('kv-inputs-container');
const btnAddKvRow = document.getElementById('btn-add-kv-row');

let currentMode = 'text'; // 'text' or 'kv'

// Toggle input mode
btnModeText.addEventListener('click', () => setMode('text'));
btnModeKv.addEventListener('click', () => setMode('kv'));

function setMode(mode) {
    currentMode = mode;
    if (mode === 'text') {
        btnModeText.classList.add('active');
        btnModeKv.classList.remove('active');
        encodeTextGroup.style.display = 'flex';
        encodeKvGroup.style.display = 'none';
    } else {
        btnModeKv.classList.add('active');
        btnModeText.classList.remove('active');
        encodeTextGroup.style.display = 'none';
        encodeKvGroup.style.display = 'flex';
        // Initialize with at least one row if empty
        if (kvInputsContainer.children.length === 0) {
            addKeyValueRow();
        }
    }
}

// Key-Value Input Row Builder
function addKeyValueRow(key = '', val = '') {
    const row = document.createElement('div');
    row.className = 'kv-row';
    
    row.innerHTML = `
        <input type="text" class="kv-key-input" placeholder="Key (e.g. Username)" value="${escapeHTML(key)}">
        <input type="text" class="kv-value-input" placeholder="Value (e.g. my-pass)" value="${escapeHTML(val)}">
        <button type="button" class="btn-icon remove-kv-row-btn" style="color: var(--error);" title="Remove row">✕</button>
    `;
    
    // Wire up remove button
    row.querySelector('.remove-kv-row-btn').addEventListener('click', () => {
        row.style.opacity = '0';
        row.style.transform = 'scale(0.9)';
        row.style.transition = 'all 0.2s ease';
        setTimeout(() => {
            row.remove();
            if (kvInputsContainer.children.length === 0) {
                addKeyValueRow();
            }
        }, 200);
    });
    
    kvInputsContainer.appendChild(row);
}

btnAddKvRow.addEventListener('click', () => addKeyValueRow());

// Toast Notification Manager
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let icon = 'ℹ️';
    if (type === 'success') icon = '✅';
    if (type === 'error') icon = '❌';
    
    toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translate(-50%, 10px)';
        toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3700);
}

// Active Tab Manager
function switchTab(targetTab) {
    Object.keys(tabs).forEach(key => {
        const tab = tabs[key];
        if (key === targetTab) {
            tab.btn.classList.add('active');
            tab.panel.classList.add('active');
        } else {
            tab.btn.classList.remove('active');
            tab.panel.classList.remove('active');
        }
    });
}

// Tab Events
tabs.encode.btn.addEventListener('click', () => switchTab('encode'));
tabs.decode.btn.addEventListener('click', () => switchTab('decode'));

// Password Toggles
document.querySelectorAll('.password-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-target');
        const input = document.getElementById(targetId);
        if (input.type === 'password') {
            input.type = 'text';
            btn.textContent = '🙈';
        } else {
            input.type = 'password';
            btn.textContent = '👁️';
        }
    });
});

// Clipboard Helper
async function copyToClipboard(text, successMsg = "Copied to clipboard!") {
    try {
        await navigator.clipboard.writeText(text);
        showToast(successMsg, 'success');
    } catch (err) {
        showToast("Failed to copy. Please manually select and copy.", 'error');
    }
}

// Format check helper
function isKeyValueJSON(str) {
    try {
        const parsed = JSON.parse(str);
        return Array.isArray(parsed) && parsed.every(item => item && typeof item === 'object' && 'k' in item && 'v' in item);
    } catch (e) {
        return false;
    }
}

// ----------------------------------------------------
// ENCODING FLOW
// ----------------------------------------------------
const encodeTextEl = document.getElementById('encode-text');
const encodePasswordEl = document.getElementById('encode-password');
const btnEncrypt = document.getElementById('btn-encrypt');
const encodeResultWrapper = document.getElementById('encode-result-wrapper');
const encodeResultText = document.getElementById('encode-result-text');

let currentCiphertext = '';

btnEncrypt.addEventListener('click', async () => {
    let payload = '';
    const password = encodePasswordEl.value;

    if (!password) {
        showToast("Please enter an encryption password.", "error");
        encodePasswordEl.focus();
        return;
    }

    if (currentMode === 'text') {
        payload = encodeTextEl.value.trim();
        if (!payload) {
            showToast("Please enter some text to encrypt.", "error");
            encodeTextEl.focus();
            return;
        }
    } else {
        // Collect rows of Key-Value
        const rows = kvInputsContainer.querySelectorAll('.kv-row');
        const kvArray = [];
        rows.forEach(row => {
            const k = row.querySelector('.kv-key-input').value.trim();
            const v = row.querySelector('.kv-value-input').value;
            if (k || v) {
                kvArray.push({ k, v });
            }
        });

        if (kvArray.length === 0) {
            showToast("Please enter at least one key-value pair.", "error");
            return;
        }
        payload = JSON.stringify(kvArray);
    }

    try {
        btnEncrypt.disabled = true;
        btnEncrypt.innerHTML = '<span>⏳</span> Deriving Key & Encrypting...';
        
        currentCiphertext = await encryptText(payload, password);
        
        encodeResultText.textContent = currentCiphertext;
        encodeResultWrapper.style.display = 'flex';
        
        showToast("Encryption successful!", "success");
    } catch (err) {
        showToast(err.message, "error");
    } finally {
        btnEncrypt.disabled = false;
        btnEncrypt.innerHTML = '<span>🔒</span> Encrypt Payload';
    }
});

document.getElementById('btn-copy-cipher').addEventListener('click', () => {
    if (currentCiphertext) {
        copyToClipboard(currentCiphertext, "Ciphertext copied!");
    }
});

document.getElementById('btn-share-link').addEventListener('click', () => {
    if (currentCiphertext) {
        const shareUrl = `${window.location.origin}${window.location.pathname}#${currentCiphertext}`;
        copyToClipboard(shareUrl, "Shareable decryption link copied!");
    }
});

// Download Encrypted File Action
const btnDownloadCipher = document.getElementById('btn-download-cipher');
btnDownloadCipher.addEventListener('click', () => {
    if (!currentCiphertext) {
        showToast("No active encrypted output to save.", "error");
        return;
    }

    try {
        const dataStr = JSON.stringify({
            type: "ciphervault_payload",
            version: "1.0",
            ciphertext: currentCiphertext,
            date: new Date().toLocaleString()
        }, null, 2);

        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        const dateStr = new Date().toISOString().slice(0, 10);
        link.download = `ciphervault_encrypted_${dateStr}.json`;
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        showToast("Encrypted file downloaded successfully!", "success");
    } catch (e) {
        showToast("Failed to download file.", "error");
    }
});

// ----------------------------------------------------
// DECODING FLOW
// ----------------------------------------------------
const decodeTextEl = document.getElementById('decode-text');
const decodePasswordEl = document.getElementById('decode-password');
const btnDecrypt = document.getElementById('btn-decrypt');
const decodeResultWrapper = document.getElementById('decode-result-wrapper');
const decodeResultText = document.getElementById('decode-result-text');

// Key-Value Decrypt Viewer references
const decodeRawViewer = document.getElementById('decode-raw-viewer');
const decodeKvViewer = document.getElementById('decode-kv-viewer');
const decodeKvSearch = document.getElementById('decode-kv-search');
const decodeKvList = document.getElementById('decode-kv-list');

// File Upload References
const btnUploadCipher = document.getElementById('btn-upload-cipher');
const decodeUploadFile = document.getElementById('decode-upload-file');

let currentDecryptedKV = [];

// Trigger File Picker
btnUploadCipher.addEventListener('click', () => {
    decodeUploadFile.click();
});

// Load File Content
decodeUploadFile.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const rawContent = event.target.result.trim();
            // Try parsing as JSON first
            try {
                const parsed = JSON.parse(rawContent);
                if (parsed && typeof parsed === 'object' && parsed.ciphertext) {
                    decodeTextEl.value = parsed.ciphertext;
                    showToast("Encrypted file loaded successfully!", "success");
                } else {
                    // Fallback to setting raw content if not a ciphervault payload json
                    decodeTextEl.value = rawContent;
                    showToast("Text file loaded.", "info");
                }
            } catch (jsonErr) {
                // If it is not valid JSON, treat it as a raw ciphertext string file
                decodeTextEl.value = rawContent;
                showToast("File content loaded.", "info");
            }
            decodePasswordEl.focus();
        } catch (err) {
            showToast("Failed to read file.", "error");
        } finally {
            decodeUploadFile.value = '';
        }
    };
    reader.readAsText(file);
});

btnDecrypt.addEventListener('click', async () => {
    const ciphertext = decodeTextEl.value.trim();
    const password = decodePasswordEl.value;

    if (!ciphertext) {
        showToast("Please enter the ciphertext.", "error");
        decodeTextEl.focus();
        return;
    }
    if (!password) {
        showToast("Please enter the decryption password.", "error");
        decodePasswordEl.focus();
        return;
    }

    try {
        btnDecrypt.disabled = true;
        btnDecrypt.innerHTML = '<span>⏳</span> Decrypting...';

        const decrypted = await decryptText(ciphertext, password);
        
        decodeResultWrapper.style.display = 'flex';
        
        if (isKeyValueJSON(decrypted)) {
            // Render structured key-value UI
            decodeRawViewer.style.display = 'none';
            decodeKvViewer.style.display = 'flex';
            currentDecryptedKV = JSON.parse(decrypted);
            decodeKvSearch.value = '';
            renderDecryptedKV(currentDecryptedKV, decodeKvList, '');
        } else {
            // Render plain text UI
            decodeKvViewer.style.display = 'none';
            decodeRawViewer.style.display = 'flex';
            decodeResultText.textContent = decrypted;
        }
        
        showToast("Decryption successful!", "success");
    } catch (err) {
        decodeResultWrapper.style.display = 'none';
        showToast(err.message, "error");
    } finally {
        btnDecrypt.disabled = false;
        btnDecrypt.innerHTML = '<span>🔓</span> Decrypt Payload';
    }
});

// Live filter search for Decoded keys
decodeKvSearch.addEventListener('input', (e) => {
    renderDecryptedKV(currentDecryptedKV, decodeKvList, e.target.value.trim());
});

// Render dynamic key-value result list
function renderDecryptedKV(kvArray, containerEl, query = '') {
    containerEl.innerHTML = '';
    const filtered = kvArray.filter(item => 
        item.k.toLowerCase().includes(query.toLowerCase())
    );

    if (filtered.length === 0) {
        containerEl.innerHTML = `
            <div style="text-align: center; color: var(--text-secondary); padding: 1rem; font-size: 0.9rem;">
                No matching keys found.
            </div>
        `;
        return;
    }

    filtered.forEach((item, index) => {
        const row = document.createElement('div');
        row.className = 'kv-item-row';
        
        row.innerHTML = `
            <div class="kv-item-key">${escapeHTML(item.k)}</div>
            <div class="kv-item-value-wrapper">
                <div class="kv-item-value-text masked" id="val-${containerEl.id}-${index}">••••••••</div>
                <button class="btn-icon reveal-val-btn" data-index="${index}" title="Reveal/Hide Value">👁️</button>
                <button class="btn-icon copy-val-btn" data-index="${index}" title="Copy Value">📋</button>
            </div>
        `;

        // Reveal handler
        row.querySelector('.reveal-val-btn').addEventListener('click', (e) => {
            const valEl = document.getElementById(`val-${containerEl.id}-${index}`);
            if (valEl.classList.contains('masked')) {
                valEl.classList.remove('masked');
                valEl.textContent = item.v;
                e.target.textContent = '🙈';
            } else {
                valEl.classList.add('masked');
                valEl.textContent = '••••••••';
                e.target.textContent = '👁️';
            }
        });

        // Copy handler
        row.querySelector('.copy-val-btn').addEventListener('click', () => {
            copyToClipboard(item.v, `Value for key "${item.k}" copied!`);
        });

        containerEl.appendChild(row);
    });
}

document.getElementById('btn-copy-plain').addEventListener('click', () => {
    const plaintext = decodeResultText.textContent;
    if (plaintext) {
        copyToClipboard(plaintext, "Decrypted plaintext copied!");
    }
});

// Edit in Encoder feedback loop
const btnEditInEncoder = document.getElementById('btn-edit-in-encoder');
btnEditInEncoder.addEventListener('click', () => {
    if (currentDecryptedKV.length === 0) return;

    // Shift to Encoder tab
    switchTab('encode');
    // Shift input format to KV
    setMode('kv');

    // Clear existing KV inputs
    kvInputsContainer.innerHTML = '';

    // Populate with decrypted elements
    currentDecryptedKV.forEach(item => {
        addKeyValueRow(item.k, item.v);
    });

    showToast("Decrypted key-value rows loaded into Editor!", "success");
});

// Helper Functions
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

// ----------------------------------------------------
// INITIALIZATION / SHARE DECODE ROUTING
// ----------------------------------------------------
function handleSharedHash() {
    const hash = window.location.hash.substring(1);
    if (hash && hash.length > 20 && !hash.includes('/')) {
        decodeTextEl.value = hash;
        switchTab('decode');
        decodePasswordEl.focus();
        showToast("Secure ciphertext payload loaded from link. Enter the password to decrypt.", "info");
        window.history.replaceState(null, null, window.location.pathname);
    }
}

// Init run
window.addEventListener('load', handleSharedHash);
window.addEventListener('hashchange', handleSharedHash);

// ----------------------------------------------------
// APP LOCK SCREEN SECURITY (Passkey: 977909)
// ----------------------------------------------------
const PASSKEY_HASH = "35f1e1c0ea63fff35c1a347cb0750587742e7de71ecf9ee2e7335569837adacd"; // SHA-256 of 977909

async function sha256(message) {
    const msgBuffer = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

const lockScreen = document.getElementById('app-lock-screen');
const mainContent = document.getElementById('app-main-content');
const lockPasskey = document.getElementById('lock-passkey');
const btnUnlockApp = document.getElementById('btn-unlock-app');

async function checkUnlock() {
    const input = lockPasskey.value;
    if (!input) {
        showToast("Please enter the access code.", "error");
        return;
    }
    const inputHash = await sha256(input);
    if (inputHash === PASSKEY_HASH) {
        sessionStorage.setItem('ciphervault_unlocked', 'true');
        unlockApp();
        showToast("Welcome back! App unlocked.", "success");
    } else {
        showToast("Access Denied: Invalid Access Code.", "error");
        lockPasskey.value = '';
        lockPasskey.focus();
    }
}

function unlockApp() {
    lockScreen.style.display = 'none';
    mainContent.style.display = 'flex';
}

btnUnlockApp.addEventListener('click', checkUnlock);
lockPasskey.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') checkUnlock();
});

// Check session storage on load
if (sessionStorage.getItem('ciphervault_unlocked') === 'true') {
    unlockApp();
} else {
    // Focus access input
    window.addEventListener('load', () => {
        if (lockPasskey) lockPasskey.focus();
    });
}
