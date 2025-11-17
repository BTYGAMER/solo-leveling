/* =========================================================
   MINIGAMES.JS — Reaction, Memory, Reading, Combat Timing
   These minigames award multipliers to XP:
     - 1.0x (normal)
     - 1.2x (good)
     - 1.4x (excellent)
========================================================= */


/* --------------------------------------------------------
   GLOBAL MINIGAME UI ELEMENTS
-------------------------------------------------------- */

let activeQuestId = null;

function openModal(id) {
    document.getElementById(id).classList.remove("hidden");
}

function closeModal(id) {
    document.getElementById(id).classList.add("hidden");
}



/* ========================================================
   1. REACTION TEST — “ATTACK!” Minigame
========================================================= */

function startReactionMinigame(questId) {
    activeQuestId = questId;

    const modal = `
    <div id="reactionModal" class="modal-backdrop">
        <div class="modal">
            <div class="modal-header">
                <div class="modal-title">REACTION TEST</div>
                <button class="btn-ghost small" onclick="closeReactionGame()">CLOSE</button>
            </div>
            <div class="modal-body">
                <p>When the SYSTEM flashes <strong>ATTACK!</strong>, click immediately.</p>
                <div id="reactionButtonBox" style="margin-top:12px;text-align:center;">
                    <button id="reactionBtn" class="btn" disabled>WAIT...</button>
                </div>
                <div id="reactionResult" style="margin-top:10px;font-size:0.8rem;"></div>
            </div>
        </div>
    </div>`;

    document.body.insertAdjacentHTML("beforeend", modal);

    const btn = document.getElementById("reactionBtn");
    const result = document.getElementById("reactionResult");

    let startTime = null;

    setTimeout(() => {
        btn.textContent = "ATTACK!";
        btn.disabled = false;
        startTime = performance.now();
    }, 800 + Math.random() * 1800);

    btn.onclick = () => {
        const delta = performance.now() - startTime;

        if (delta < 250) {
            result.textContent = `Excellent (${Math.round(delta)}ms) — 1.4x XP`;
            finalizeReactionGame(1.4);
        } else if (delta < 550) {
            result.textContent = `Good (${Math.round(delta)}ms) — 1.2x XP`;
            finalizeReactionGame(1.2);
        } else {
            result.textContent = `Slow (${Math.round(delta)}ms) — 1.0x XP`;
            finalizeReactionGame(1.0);
        }
    };
}

function finalizeReactionGame(multiplier) {
    setTimeout(() => {
        closeReactionGame();
        completeQuestWithMultiplier(activeQuestId, multiplier);
    }, 800);
}

function closeReactionGame() {
    const modal = document.getElementById("reactionModal");
    if (modal) modal.remove();
}



/* ========================================================
   2. MEMORY SEQUENCE MINI-GAME (SIMON STYLE)
========================================================= */

function startMemoryMinigame(questId) {
    activeQuestId = questId;

    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const sequence = Array.from({ length: 5 }, () =>
        chars[Math.floor(Math.random() * chars.length)]
    ).join("");

    const modal = `
    <div id="memoryModal" class="modal-backdrop">
        <div class="modal">
            <div class="modal-header">
                <div class="modal-title">MEMORY TEST</div>
                <button class="btn-ghost small" onclick="closeMemoryGame()">CLOSE</button>
            </div>
            <div class="modal-body">
                <p>Memorize the sequence below. It will disappear after 3 seconds.</p>
                <h2 id="memorySeq" style="letter-spacing:0.3em;text-align:center;margin-top:10px;color:var(--blue);">${sequence}</h2>
                <input id="memoryInput" class="input" placeholder="Enter sequence…" style="margin-top:12px;width:100%;">
                <button class="btn small" id="memorySubmit" style="margin-top:8px;width:100%;">SUBMIT</button>
                <div id="memoryFeedback" style="margin-top:8px;font-size:0.8rem;"></div>
            </div>
        </div>
    </div>`;

    document.body.insertAdjacentHTML("beforeend", modal);

    setTimeout(() => {
        document.getElementById("memorySeq").style.opacity = "0";
    }, 3000);

    document.getElementById("memorySubmit").onclick = () => {
        const val = document.getElementById("memoryInput").value.trim().toUpperCase();
        const fb = document.getElementById("memoryFeedback");

        if (val === sequence) {
            fb.textContent = "Correct! +40% XP";
            finalizeMemoryGame(1.4);
        } else {
            fb.textContent = "Incorrect — no bonus XP.";
            finalizeMemoryGame(1.0);
        }
    };
}

function finalizeMemoryGame(multiplier) {
    setTimeout(() => {
        closeMemoryGame();
        completeQuestWithMultiplier(activeQuestId, multiplier);
    }, 900);
}

function closeMemoryGame() {
    const modal = document.getElementById("memoryModal");
    if (modal) modal.remove();
}



/* ========================================================
   3. READING COMPREHENSION QUIZ
========================================================= */

function startReadingQuizMinigame(questId) {
    activeQuestId = questId;

    const passages = [
        {
            text: "Growth comes from deliberate struggle. Strength emerges not from comfort, but from effort.",
            answer: "effort"
        },
        {
            text: "A person who takes consistent action will always surpass someone relying on talent alone.",
            answer: "action"
        },
        {
            text: "To make meaningful progress, one must face challenges instead of avoiding them.",
            answer: "challenges"
        }
    ];

    const q = passages[Math.floor(Math.random() * passages.length)];

    const modal = `
    <div id="readingModal" class="modal-backdrop">
        <div class="modal">
            <div class="modal-header">
                <div class="modal-title">READING QUIZ</div>
                <button class="btn-ghost small" onclick="closeReadingGame()">CLOSE</button>
            </div>
            <div class="modal-body">
                <p style="margin-bottom:10px;">Read the passage:</p>
                <div style="padding:10px;background:rgba(255,255,255,0.05);border-radius:8px;">
                    ${q.text}
                </div>
                <p style="margin-top:12px;">What is the keyword that represents the main idea?</p>
                <input id="readingAnswer" class="input" placeholder="Enter keyword…" style="width:100%;margin-top:8px;">
                <button class="btn small" id="readingSubmit" style="margin-top:8px;width:100%;">SUBMIT</button>
                <div id="readingFeedback" style="margin-top:8px;font-size:0.8rem;"></div>
            </div>
        </div>
    </div>`;

    document.body.insertAdjacentHTML("beforeend", modal);

    document.getElementById("readingSubmit").onclick = () => {
        const val = document.getElementById("readingAnswer").value.trim().toLowerCase();
        const fb = document.getElementById("readingFeedback");

        if (val === q.answer) {
            fb.textContent = "Correct! +20% XP";
            finalizeReadingGame(1.2);
        } else {
            fb.textContent = "Incorrect — no bonus XP.";
            finalizeReadingGame(1.0);
        }
    };
}

function finalizeReadingGame(multiplier) {
    setTimeout(() => {
        closeReadingGame();
        completeQuestWithMultiplier(activeQuestId, multiplier);
    }, 900);
}

function closeReadingGame() {
    const modal = document.getElementById("readingModal");
    if (modal) modal.remove();
}



/* ========================================================
   4. COMBAT TIMING BAR MINI-GAME
========================================================= */

function startCombatTimingGame(questId) {
    activeQuestId = questId;

    const modal = `
    <div id="combatModal" class="modal-backdrop">
        <div class="modal">
            <div class="modal-header">
                <div class="modal-title">COMBAT TIMING</div>
                <button class="btn-ghost small" onclick="closeCombatGame()">CLOSE</button>
            </div>
            <div class="modal-body">
                <p>Hit the button when the marker is in the <strong>green</strong> zone.</p>
                <div style="position:relative;height:18px;background:#222;margin-top:14px;border-radius:8px;">
                    <div id="combatGreen" style="position:absolute;left:40%;width:20%;height:100%;background:#6cff87;border-radius:8px;"></div>
                    <div id="combatMarker" style="position:absolute;left:0;width:6px;height:100%;background:#00eaff;border-radius:4px;box-shadow:0 0 8px #00eaff;"></div>
                </div>
                <button id="combatStopBtn" class="btn small" style="margin-top:14px;width:100%;">STOP</button>
                <div id="combatFeedback" style="margin-top:8px;font-size:0.8rem;"></div>
            </div>
        </div>
    </div>`;

    document.body.insertAdjacentHTML("beforeend", modal);

    const marker = document.getElementById("combatMarker");
    const stopBtn = document.getElementById("combatStopBtn");
    const fb = document.getElementById("combatFeedback");

    let pos = 0;
    let dir = 1;
    let interval = setInterval(() => {
        pos += dir * 3;
        if (pos >= 94 || pos <= 0) dir *= -1;
        marker.style.left = pos + "%";
    }, 16);

    stopBtn.onclick = () => {
        clearInterval(interval);

        if (pos >= 40 && pos <= 60) {
            fb.textContent = "Perfect Timing! +40% XP";
            finalizeCombatGame(1.4);
        } else if (pos >= 30 && pos <= 70) {
            fb.textContent = "Good Timing! +20% XP";
            finalizeCombatGame(1.2);
        } else {
            fb.textContent = "Missed — 1.0x XP.";
            finalizeCombatGame(1.0);
        }
    };
}

function finalizeCombatGame(multiplier) {
    setTimeout(() => {
        closeCombatGame();
        completeQuestWithMultiplier(activeQuestId, multiplier);
    }, 900);
}

function closeCombatGame() {
    const modal = document.getElementById("combatModal");
    if (modal) modal.remove();
}


console.log("%c[MINIGAMES] Loaded", "color:#ffd86b;font-weight:bold;");
