/* =========================================================
   QUESTS.JS — Quest Database & Daily Reset System
   Powers:
   - Daily physical quests
   - Daily mental quests
   - Dungeon quests
   - Boss quests
   - Penalty quests (generated in script.js)
   - Daily auto-reset + regeneration
========================================================= */


/* -------------------------------------------
   QUEST TEMPLATE HELPERS
------------------------------------------- */

function createQuestTemplate(title, description, difficulty, tags, targetStats, baseXP) {
    return {
        id: crypto.randomUUID(),
        title,
        description,
        difficulty,
        baseXP,
        tags,
        targetStats,
        status: "open",
        createdAt: Date.now(),
        hasProof: false,
        proofName: null
    };
}


/* -------------------------------------------
   DAILY PHYSICAL CHALLENGES
------------------------------------------- */

const dailyPhysicalChallenges = [
    createQuestTemplate(
        "Daily Workout",
        "Perform 30 minutes of exercise. Show the last 30 seconds in video proof.",
        4,
        ["daily", "physical"],
        { strength: 2, vitality: 2, discipline: 1 },
        80
    ),

    createQuestTemplate(
        "Cardio Sprint",
        "Run in place or jog for 20 minutes. End your video with a heart rate check.",
        5,
        ["daily", "physical"],
        { vitality: 3, strength: 1, discipline: 1 },
        90
    ),

    createQuestTemplate(
        "Flexibility Training",
        "Stretch for 15 minutes. Show your best stretch in the proof video.",
        3,
        ["daily", "physical"],
        { vitality: 2, discipline: 1 },
        60
    )
];


/* -------------------------------------------
   DAILY MENTAL CHALLENGES
------------------------------------------- */

const dailyMentalChallenges = [
    createQuestTemplate(
        "Reading Comprehension Drill",
        "Read a passage for 15 minutes. Record a short video summarizing it.",
        4,
        ["daily", "mental", "reading"],
        { intellect: 3, discipline: 1 },
        80
    ),

    createQuestTemplate(
        "Decision-Making Challenge",
        "Choose a real-life decision, research for 10 minutes, and explain your choice in video.",
        6,
        ["mental", "decision"],
        { intellect: 2, discipline: 3 },
        120
    ),

    createQuestTemplate(
        "Memory Training Challenge",
        "Memorize 10 random items. Recite them in the video proof.",
        5,
        ["daily", "mental", "memory"],
        { intellect: 3, vitality: 1 },
        100
    ),

    createQuestTemplate(
        "Public Speaking Drill",
        "Record a 1-minute confident speech on any topic.",
        5,
        ["daily", "mental", "speech"],
        { charisma: 3, intellect: 1 },
        110
    )
];


/* -------------------------------------------
   DUNGEON QUESTS
------------------------------------------- */

const dungeonQuests = [
    createQuestTemplate(
        "Solo Dungeon: Room Cleanup",
        "Reorganize your entire room as if clearing a dungeon. Make it spotless.",
        7,
        ["dungeon"],
        { vitality: 2, discipline: 3 },
        160
    ),

    createQuestTemplate(
        "Dungeon: Study Fortress",
        "Complete a 60-minute uninterrupted study block.",
        6,
        ["dungeon", "mental"],
        { intellect: 4, discipline: 2 },
        140
    ),

    createQuestTemplate(
        "Dungeon: Social Trial",
        "Engage in one difficult or uncomfortable conversation.",
        5,
        ["dungeon", "social"],
        { charisma: 3, discipline: 2 },
        130
    )
];


/* -------------------------------------------
   BOSS QUESTS
------------------------------------------- */

const bossQuests = [
    createQuestTemplate(
        "Boss Fight: Major Task",
        "Complete a task you've been avoiding for a long time. Explain your triumph in the video.",
        8,
        ["boss"],
        { intellect: 2, discipline: 4 },
        200
    ),

    createQuestTemplate(
        "Boss Fight: Life Decision",
        "Make a meaningful personal decision and take the first step toward action.",
        9,
        ["boss", "mental"],
        { intellect: 3, discipline: 3, charisma: 1 },
        220
    ),

    createQuestTemplate(
        "Boss Fight: Fear Challenge",
        "Do something you've been afraid of (public speaking, reaching out, etc.).",
        9,
        ["boss", "mental"],
        { charisma: 3, discipline: 3 },
        230
    )
];


/* -------------------------------------------
   DAILY QUEST RESET SYSTEM
------------------------------------------- */

function resetDailyQuests() {
    const today = new Date().toDateString();

    // Mark previous daily quests as failed if still open
    state.quests.forEach(q => {
        if (q.tags.includes("daily") && q.status === "open") {
            q.status = "failed";
        }
    });

    // Add NEW daily quests
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];

    const newDaily = [
        pick(dailyPhysicalChallenges),
        pick(dailyMentalChallenges)
    ];

    newDaily.forEach(q => {
        // create a fresh copy with new ID
        const fresh = createQuestTemplate(
            q.title, q.description, q.difficulty,
            q.tags, q.targetStats, q.baseXP
        );
        state.quests.push(fresh);
    });

    state.lastDailyReset = today;
    saveState();
    renderQuests();
}


/* -------------------------------------------
   EXPORT HELPERS
------------------------------------------- */

function addInitialQuests() {
    // Only run on first load
    if (state.quests.length === 0) {
        const starter = [
            ...dailyPhysicalChallenges.slice(0, 1),
            ...dailyMentalChallenges.slice(0, 1),
            dungeonQuests[0],
            bossQuests[0],
        ];

        starter.forEach(q => {
            const fresh = createQuestTemplate(
                q.title, q.description, q.difficulty,
                q.tags, q.targetStats, q.baseXP
            );
            state.quests.push(fresh);
        });

        saveState();
    }
}

// Run immediately on first import
addInitialQuests();
