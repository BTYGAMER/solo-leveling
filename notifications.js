/* =========================================================
   NOTIFICATIONS.JS — SYSTEM POPUPS & ANIME UI EFFECTS
   Provides:
   - triggerSystemMessage(title, html)
   - boot warnings (called in script.js)
   - animated Solo-Leveling popup windows
========================================================= */


/* -------------------------------------------
   CREATE SYSTEM NOTIFICATION (internal)
------------------------------------------- */

function createSystemPopup(title, html) {
    // Remove existing popup if present
    const old = document.getElementById("sl-system-popup");
    if (old) old.remove();

    // Construct popup element
    const wrapper = document.createElement("div");
    wrapper.id = "sl-system-popup";
    wrapper.style.position = "fixed";
    wrapper.style.top = "0";
    wrapper.style.left = "0";
    wrapper.style.width = "100%";
    wrapper.style.height = "100%";
    wrapper.style.display = "flex";
    wrapper.style.alignItems = "center";
    wrapper.style.justifyContent = "center";
    wrapper.style.zIndex = "99999";
    wrapper.style.background = "rgba(0,0,0,0.85)";
    wrapper.style.backdropFilter = "blur(6px)";
    wrapper.style.animation = "fadeIn 0.35s ease-out";

    wrapper.innerHTML = `
        <div style="
            width: min(420px, 90%);
            background: linear-gradient(145deg, rgba(6,12,26,0.92), rgba(3,4,14,0.96));
            border: 1px solid rgba(0,229,255,0.6);
            padding: 16px 18px;
            border-radius: 18px;
            box-shadow:
                0 0 30px rgba(0,229,255,0.6),
                0 0 60px rgba(100,60,255,0.5);
            position: relative;
            animation: popupScale 0.25s ease-out;
        ">

            <div style="display:flex;justify-content:space-between;align-items:center;">
                <div style="
                    letter-spacing:0.26em;
                    text-transform:uppercase;
                    font-size:0.8rem;
                    color:var(--blue);
                ">
                    ${title}
                </div>

                <button id="sl-popup-close" style="
                    background:transparent;
                    border:1px solid rgba(0,229,255,0.3);
                    padding:3px 8px;
                    border-radius:8px;
                    color:var(--text-muted);
                    cursor:pointer;
                ">Close</button>
            </div>

            <div style="margin-top:12px;font-size:0.82rem;color:var(--text-main);">
                ${html}
            </div>

            <div style="display:flex;justify-content:flex-end;margin-top:16px;">
                <button id="sl-popup-ok" class="btn small">OK</button>
            </div>
        </div>
    `;

    document.body.appendChild(wrapper);

    // Close handlers
    document.getElementById("sl-popup-close").onclick = () => wrapper.remove();
    document.getElementById("sl-popup-ok").onclick = () => wrapper.remove();
}


/* -------------------------------------------
   PUBLIC — Trigger System Message
------------------------------------------- */

function triggerSystemMessage(title, html) {
    createSystemPopup(title.toUpperCase(), html);
}


/* -------------------------------------------
   BOOT WARNING (Triggered in script.js)
------------------------------------------- */

function showBootNotifications() {
    const now = Date.now();

    // Look for recently failed quests (<24h old)
    const failedRecently = state.quests.filter(q =>
        q.status === "failed" && (now - q.createdAt) < (24 * 60 * 60 * 1000)
    );

    if (failedRecently.length === 0) return;

    const count = failedRecently.length;

    const html = `
        <p>You failed <strong>${count}</strong> quest(s) yesterday.</p>
        <p style="margin-top:4px;">Penalty quests have been assigned.</p>
        <p style="margin-top:6px;color:#ff7777;">Do not repeat this failure.</p>
    `;

    triggerSystemMessage("SYSTEM WARNING", html);
}


/* -------------------------------------------
   WARNING FLASH (used for fails)
------------------------------------------- */

function flashWarningScreen() {
    const flash = document.createElement("div");
    flash.style.position = "fixed";
    flash.style.inset = "0";
    flash.style.background = "rgba(255,0,0,0.15)";
    flash.style.zIndex = "99999";
    flash.style.pointerEvents = "none";
    flash.style.animation = "warningFlash 0.6s ease-out";

    document.body.appendChild(flash);

    flash.addEventListener("animationend", () => flash.remove());
}


/* -------------------------------------------
   CSS Animations (Injected Dynamically)
------------------------------------------- */

const style = document.createElement("style");
style.innerHTML = `
@keyframes fadeIn {
  from { opacity: 0; }
  to   { opacity: 1; }
}

@keyframes popupScale {
  from { transform: scale(0.8); }
  to   { transform: scale(1); }
}

@keyframes warningFlash {
  0%   { opacity: 0; }
  30%  { opacity: 1; }
  100% { opacity: 0; }
}
`;
document.head.appendChild(style);


console.log("%c[NOTIFICATIONS] Loaded", "color:#84c8ff;font-weight:bold;");
