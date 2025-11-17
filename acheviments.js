/* =========================================================
   ACHIEVEMENTS.JS — Achievement Definitions & Logic
   Works with script.js to unlock:
   - Level milestones
   - Quest milestones
   - Stat milestones
   - Item milestones
========================================================= */


/* -------------------------------------------
   ACHIEVEMENT DEFINITIONS
------------------------------------------- */

const achievementDefinitions = [

    /* --- LEVEL MILESTONES --- */
    {
        id: "level_3",
        name: "Awakening",
        description: "Reach Level 3.",
        check: (state) => state.player.level >= 3
    },
    {
        id: "level_7",
        name: "Rank Up: C-Class",
        description: "Reach Level 7 and achieve Rank C.",
        check: (state) => state.player.level >= 7
    },
    {
        id: "level_15",
        name: "Rank Up: B-Class",
        description: "Reach Level 15 and achieve Rank B.",
        check: (state) => state.player.level >= 15
    },
    {
        id: "level_25",
        name: "Rank Up: A-Class",
        description: "Reach Level 25 and achieve Rank A.",
        check: (state) => state.player.level >= 25
    },
    {
        id: "level_40",
        name: "Monarch’s Threshold",
        description: "Reach Level 40 and transcend into S-Rank.",
        check: (state) => state.player.level >= 40
    },

    /* --- QUEST MILESTONES --- */
    {
        id: "first_clear",
        name: "First Clear",
        description: "Complete your first quest.",
        check: (state) => state.quests.some(q => q.status === "completed")
    },
    {
        id: "ten_clears",
        name: "Quest Grinder",
        description: "Complete 10 quests.",
        check: (state) => state.quests.filter(q => q.status === "completed").length >= 10
    },
    {
        id: "daily_master",
        name: "Daily Routine Master",
        description: "Complete 7 daily quests in a row.",
        check: (state) => {
            const dailies = state.quests.filter(q => q.tags.includes("daily"));
            const recent = dailies.slice(-7);
            return recent.length === 7 && recent.every(q => q.status === "completed");
        }
    },

    /* --- STAT MILESTONES --- */
    {
        id: "stat_10",
        name: "Stat Breakthrough",
        description: "Raise any stat to 10.",
        check: (state) => Object.values(state.player.stats).some(v => v >= 10)
    },
    {
        id: "stat_balance",
        name: "Perfect Balance",
        description: "Raise all stats to 5 or higher.",
        check: (state) => Object.values(state.player.stats).every(v => v >= 5)
    },

    /* --- SPECIAL QUEST TYPES --- */
    {
        id: "boss_slayer",
        name: "Boss Slayer",
        description: "Clear your first Boss Fight quest.",
        check: (state) => state.quests.some(q => q.tags.includes("boss") && q.status === "completed")
    },
    {
        id: "dungeon_conqueror",
        name: "Dungeon Conqueror",
        description: "Clear 5 dungeon quests.",
        check: (state) =>
            state.quests.filter(q => q.tags.includes("dungeon") && q.status === "completed").length >= 5
    },

    /* --- ITEM MILESTONES --- */
    {
        id: "first_drop",
        name: "First Drop",
        description: "Obtain your first item.",
        check: (state) => state.inventory.length > 0
    },
    {
        id: "epic_finder",
        name: "Epic Hunter",
        description: "Obtain an Epic item.",
        check: (state) => state.inventory.some(i => i.rarity === "epic")
    },
    {
        id: "legendary_finder",
        name: "Chosen by Fate",
        description: "Obtain a Legendary item.",
        check: (state) => state.inventory.some(i => i.rarity === "legendary")
    },

];


/* -------------------------------------------
   ACHIEVEMENT CHECKER
------------------------------------------- */

function checkAchievementUnlocks() {
    const unlocked = [];

    achievementDefinitions.forEach(def => {
        const alreadyUnlocked = state.achievements.some(a => a.id === def.id);
        if (alreadyUnlocked) return;

        if (def.check(state)) {
            state.achievements.push(def);
            unlocked.push(def);
        }
    });

    saveState();
    renderAchievements();

    return unlocked;
}


/* -------------------------------------------
   RENDERING ACHIEVEMENTS (used in script.js)
------------------------------------------- */

function renderAchievements() {
    const list = document.getElementById("achievementList");
    list.innerHTML = "";

    if (state.achievements.length === 0) {
        list.innerHTML = `<div class="empty-state">No achievements yet.</div>`;
        return;
    }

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

console.log("%c[ACHIEVEMENTS] Loaded", "color:#7ad9ff;font-weight:bold;");
