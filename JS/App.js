const BASE_URL = "http://localhost:5014/api";
let token = localStorage.getItem("token");

let selectedCategory = "Length";
let selectedAction = "compare";
let selectedOperation = "add";
let currentAuthMode = "login";

// ─── DATA ─────────────────────────────────────────
const units = {
    Length:      ["Feet", "Inch", "Yard", "Centimeter"],
    Volume:      ["Litre", "Millilitre", "Gallon"],
    Temperature: ["Celsius", "Fahrenheit", "Kelvin"],
    Weight:      ["Kilogram", "Gram", "Pound"]
};

const categoryIcons = {
    Length:      "📏",
    Weight:      "⚖️",
    Temperature: "🌡️",
    Volume:      "🧪"
};

const categoryColors = {
    Length:      "#6c63ff",
    Weight:      "#22c55e",
    Temperature: "#f97316",
    Volume:      "#06b6d4"
};

// ─── HELPERS ──────────────────────────────────────
function val(id) { return document.getElementById(id)?.value ?? ""; }

function getHeaders(auth = false) {
    const h = { "Content-Type": "application/json" };
    if (auth && token) h["Authorization"] = "Bearer " + token;
    return h;
}

function showToast(msg, type = "success") {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = msg;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// ─── INIT ──────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
    renderCategories();
    renderActionCards();
    renderInputs();
    updateUserUI();
});

// Initialize Google after GSI script loads
window.addEventListener("load", () => {
    if (typeof google !== "undefined") initializeGoogle();
});

// ─── CATEGORIES ────────────────────────────────────
function renderCategories() {
    const container = document.getElementById("categoryCards");
    container.innerHTML = Object.keys(units).map(cat => `
        <div class="cat-card ${cat === selectedCategory ? "active" : ""}"
             onclick="selectCategory('${cat}')"
             style="${cat === selectedCategory ? `border-color:${categoryColors[cat]};background:${categoryColors[cat]}18` : ""}">
            <div class="cat-emoji">${categoryIcons[cat]}</div>
            <div class="cat-name">${cat}</div>
        </div>
    `).join("");
}

function selectCategory(cat) {
    selectedCategory = cat;
    if (cat === "Temperature" && selectedAction === "arithmetic") {
        selectedAction = "compare";
    }
    renderCategories();
    renderActionCards();
    renderInputs();
    hideResult();
}

// ─── ACTION CARDS ──────────────────────────────────
function renderActionCards() {
    const isTemp = selectedCategory === "Temperature";
    const arithmeticCard = document.querySelector('.action-card[data-action="arithmetic"]');
    if (!arithmeticCard) return;
    arithmeticCard.style.display = isTemp ? "none" : "";
    if (isTemp) {
        document.querySelectorAll(".action-card").forEach(c => c.classList.remove("active"));
        const compareCard = document.querySelector('.action-card[data-action="compare"]');
        if (compareCard) compareCard.classList.add("active");
    }
}

// ─── ACTIONS ───────────────────────────────────────
function setAction(action, el) {
    selectedAction = action;
    document.querySelectorAll(".action-card").forEach(c => c.classList.remove("active"));
    el.classList.add("active");
    renderInputs();
    hideResult();
}

function setArithmetic(op) {
    selectedOperation = op;
    document.querySelectorAll(".op-btn").forEach(b => {
        b.classList.toggle("active", b.dataset.op === op);
    });
    refreshArithmeticExtras();
}

// ─── INPUTS ────────────────────────────────────────
function renderInputs() {
    const area = document.getElementById("inputArea");
    const u = units[selectedCategory];

    const unitOptions = u.map(x => `<option>${x}</option>`).join("");

    if (selectedAction === "convert") {
        area.innerHTML = `
            <div class="field-group">
                <label>Value to convert</label>
                <input id="value" type="number" placeholder="e.g. 100">
            </div>
            <div class="input-row">
                <div>
                    <label>From</label>
                    <select id="fromUnit">${unitOptions}</select>
                </div>
                <div>
                    <label>To</label>
                    <select id="toUnit">${unitOptions}</select>
                </div>
            </div>
            <div class="submit-row">
                <button class="btn btn-primary" onclick="convert()">Convert →</button>
            </div>
        `;
        if (u.length > 1) document.getElementById("toUnit").selectedIndex = 1;
    }

    else if (selectedAction === "compare") {
        area.innerHTML = `
            <div class="input-row">
                <div>
                    <label>First value</label>
                    <input id="v1" type="number" placeholder="e.g. 10">
                </div>
                <div>
                    <label>Unit</label>
                    <select id="unit1">${unitOptions}</select>
                </div>
            </div>
            <div class="divider">vs</div>
            <div class="input-row">
                <div>
                    <label>Second value</label>
                    <input id="v2" type="number" placeholder="e.g. 10">
                </div>
                <div>
                    <label>Unit</label>
                    <select id="unit2">${unitOptions}</select>
                </div>
            </div>
            <div class="submit-row">
                <button class="btn btn-primary" onclick="executeOperation()">Compare →</button>
            </div>
        `;
    }

    else if (selectedAction === "arithmetic") {
        const ops = [
            { id: "add",      label: "Add",      emoji: "+" },
            { id: "subtract", label: "Subtract",  emoji: "−" },
            { id: "divide",   label: "Divide",    emoji: "÷" }
        ];

        area.innerHTML = `
            <div class="op-row">
                ${ops.map(op => `
                    <button class="op-btn ${op.id === selectedOperation ? "active" : ""}"
                            data-op="${op.id}"
                            onclick="setArithmetic('${op.id}')">
                        ${op.emoji} ${op.label}
                    </button>
                `).join("")}
            </div>
            <div class="input-row">
                <div>
                    <label>First value</label>
                    <input id="v1" type="number" placeholder="e.g. 10">
                </div>
                <div>
                    <label>Unit</label>
                    <select id="unit1">${unitOptions}</select>
                </div>
            </div>
            <div class="divider">${selectedOperation === "add" ? "+" : selectedOperation === "subtract" ? "−" : "÷"}</div>
            <div class="input-row">
                <div>
                    <label>Second value</label>
                    <input id="v2" type="number" placeholder="e.g. 5">
                </div>
                <div>
                    <label>Unit</label>
                    <select id="unit2">${unitOptions}</select>
                </div>
            </div>
            <div id="targetUnitRow" class="${selectedOperation === "divide" ? "hidden" : ""}">
                <div class="field-group">
                    <label>Result unit (optional)</label>
                    <select id="targetUnit">
                        <option value="">Same as second</option>
                        ${unitOptions}
                    </select>
                </div>
            </div>
            <div class="submit-row">
                <button class="btn btn-primary" onclick="executeOperation()">Calculate →</button>
            </div>
        `;
    }
}

function refreshArithmeticExtras() {
    const row = document.getElementById("targetUnitRow");
    const divider = document.querySelector(".divider");
    if (row) row.classList.toggle("hidden", selectedOperation === "divide");
    if (divider) {
        divider.textContent = selectedOperation === "add" ? "+" : selectedOperation === "subtract" ? "−" : "÷";
    }
}

// ─── RESULT ────────────────────────────────────────
function showResult(title, text, icon = "✓") {
    const card = document.getElementById("resultCard");
    document.getElementById("resultIcon").textContent = icon;
    document.getElementById("resultTitle").textContent = title;
    document.getElementById("resultDetails").textContent = text;
    card.classList.remove("hidden");
    card.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function hideResult() {
    document.getElementById("resultCard").classList.add("hidden");
}

// ─── CONVERT ───────────────────────────────────────
async function convert() {
    const value = +val("value");
    const fromUnit = val("fromUnit");
    const toUnit = val("toUnit");

    if (!value && value !== 0) return showToast("Please enter a value", "error");

    try {
        const res = await fetch(`${BASE_URL}/quantities/convert`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({
                input: { value, unit: fromUnit, category: selectedCategory },
                targetUnit: toUnit
            })
        });

        if (!res.ok) throw new Error();
        const d = await res.json();

        showResult(
            "Conversion Result",
            `${value} ${fromUnit} = ${d.value} ${d.unit}`,
            "🔄"
        );
    } catch {
        showToast("Conversion failed. Check your connection.", "error");
    }
}

// ─── OPERATION ─────────────────────────────────────
async function executeOperation() {
    const type = selectedAction === "arithmetic" ? selectedOperation : selectedAction;
    const v1 = +val("v1");
    const v2 = +val("v2");
    const unit1 = val("unit1");
    const unit2 = val("unit2");

    if (!v1 && v1 !== 0) return showToast("Enter the first value", "error");
    if (!v2 && v2 !== 0) return showToast("Enter the second value", "error");

    let body;

    if (type === "compare" || type === "divide") {
        body = {
            first:  { value: v1, unit: unit1, category: selectedCategory },
            second: { value: v2, unit: unit2, category: selectedCategory }
        };
    } else {
        body = {
            first:      { value: v1, unit: unit1, category: selectedCategory },
            second:     { value: v2, unit: unit2, category: selectedCategory },
            targetUnit: val("targetUnit") || unit2
        };
    }

    try {
        const res = await fetch(`${BASE_URL}/quantities/${type}`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(body)
        });

        if (!res.ok) throw new Error();
        const d = await res.json();

        const icons = { compare: "⚖️", divide: "÷", add: "+", subtract: "−" };
        const labels = { compare: "Comparison Result", divide: "Division Result", add: "Addition Result", subtract: "Subtraction Result" };

        let resultText = "";
        if (type === "compare") {
            resultText = d.message || (d.resultValue === 1 ? "Equal ✓" : "Not Equal ✗");
        } else if (type === "divide") {
            resultText = `${d.BaseValue ?? d.baseValue}`;
        } else {
            resultText = `${d.value} ${d.unit}`;
        }

        showResult(labels[type], resultText, icons[type]);
    } catch {
        showToast("Operation failed. Check your connection.", "error");
    }
}

// ─── HISTORY ───────────────────────────────────────
function openHistory() {
    if (!token) {
        openAuth();
        showToast("Login to view history", "error");
        return;
    }
    document.getElementById("historyModal").classList.add("show");
    loadHistory();
}

function closeHistory() {
    document.getElementById("historyModal").classList.remove("show");
}

async function loadHistory() {
    const container = document.getElementById("historyList");
    container.innerHTML = `<div class="empty-state">Loading...</div>`;

    try {
        const res = await fetch(`${BASE_URL}/quantities/history`, {
            headers: getHeaders(true)
        });

        if (!res.ok) throw new Error();
        const data = await res.json();

        const { operations, quantities } = data;

        if (!operations?.length) {
            container.innerHTML = `<div class="empty-state">No history yet. Start calculating!</div>`;
            return;
        }

        container.innerHTML = operations.map(op => {
            const f = quantities.find(q => q.id === op.firstQuantityId);
            const s = quantities.find(q => q.id === op.secondQuantityId);

            let resultText = "";
            if (op.operationType === "compare") resultText = op.resultValue === 1 ? "Equal" : "Not Equal";
            else if (op.operationType === "divide") resultText = op.resultValue;
            else resultText = `${op.resultValue} ${op.resultUnit}`;

            return `
            <div class="history-item">
                <div class="history-op">${op.operationType}</div>
                <div class="history-vals">${f?.value ?? "?"} ${f?.unit ?? ""} &nbsp;·&nbsp; ${s?.value ?? "?"} ${s?.unit ?? ""}</div>
                <div class="history-result">= ${resultText}</div>
            </div>
            `;
        }).join("");

    } catch {
        container.innerHTML = `<div class="empty-state">Failed to load history.</div>`;
    }
}

async function clearHistory() {
    try {
        await fetch(`${BASE_URL}/quantities/clear`, {
            method: "DELETE",
            headers: getHeaders(true)
        });
        showToast("History cleared");
        document.getElementById("historyList").innerHTML = `<div class="empty-state">No history yet. Start calculating!</div>`;
    } catch {
        showToast("Failed to clear history", "error");
    }
}

// ─── AUTH ──────────────────────────────────────────
function openAuth() {
    document.getElementById("authModal").classList.add("show");
}

function closeAuth() {
    document.getElementById("authModal").classList.remove("show");
}

function switchTab(mode, el) {
    currentAuthMode = mode;
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    el.classList.add("active");
    document.getElementById("authSubmitBtn").textContent = mode === "login" ? "Login" : "Register";
}

async function submitAuth() {
    const username = val("username");
    const password = val("password");

    if (!username || !password) return showToast("Fill in all fields", "error");

    const btn = document.getElementById("authSubmitBtn");
    btn.textContent = "Please wait...";
    btn.disabled = true;

    try {
        if (currentAuthMode === "login") {
            await login(username, password);
        } else {
            await register(username, password);
        }
    } finally {
        btn.disabled = false;
        btn.textContent = currentAuthMode === "login" ? "Login" : "Register";
    }
}

async function login(username, password) {
    try {
        const res = await fetch(`${BASE_URL}/auth/login`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ username, password })
        });

        if (!res.ok) throw new Error("Invalid credentials");

        const d = await res.json();
        token = d.token;
        localStorage.setItem("token", token);
        await updateUserUI();
        closeAuth();
        showToast("Logged in successfully");
    } catch (e) {
        showToast(e.message || "Login failed", "error");
    }
}

async function register(username, password) {
    try {
        const res = await fetch(`${BASE_URL}/auth/register`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ username, password })
        });

        if (!res.ok) throw new Error("Registration failed");

        showToast("Registered! Please log in.");
        switchTab("login", document.querySelectorAll(".tab")[0]);
    } catch (e) {
        showToast(e.message || "Registration failed", "error");
    }
}

// ─── GOOGLE AUTH ───────────────────────────────────
let googleInitialized = false;

function initializeGoogle() {
    if (googleInitialized || typeof google === "undefined") return;
    google.accounts.id.initialize({
        client_id: "743654690095-ic44m7ajtblkk4h2nd23qvlthmn1k5ri.apps.googleusercontent.com",
        callback: handleGoogleCredential
    });
    google.accounts.id.renderButton(
        document.getElementById("g_id_signin"),
        {
            theme: "outline",
            size: "large",
            width: "100%",
            text: "continue_with",
            shape: "rectangular"
        }
    );
    googleInitialized = true;
}

function triggerGoogleSignIn() {
    // No longer used - Google renders its own button
}

async function handleGoogleCredential(response) {
    const idToken = response.credential;

    showToast("Signing in with Google...");

    try {
        const res = await fetch(`${BASE_URL}/auth/google-login`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ idToken })
        });

        if (!res.ok) throw new Error("Google login failed");

        const d = await res.json();

        token = d.token || d.Token || d.accessToken;
        if (!token) throw new Error("No token returned from server");

        localStorage.setItem("token", token);
        await updateUserUI();
        closeAuth();
        showToast("Signed in with Google!");

    } catch (e) {
        showToast(e.message || "Google sign-in failed", "error");
    }
}

function logout() {
    token = null;
    localStorage.removeItem("token");
    updateUserUI();
    showToast("Logged out");
}

// ─── USER UI ───────────────────────────────────────
async function updateUserUI() {
    const userInfo = document.getElementById("userInfo");
    const logoutBtn = document.getElementById("logoutBtn");
    const loginBtn = document.querySelector(".user-section .btn-primary");

    if (!token) {
        userInfo.classList.add("hidden");
        logoutBtn.style.display = "none";
        if (loginBtn) loginBtn.style.display = "";
        return;
    }

    try {
        const res = await fetch(`${BASE_URL}/auth/me`, { headers: getHeaders(true) });
        if (!res.ok) throw new Error();
        const data = await res.json();
        userInfo.textContent = "👤 " + data.username;
    } catch {
        userInfo.textContent = "👤 Logged In";
    }

    userInfo.classList.remove("hidden");
    logoutBtn.style.display = "";
    if (loginBtn) loginBtn.style.display = "none";
}