/* =========================================================
   SCRIPT.JS — MAIN GAME ENGINE
   Handles:
   - Player data
   - Loading/saving
   - Stats
   - Level
   - UI updates
   - Quest integration
   - Notifications (via notifications.js)
   - Daily reset
========================================================= */

/* -------------------------------------------
   GLOBAL STATE
------------------------------------------- */

const STORAGE_KEY = "SL_SYSTEM_SAVE_V1";

let state = {
    player: {
        name: "Player",
        xp: 0,
        level: 1,
        stats: {
            strength: 1,
            intellect: 1,
            vitality: 1,
            charisma: 1,
            discipline: 1
        }
    },

    quests: [],          // Filled by quests.js
    inventory: [],       // Filled by inventory.js
    achievements: [],    // Filled by achievements.js

    lastDailyReset: null
};


/* -------------------------------------------
   SAVE & LOAD SYSTEM
------------------------------------------- */

function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;

    try {
        const saved = JSON.parse(raw);

        // Merge-safe load
        state = Object.assign({}, state, saved);
        state.player.stats = Object.assign({}, state.player.stats, saved.player.stats || {});

    } catch (e) {
        console.warn("Save corrupted, using defaults.");
    }
}

loadState();


/* -------------------------------------------
   LEVELING SYSTEM
------------------------------------------- */

function xpForLevel(level) {
    if (level <= 1) return 0;

    let xp = 0;
    let threshold = 100;

    for (let i = 1; i < level; i++) {
        xp += threshold;
        threshold = Math.round(threshold * 1.25);
    }

    return xp;
}

function levelForXp(xp) {
    let level = 1;
    let threshold = 100;

    while (xp >= threshold) {
        xp -= threshold;
        level++;
        threshold = Math.round(threshold * 1.25);
    }
    return level;
}

function addXP(amount) {
    const before = state.player.level;
    state.player.xp += amount;
    state.player.level = levelForXp(state.player.xp);

    if (state.player.level > before) {
        triggerLevelUpNotification(state.player.level);
    }

    saveState();
    renderStatus();
}


/* -------------------------------------------
   STAT SYSTEM
------------------------------------------- */

function addStatXP(statXP) {
    for (const stat in statXP) {
        if (state.player.stats[stat] != null) {
            const increase = Math.floor(statXP[stat] * 0.25);
            state.player.stats[stat] += increase;
        }
    }
    saveState();
}


/* -------------------------------------------
   DAILY RESET
------------------------------------------- */

function performDailyReset() {
    const today = new Date().toDateString();

    if (state.lastDailyReset !== today) {
        resetDailyQuests(); // Provided by quests.js
        state.lastDailyReset = today;
        saveState();
    }
}


/* -------------------------------------------
   UI RENDERING
------------------------------------------- */

function renderStatus() {
    // Player
    document.getElementById("playerNameLabel").textContent = state.player.name;
    document.getElementById("playerLevelBig").textContent = state.player.level;

    // Rank Pill
    document.getElementById("rankPill").textContent = "Rank " + rankForLevel(state.player.level);

    // XP
    const xp = state.player.xp;
    const lvl = state.player.level;
    const next = xpForLevel(lvl + 1) - xpForLevel(lvl);

    const xpIntoLevel = xp - xpForLevel(lvl);
    document.getElementById("xpValue").textContent = xp;
    document.getElementById("xpNextLabel").textContent = xpIntoLevel + " / " + next;

    const percent = Math.min(100, Math.floor((xpIntoLevel / next) * 100));
    document.getElementById("xpBarFill").style.width = percent + "%";

    // Stats
    const grid = document.getElementById("statsGrid");
    grid.innerHTML = "";
    for (const stat in state.player.stats) {
        const row = document.createElement("div");
        row.className = "stat-row";
        row.innerHTML = `
            <span>${stat}</span>
            <span>${state.player.stats[stat]}</span>
        `;
        grid.appendChild(row);
    }
}


/* -------------------------------------------
   MAIN INIT
------------------------------------------- */

window.addEventListener("DOMContentLoaded", () => {
    performDailyReset();          // Reset daily quests
    renderStatus();               // Update UI
    renderQuests();               // quests.js
    renderInventory();            // inventory.js
    renderAchievements();         // achievements.js
    showBootNotifications();      // notifications.js

    initEventListeners();         // Below
});


/* -------------------------------------------
   EVENT LISTENERS
------------------------------------------- */

function initEventListeners() {
    // Create quest
    document.getElementById("addQuestBtn").addEventListener("click", () => {
        document.getElementById("addQuestModal").classList.remove("hidden");
    });

    document.getElementById("closeAddQuest").addEventListener("click", () => {
        document.getElementById("addQuestModal").classList.add("hidden");
    });

    document.getElementById("submitAddQuest").addEventListener("click", () => {
        createNewQuestFromForm();
    });

    // System modal
    document.getElementById("systemOkBtn").addEventListener("click", () => {
        document.getElementById("systemModal").classList.add("hidden");
    });

    document.getElementById("closeSystemModal").addEventListener("click", () => {
        document.getElementById("systemModal").classList.add("hidden");
    });

    // Reset button
    document.getElementById("resetBtn").addEventListener("click", () => {
        if (confirm("Reset all progress?")) {
            localStorage.removeItem(STORAGE_KEY);
            location.reload();
        }
    });

}
/* =========================================================
   SCRIPT.JS — PART 2
   Quest Processing, Proof System, Rewards, Minigame Flow
========================================================= */


/* -------------------------------------------
   QUEST COMPLETION PIPELINE
------------------------------------------- */

function completeQuest(questId, xpMultiplier = 1) {
    const quest = state.quests.find(q => q.id === questId);
    if (!quest) return;

    if (!quest.hasProof) {
        return triggerSystemMessage(
            "Proof Required",
            `<p>You must upload a <strong>video proof</strong> before completing this quest.</p>`
        );
    }

    // Compute rewards
    const reward = computeQuestReward(quest, xpMultiplier);
    addXP(reward.xp);
    addStatXP(reward.statXP);

    quest.status = "completed";
    saveState();

    // Item Drop
    const item = rollItemDrop(quest);  
    if (item) {
        state.inventory.push(item);
        saveState();
    }

    // Achievements Check
    const unlocked = checkAchievementUnlocks();
    saveState();

    renderQuests();
    renderInventory();
    renderAchievements();
    renderStatus();

    // Show System Popup
    triggerQuestClearPopup(quest, reward.xp, item, unlocked);
}


/* -------------------------------------------
   REWARD CALCULATION (shared with quests.js)
------------------------------------------- */

function computeQuestReward(quest, xpMultiplier = 1) {
    const base = quest.baseXP || quest.baseXp || 50;
    const diff = quest.difficulty || 1;

    const diffMult = 0.5 + (diff - 1) * (1.5 / 9);
    let xp = base * diffMult * 0.8;  // performance factor fixed at 80%
    xp *= xpMultiplier;
    xp = Math.round(xp);

    const statXP = {};
    const weights = quest.targetStats || {};
    const totalW = Object.values(weights).reduce((a,b)=>a+b,0) || 1;

    for (const stat in weights) {
        statXP[stat] = xp * (weights[stat]/totalW);
    }

    return { xp, statXP };
}


/* -------------------------------------------
   VIDEO PROOF UPLOAD
------------------------------------------- */

function attachProof(questId, file) {
    const quest = state.quests.find(q => q.id === questId);
    if (!quest) return;

    quest.hasProof = true;
    quest.proofName = file.name;

    saveState();
    renderQuests();
}


/* -------------------------------------------
   QUEST FLOW ENTRY POINT
   (Decides whether to launch a minigame)
------------------------------------------- */

function tryCompleteQuest(questId) {
    const quest = state.quests.find(q => q.id === questId);
    if (!quest) return;

    if (!quest.hasProof) {
        return triggerSystemMessage("System", "You must upload video proof to clear this quest.");
    }

    // Minigame logic
    if (quest.tags.includes("dungeon") || quest.tags.includes("boss")) {
        startReactionMinigame(questId);  
        return;
    }

    if (quest.tags.includes("memory")) {
        startMemoryMinigame(questId);
        return;
    }

    if (quest.tags.includes("reading")) {
        startReadingQuizMinigame(questId);
        return;
    }

    // Normal quest
    completeQuest(questId, 1);
}


/* -------------------------------------------
   CREATE QUEST FROM THE FORM
------------------------------------------- */

function createNewQuestFromForm() {
    const title = document.getElementById("questTitleInput").value.trim();
    const desc = document.getElementById("questDescInput").value.trim();
    const diff = Number(document.getElementById("questDiffInput").value) || 5;
    const statsRaw = document.getElementById("questStatsInput").value.trim();
    const baseXP = Number(document.getElementById("questBaseXpInput").value) || 80;
    const tagsRaw = document.getElementById("questTagsInput").value.trim();

    if (!title || !desc) return;

    const tags = tagsRaw
        ? tagsRaw.split(",").map(t => t.trim().toLowerCase())
        : [];

    const targetStats = {};
    if (statsRaw.length > 0) {
        statsRaw.split(",")
            .map(s => s.trim().toLowerCase())
            .forEach(stat => {
                if (state.player.stats.hasOwnProperty(stat)) {
                    targetStats[stat] = (targetStats[stat] || 0) + 1;
                }
            });
    }

    const quest = {
        id: crypto.randomUUID(),
        title,
        description: desc,
        difficulty: diff,
        baseXP,
        tags,
        targetStats,
        status: "open",
        createdAt: Date.now(),
        hasProof: false,
        proofName: null
    };

    state.quests.push(quest);
    saveState();

    document.getElementById("addQuestModal").classList.add("hidden");
    renderQuests();
}


/* -------------------------------------------
   QUEST RENDERING (called after state change)
------------------------------------------- */

function renderQuests() {
    const container = document.getElementById("questList");
    container.innerHTML = "";

    // Sort: open → failed → completed
    let sorted = [...state.quests].sort((a,b) => {
        const prio = { open: 0, failed: 1, completed: 2 };
        return prio[a.status] - prio[b.status];
    });

    sorted.forEach(quest => {
        const card = document.createElement("div");
        card.className = "quest-card";

        card.innerHTML = `
            <div class="quest-row-top">
                <div class="quest-title">${quest.title}</div>
                <div class="quest-diff">Diff ${quest.difficulty} • ${quest.baseXP} XP</div>
            </div>

            <div class="quest-desc">${quest.description}</div>

            <div class="quest-meta">
                <div class="tag-row">
                    ${quest.tags.map(t => `<div class="tag">${t}</div>`).join("")}
                </div>
                <div class="quest-status-pill ${quest.status}">
                    ${quest.status}
                </div>
            </div>

            <div class="proof-label">
                Video proof: ${
                    quest.hasProof
                        ? `<span class="proof-name">${quest.proofName}</span>`
                        : `<span style="color:#ff8888;">required</span>`
                }
            </div>

            <input type="file" accept="video/*" class="proof-input">
            
            <div class="quest-actions">
                ${quest.status === "open"
                    ? `
                       <button class="btn small complete-btn">COMPLETE</button>
                       <button class="btn-ghost small fail-btn">FAIL</button>
                      `
                    : `<button class="btn-ghost small reactivate-btn">RE-ACTIVATE</button>`
                }
            </div>
        `;

        /* -------- PROOF UPLOAD -------- */
        const fileInput = card.querySelector(".proof-input");
        fileInput.addEventListener("change", e => {
            const file = e.target.files[0];
            if (file) attachProof(quest.id, file);
        });

        /* -------- COMPLETE QUEST -------- */
        const completeBtn = card.querySelector(".complete-btn");
        if (completeBtn) {
            completeBtn.addEventListener("click", () => tryCompleteQuest(quest.id));
        }

        /* -------- FAIL QUEST -------- */
        const failBtn = card.querySelector(".fail-btn");
        if (failBtn) {
            failBtn.addEventListener("click", () => failQuest(quest.id));
        }

        /* -------- REACTIVATE -------- */
        const reactBtn = card.querySelector(".reactivate-btn");
        if (reactBtn) {
            reactBtn.addEventListener("click", () => {
                quest.status = "open";
                saveState();
                renderQuests();
            });
        }

        container.appendChild(card);
    });

    document.getElementById("questSummaryChip").textContent =
        `${state.quests.filter(q => q.status==="completed").length} / ${state.quests.length} completed`;
}


/* -------------------------------------------
   QUEST FAILURE → PENALTY QUEST
------------------------------------------- */

function failQuest(questId) {
    const quest = state.quests.find(q => q.id === questId);
    if (!quest) return;

    quest.status = "failed";
    saveState();

    const penalty = generatePenaltyQuest();  // from quests.js
    state.quests.push(penalty);
    saveState();

    triggerSystemMessage("Failure", `
        <p>You failed <strong>${quest.title}</strong>.</p>
        <p>A <strong>Penalty Quest</strong> has been added.</p>
    `);

    renderQuests();
}


/* -------------------------------------------
   QUEST CLEAR POPUP
------------------------------------------- */

function triggerQuestClearPopup(quest, xp, item, achieved) {
    let html = `
        <p><strong>${quest.title}</strong> cleared!</p>
        <p>XP gained: <span style="color:var(--blue)">${xp}</span></p>
    `;

    if (item) {
        html += `
        <div class="item-card rarity-${item.rarity}">
            <div class="item-name-row">
                <span class="item-name">${item.name}</span>
                <span class="item-rarity">${item.rarity}</span>
            </div>
            <div class="item-desc">${item.description}</div>
        </div>`;
    }

    if (achieved.length > 0) {
        html += `<p>Achievements unlocked:</p>`;
        achieved.forEach(a => {
            html += `<div class="achievement-card">${a.name}</div>`;
        });
    }

    triggerSystemMessage("Quest Clear", html);
}
/* =========================================================
   SCRIPT.JS — PART 3
   Inventory, Achievements, Rank System, Penalty Quests
========================================================= */


/* -------------------------------------------
   RANK SYSTEM (Anime-style)
------------------------------------------- */

function rankForLevel(level) {
    if (level >= 40) return "S";
    if (level >= 25) return "A";
    if (level >= 15) return "B";
    if (level >= 7) return "C";
    if (level >= 3) return "D";
    return "E";
}


/* -------------------------------------------
   INVENTORY DISPLAY
------------------------------------------- */

function renderInventory() {
    const grid = document.getElementById("inventoryGrid");
    const detail = document.getElementById("itemDetail");

    grid.innerHTML = "";
    detail.innerHTML = "";

    const items = state.inventory;

    // 20-slot grid
    for (let i = 0; i < 20; i++) {
        const slot = document.createElement("div");
        slot.className = "inventory-slot";

        const item = items[i];
        if (item) {
            slot.classList.add("filled", `rarity-${item.rarity}`);
            slot.innerHTML = `<div class="inventory-slot-icon">${item.icon}</div>`;
            slot.addEventListener("click", () => showItemDetail(item));
        } else {
            slot.innerHTML = "□";
        }

        grid.appendChild(slot);
    }

    if (items.length > 0) {
        showItemDetail(items[items.length - 1]);
    } else {
        detail.innerHTML = `
            <div class="empty-state">
               No items yet. Complete quests to earn drops.
            </div>
        `;
    }
}

function showItemDetail(item) {
    const detail = document.getElementById("itemDetail");
    detail.innerHTML = `
        <div class="item-card rarity-${item.rarity}">
            <div class="item-name-row">
                <span class="item-name">${item.name}</span>
                <span class="item-rarity">${item.rarity}</span>
            </div>
            <div class="item-desc">${item.description}</div>
        </div>
    `;
}


/* -------------------------------------------
   ACHIEVEMENTS DISPLAY
------------------------------------------- */

function renderAchievements() {
    const list = document.getElementById("achievementList");
    list.innerHTML = "";

    state.achievements.forEach(a => {
        const card = document.createElement("div");
        card.className = "achievement-card";

        card.innerHTML = `
            <div class="achievement-name">${a.name}</div>
            <div class="achievement-desc">${a.description}</div>
        `;

        list.appendChild(card);
    });
}


/* -------------------------------------------
   ACHIEVEMENT LOGIC
------------------------------------------- */

function checkAchievementUnlocks() {
    const unlocked = [];

    achievementDefinitions.forEach(a => {
        // Prevent duplicates
        if (state.achievements.some(x => x.id === a.id)) return;

        if (a.check(state)) {
            state.achievements.push(a);
            unlocked.push(a);
        }
    });

    saveState();
    return unlocked;
}


/* -------------------------------------------
   PENALTY QUEST GENERATION
------------------------------------------- */

function generatePenaltyQuest() {
    const penalties = [
        {
            title: "Cold Shower of Resolve",
            description: "Take a 60-second cold shower to regain discipline.",
            stats: { discipline: 3, vitality: 1 },
            baseXP: 60
        },
        {
            title: "Digital Lockdown",
            description: "No entertainment apps for 1 hour.",
            stats: { discipline: 4, intellect: 1 },
            baseXP: 70
        },
        {
            title: "Extra Study Drill",
            description: "Study anything useful for 30 more minutes.",
            stats: { intellect: 3, discipline: 2 },
            baseXP: 80
        }
    ];

    const p = penalties[Math.floor(Math.random() * penalties.length)];

    return {
        id: crypto.randomUUID(),
        title: p.title,
        description: p.description,
        difficulty: 7,
        baseXP: p.baseXP,
        tags: ["penalty"],
        targetStats: p.stats,
        status: "open",
        createdAt: Date.now(),
        hasProof: false,
        proofName: null
    };
}


/* -------------------------------------------
   UTILITY — Show System Popup
------------------------------------------- */

function triggerSystemMessage(title, html) {
    const modal = document.getElementById("systemModal");
    const body = document.getElementById("systemMessageBody");

    body.innerHTML = `
        <h3 style="margin-bottom:6px;">${title}</h3>
        ${html}
    `;

    modal.classList.remove("hidden");
}


/* -------------------------------------------
   UTILITY — Debug Log (optional)
------------------------------------------- */

function logSystem(msg) {
    console.log("%c[SYSTEM] " + msg, "color: #00d7ff;");
}
/* =========================================================
   SCRIPT.JS — PART 4 (FINAL)
   Boot Notifications, Deadline Enforcement,
   Utility Generators, Final Integration
========================================================= */


/* -------------------------------------------
   BOOT-UP SYSTEM WARNINGS
------------------------------------------- */

function showBootNotifications() {
    const now = Date.now();
    const oneDay = 24 * 60 * 60 * 1000;

    const failedYesterday = state.quests.filter(q =>
        q.status === "failed" &&
        now - q.createdAt < oneDay
    );

    if (failedYesterday.length === 0) return;

    triggerSystemMessage(
        "SYSTEM WARNING",
        `
        <p>You failed <strong>${failedYesterday.length}</strong> daily quest(s) yesterday.</p>
        <p>Penalty quests have been activated.</p>
        <p style="margin-top:6px;color:#ff7b7b;">Failure is not tolerated.</p>
        `
    );
}


/* -------------------------------------------
   DAILY DEADLINE (20:30)
------------------------------------------- */

const DAILY_CUTOFF = { hour: 20, minute: 30 };

function enforceDailyDeadline() {
    const now = new Date();
    const deadlinePassed =
        now.getHours() > DAILY_CUTOFF.hour ||
        (now.getHours() === DAILY_CUTOFF.hour && now.getMinutes() >= DAILY_CUTOFF.minute);

    if (!deadlinePassed) return;

    const overdue = state.quests.filter(
        q => q.status === "open" && q.tags.includes("daily")
    );

    if (overdue.length === 0) return;

    overdue.forEach(q => q.status = "failed");

    // Add penalty quest
    const penalty = generatePenaltyQuest();
    state.quests.push(penalty);

    saveState();

    triggerSystemMessage(
        "Daily Deadline Missed",
        `
        <p>You missed <strong>${overdue.length}</strong> daily quest(s).</p>
        <p>A penalty quest has been assigned.</p>
        `
    );

    renderQuests();
}


/* -------------------------------------------
   RANDOM UTILITIES
------------------------------------------- */

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomChoice(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function randomSequence(chars, length) {
    let out = "";
    for (let i = 0; i < length; i++) {
        out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
}


/* -------------------------------------------
   LEVEL-UP NOTIFICATION (Anime Style)
------------------------------------------- */

function triggerLevelUpNotification(newLevel) {
    triggerSystemMessage(
        "LEVEL UP",
        `
        <div style="
            padding:12px;
            border-radius:12px;
            border:1px solid rgba(120,90,255,0.8);
            background:rgba(80,40,160,0.15);
            text-align:center;
            box-shadow:0 0 20px rgba(150,110,255,0.8);
        ">
            <p style="font-size:1.3rem;letter-spacing:0.1em;color:#b98aff;">
                LEVEL ${newLevel}
            </p>
            <p>You have grown stronger.</p>
        </div>
        `
    );
}


/* -------------------------------------------
   REACTION MINI-GAME → Complete Quest
   (Called from minigames.js)
------------------------------------------- */

function completeQuestWithMultiplier(questId, multiplier) {
    completeQuest(questId, multiplier);
}


/* -------------------------------------------
   FINAL INTEGRATION — called once per minute
------------------------------------------- */

setInterval(() => {
    enforceDailyDeadline();
}, 60000);


/* -------------------------------------------
   FINAL DEBUG MESSAGE
------------------------------------------- */

console.log(
    "%c[SYSTEM ONLINE] Solo Leveling Interface Loaded",
    "color:#00eaff;font-size:14px;font-weight:bold;"
);
