/* =========================================================
   INVENTORY.JS — Items, Rarities & Drop System
   Works with script.js for:
   - Quest rewards
   - Item drops
   - Inventory display
========================================================= */


/* -------------------------------------------
   ITEM DEFINITIONS (Solo Leveling Inspired)
------------------------------------------- */

const ITEM_DEFINITIONS = [

    /* COMMON ITEMS */
    {
        id: "healing_potion_low",
        icon: "🧪",
        name: "Low-Rank Healing Potion",
        rarity: "common",
        description: "Restores a small amount of stamina and focus."
    },
    {
        id: "mana_fragment",
        icon: "🔹",
        name: "Mana Fragment",
        rarity: "common",
        description: "A scrap of condensed energy. Useful but weak."
    },

    /* RARE ITEMS */
    {
        id: "focus_elixir",
        icon: "💠",
        name: "Elixir of Focus",
        rarity: "rare",
        description: "Sharply increases mental clarity for 1 work session."
    },
    {
        id: "hunter_badge",
        icon: "🎖️",
        name: "Hunter Badge",
        rarity: "rare",
        description: "Grants confidence and recognition of effort."
    },

    /* EPIC ITEMS */
    {
        id: "instant_dungeon_key",
        icon: "🗝️",
        name: "Key to an Instant Dungeon",
        rarity: "epic",
        description: "Opens a personal dungeon of intense focus and productivity."
    },
    {
        id: "shadow_contract_fragment",
        icon: "📜",
        name: "Shadow Contract Fragment",
        rarity: "epic",
        description: "A fragment of power that deepens your bond with your future self."
    },

    /* LEGENDARY ITEMS */
    {
        id: "monarch_emblem",
        icon: "👑",
        name: "Emblem of a Monarch",
        rarity: "legendary",
        description: "Proof of tremendous growth. A symbol of someone who has risen above limits."
    },
    {
        id: "rune_of_transcendence",
        icon: "🔮",
        name: "Rune of Transcendence",
        rarity: "legendary",
        description: "Contains mysterious power. Grants a permanent stat synergy."
    }

];


/* -------------------------------------------
   RARITY DROP RATES
------------------------------------------- */

const RARITY_RATES = {
    common: 0.55,
    rare: 0.30,
    epic: 0.12,
    legendary: 0.03
};


/* -------------------------------------------
   HELPER — Random Weighted Rarity
------------------------------------------- */

function rollRarity() {
    const r = Math.random();

    if (r < RARITY_RATES.legendary) return "legendary";
    if (r < RARITY_RATES.legendary + RARITY_RATES.epic) return "epic";
    if (r < RARITY_RATES.legendary + RARITY_RATES.epic + RARITY_RATES.rare) return "rare";
    return "common";
}


/* -------------------------------------------
   ITEM DROP LOGIC
------------------------------------------- */

function rollItemDrop(quest) {
    const difficulty = quest.difficulty || 1;

    // Harder quests = higher chance of drop
    const baseDropChance = 0.20 + difficulty * 0.05;
    const chance = Math.min(baseDropChance, 0.75);

    // No drop
    if (Math.random() > chance) return null;

    const rarity = rollRarity();

    const pool = ITEM_DEFINITIONS.filter(i => i.rarity === rarity);
    if (pool.length === 0) return null;

    const item = pool[Math.floor(Math.random() * pool.length)];

    return {
        ...item,
        instanceId: crypto.randomUUID(),
        obtainedAt: Date.now()
    };
}


/* -------------------------------------------
   EXPORTED FUNCTIONS FOR OTHER MODULES
------------------------------------------- */

function getItemById(id) {
    return ITEM_DEFINITIONS.find(i => i.id === id);
}

console.log("%c[INVENTORY] Loaded item definitions", "color:#00eaff");
