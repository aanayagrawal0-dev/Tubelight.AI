/* ──────────────────────────────────────────────────────────────────────────
<<<<<<< HEAD
   Tubelight — Frontend Application Logic
   Flow: login.html → Dashboard → (course / lesson / topic) → Quiz → Results
   Single light theme. All icons are SVG (sprite in index.html). No emoji.
   ────────────────────────────────────────────────────────────────────────── */

const API = window.TUBELIGHT_API_BASE || "http://localhost:8000/api";
=======
   Peblo AI — Frontend Application Logic
   Handles: Upload → Generate → Quiz → Results flow
   ────────────────────────────────────────────────────────────────────────── */

const API = "http://localhost:8000/api";
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093

// ── State ─────────────────────────────────────────────────────────────────
const state = {
    currentView: "dashboard",
    sourceId: null,
    sourceInfo: null,
    questions: [],
    quizQuestions: [],
    currentQuestionIdx: 0,
    studentId: null,
    studentName: "",
    selectedAnswer: null,
    hintUsed: false,
<<<<<<< HEAD
=======
    // Stats
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    correct: 0,
    wrong: 0,
    hintsUsed: 0,
    masteryLevel: "medium",
<<<<<<< HEAD
    voiceTutorMode: false,
    recognition: null,
    isListening: false,
};

// Reference an SVG sprite symbol from JS-generated markup.
function svgIcon(name, cls) {
    return `<svg class="ic ${cls || ""}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${name}"/></svg>`;
}

// ── Init ──────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
    if (!guardSession()) return;      // redirects to login.html when no session

    loadUser();
    initSidebar();
    initGhostButtons();
    initLogout();

    buildAvatarStacks();
    initDashboard();

    initDropZone();
    initUploadForm();
    initQuickStartForm();
    initGenerateBtn();
    initFetchQuizBtn();
    initHintBtn();
    initReadAloudBtn();
    initVoiceTutorToggle();
    initVoiceAnswerBtn();
    initSubmitAnswer();
    initNextBtn();
    initRestartBtn();
});

// ── Session ────────────────────────────────────────────────────────────────
function guardSession() {
    const id = localStorage.getItem("tubelight_student_id");
    if (!id) {
        window.location.replace("login.html");
        return false;
    }
    state.studentId = parseInt(id, 10);
    state.studentName = localStorage.getItem("tubelight_student_name") || "Learner";
    return true;
}

function loadUser() {
    const nameEl = document.getElementById("user-name");
    const handleEl = document.getElementById("user-handle");
    const handle = localStorage.getItem("tubelight_student_handle")
        || "@" + state.studentName.toLowerCase().replace(/\s+/g, "_");
    if (nameEl) nameEl.textContent = state.studentName;
    if (handleEl) handleEl.textContent = handle;

    // Best-effort refresh of the display name from the backend; ignore failures.
    fetch(`${API}/students/${state.studentId}/dashboard`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
            if (d && d.student_name) {
                state.studentName = d.student_name;
                if (nameEl) nameEl.textContent = d.student_name;
            }
        })
        .catch(() => {});
}

function initLogout() {
    const btn = document.getElementById("btn-logout");
    if (!btn) return;
    btn.addEventListener("click", () => {
        localStorage.removeItem("tubelight_student_id");
        localStorage.removeItem("tubelight_student_name");
        localStorage.removeItem("tubelight_student_handle");
        window.location.href = "login.html";
    });
}

function initGhostButtons() {
    ["nav-headphones", "nav-settings"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener("click", () => showToast("This section is coming soon.", "info"));
    });
}

// ── Accessibility helpers ────────────────────────────────────────────────
function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function announce(message) {
    const region = document.getElementById("sr-announcer");
    if (!region) return;
    region.textContent = "";
    setTimeout(() => { region.textContent = message; }, 50);
}

function showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    if (!container) { announce(message); return; }

    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.setAttribute("role", type === "error" ? "alert" : "status");
    toast.innerHTML = `<span>${escapeHtml(message)}</span>
        <button class="toast-close" aria-label="Dismiss notification">${svgIcon("x")}</button>`;
    toast.querySelector(".toast-close").addEventListener("click", () => toast.remove());
    container.appendChild(toast);
    announce(message);
    setTimeout(() => toast.remove(), 6000);
}

function speak(text) {
    if (!("speechSynthesis" in window) || !text) {
        showToast("Read Aloud isn't supported in this browser.", "error");
        return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
}

function buildSpokenQuestionText(q) {
    let toSpeak = q.question;
    if (q.options && q.options.length) {
        const letters = ["A", "B", "C", "D"];
        toSpeak += ". Options: " + q.options.map((o, i) => `${letters[i]}, ${o}`).join(". ");
    }
    return toSpeak;
}

function initReadAloudBtn() {
    const btn = document.getElementById("btn-read-aloud");
    if (!btn) return;
    btn.addEventListener("click", () => {
        const q = state.quizQuestions[state.currentQuestionIdx];
        if (!q) return;
        if (window.speechSynthesis.speaking) {
            window.speechSynthesis.cancel();
            btn.classList.remove("speaking");
            return;
        }
        btn.classList.add("speaking");
        const utterance = new SpeechSynthesisUtterance(buildSpokenQuestionText(q));
        utterance.rate = 0.95;
        utterance.onend = () => btn.classList.remove("speaking");
        utterance.onerror = () => btn.classList.remove("speaking");
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
    });
}

// ── Voice Tutor Mode ──────────────────────────────────────────────────────
function initVoiceTutorToggle() {
    const checkbox = document.getElementById("voice-tutor-checkbox");
    if (!checkbox) return;
    checkbox.addEventListener("change", () => {
        state.voiceTutorMode = checkbox.checked;
        const micBtn = document.getElementById("btn-voice-answer");
        if (micBtn) micBtn.style.display = state.voiceTutorMode ? "inline-flex" : "none";
        if (!state.voiceTutorMode) stopListening();
    });
}

function getSpeechRecognition() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    const recognition = new SR();
    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 3;
    return recognition;
}

function matchSpokenToOption(transcript, options) {
    if (!options || !options.length) return null;
    const clean = transcript.trim().toLowerCase().replace(/[^\w\s]/g, "");
    const letters = ["a", "b", "c", "d"];
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length <= 3) {
        for (let i = 0; i < letters.length && i < options.length; i++) {
            if (words.includes(letters[i])) return options[i];
        }
    }
    let best = null;
    let bestScore = 0;
    for (const opt of options) {
        const optClean = opt.toLowerCase().replace(/[^\w\s]/g, "");
        if (clean === optClean) return opt;
        if (clean.includes(optClean) || optClean.includes(clean)) {
            const score = Math.min(clean.length, optClean.length);
            if (score > bestScore) { bestScore = score; best = opt; }
        }
    }
    return best;
}

function initVoiceAnswerBtn() {
    const btn = document.getElementById("btn-voice-answer");
    if (!btn) return;
    btn.addEventListener("click", () => {
        if (state.isListening) stopListening();
        else startListening();
    });
}

function startListening() {
    const recognition = getSpeechRecognition();
    if (!recognition) {
        showToast("Voice answering isn't supported in this browser — try Chrome, or answer manually.", "error");
        return;
    }
    const btn = document.getElementById("btn-voice-answer");
    const label = document.getElementById("btn-voice-answer-label");
    const transcriptEl = document.getElementById("voice-transcript");

    state.recognition = recognition;
    state.isListening = true;
    if (btn) btn.classList.add("listening");
    if (label) label.textContent = "Listening… tap to stop";
    if (transcriptEl) { transcriptEl.style.display = "block"; transcriptEl.textContent = "Listening…"; }

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        if (transcriptEl) transcriptEl.textContent = `Heard: "${transcript}"`;
        handleVoiceAnswer(transcript);
    };
    recognition.onerror = () => {
        showToast("Couldn't hear that clearly — try again or answer manually.", "error");
        stopListening();
    };
    recognition.onend = () => stopListening();

    try { recognition.start(); } catch (e) { stopListening(); }
}

function stopListening() {
    if (state.recognition) {
        try { state.recognition.stop(); } catch (e) { /* already stopped */ }
    }
    state.isListening = false;
    const btn = document.getElementById("btn-voice-answer");
    const label = document.getElementById("btn-voice-answer-label");
    if (btn) btn.classList.remove("listening");
    if (label) label.textContent = "Answer by voice";
}

function handleVoiceAnswer(transcript) {
    const q = state.quizQuestions[state.currentQuestionIdx];
    if (!q) return;
    if (q.type === "Fill-in-the-blank") {
        const cleaned = transcript.trim().replace(/[.,!?;:]+$/, "").trim();
        const input = document.getElementById("fill-answer");
        input.value = cleaned;
        document.getElementById("btn-submit-answer").disabled = false;
        setTimeout(() => submitCurrentAnswer(), 700);
        return;
    }
    const matched = matchSpokenToOption(transcript, q.options);
    if (!matched) {
        showToast(`Didn't catch a matching option in "${transcript}" — try again or tap an option.`, "error");
        return;
    }
    const optionsGrid = document.getElementById("options-grid");
    optionsGrid.querySelectorAll(".option-btn").forEach((b) => {
        b.classList.toggle("selected", b.dataset.value === matched);
    });
    state.selectedAnswer = matched;
    document.getElementById("btn-submit-answer").disabled = false;
    setTimeout(() => submitCurrentAnswer(), 700);
}

async function speakTutorExplanation(questionId, selectedAnswer, fallbackText) {
    try {
        const resp = await fetch(`${API}/tutor-explain`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question_id: questionId, selected_answer: selectedAnswer }),
        });
        const data = resp.ok ? await resp.json() : null;
        speak(data && data.explanation ? data.explanation : fallbackText);
    } catch (e) {
        speak(fallbackText);
    }
}

// ── Navigation ─────────────────────────────────────────────────────────────
function initSidebar() {
    document.querySelectorAll(".sidebar-btn[data-view]").forEach((btn) => {
        btn.addEventListener("click", () => showView(btn.dataset.view));
=======
    // Charts
    chartMastery: null,
    chartSubject: null
};

// ── Init ──────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", async () => {
    initParticles();
    initSidebar();
    initDropZone();
    initUploadForm();
    initGenerateBtn();
    initFetchQuizBtn();
    initStudentEntry();
    initHintBtn();
    initSubmitAnswer();
    initNextBtn();
    initRestartBtn();

    // Check for persistent session
    await checkPersistentSession();
});

// ── Persistent Session ────────────────────────────────────────────────────
async function checkPersistentSession() {
    const storedId = localStorage.getItem("peblo_student_id");
    if (!storedId) return;

    try {
        const resp = await fetch(`${API}/students/${storedId}/dashboard`);
        if (!resp.ok) {
            // Invalid or deleted session
            localStorage.removeItem("peblo_student_id");
            return;
        }

        const data = await resp.json();
        state.studentId = parseInt(storedId);
        state.studentName = data.student_name;

        // Show Welcome panel
        document.getElementById("student-login-ui").style.display = "none";
        const welcomeUi = document.getElementById("welcome-back-ui");
        if (welcomeUi) {
            welcomeUi.style.display = "block";
            
            // Map mastery records
            let masteryStr = "No topics mastered yet.";
            if (data.masteries && data.masteries.length > 0) {
                masteryStr = data.masteries.map(m => 
                    `<span class="mastery-badge">${m.subject}: ${m.topic} (${m.level})</span>`
                ).join(" ");
            }

            welcomeUi.innerHTML = `
                <div class="welcome-header">
                    <h3>Welcome back, ${escapeHtml(data.student_name)}! 👋</h3>
                    <p>Accuracy: <strong>${data.accuracy_pct}%</strong> (${data.total_questions_attempted} attempts)</p>
                </div>
                <div class="welcome-mastery">
                    <p class="section-title">Active Mastery:</p>
                    <div class="mastery-list">${masteryStr}</div>
                </div>
                
                <!-- Chart.js Containers -->
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 24px;">
                    <div style="background: rgba(0,0,0,0.2); padding: 16px; border-radius: var(--radius-md);">
                        <canvas id="chartMastery"></canvas>
                    </div>
                    <div style="background: rgba(0,0,0,0.2); padding: 16px; border-radius: var(--radius-md);">
                        <canvas id="chartSubject"></canvas>
                    </div>
                </div>

                <div style="margin-top: 24px; display: flex; gap: 12px;">
                    <button class="btn-primary" id="btn-goto-study" style="flex:1;">Go to Study Center →</button>
                    <button class="btn-primary" id="btn-logout" style="flex:1; background: rgba(255,255,255,0.1); color: var(--text-primary);">Logout</button>
                </div>
            `;
            
            document.getElementById("btn-logout").addEventListener("click", () => {
                localStorage.removeItem("peblo_student_id");
                window.location.reload();
            });

            document.getElementById("btn-goto-study").addEventListener("click", () => {
                showView("study");
            });

            // Initialize Dashboard Charts
            initDashboardCharts(data.masteries);
        }

        showView("dashboard");
    } catch (e) {
        console.warn("Error checking session:", e);
        showView("dashboard");
    }
}

function initDashboardCharts(masteries) {
    if (!masteries || masteries.length === 0) return;

    // Simulate Mastery Trend Data (Levels over time mockup)
    // The backend provides current level, so we extrapolate a trend line ending at current level
    const masteryCtx = document.getElementById('chartMastery');
    if (masteryCtx) {
        if (state.chartMastery) state.chartMastery.destroy();
        
        // Mock historical data leading up to current level
        const historyData = [1, 1, 2, 2, 3]; // 1=Easy, 2=Medium, 3=Hard
        
        state.chartMastery = new Chart(masteryCtx, {
            type: 'line',
            data: {
                labels: ['Wk1', 'Wk2', 'Wk3', 'Wk4', 'Current'],
                datasets: [{
                    label: 'Mastery Trend',
                    data: historyData,
                    borderColor: '#FFC107',
                    backgroundColor: 'rgba(255, 193, 7, 0.2)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: false },
                    title: { display: true, text: 'Overall Mastery Growth', color: '#f8fafc' }
                },
                scales: {
                    y: { 
                        beginAtZero: true, 
                        max: 3, 
                        ticks: { stepSize: 1, callback: (v) => v===1?'Easy':(v===2?'Medium':(v===3?'Hard':'')), color: '#cbd5e1' },
                        grid: { color: 'rgba(255,255,255,0.1)' }
                    },
                    x: { ticks: { color: '#cbd5e1' }, grid: { display: false } }
                }
            }
        });
    }

    // Chart Subject Performance (Radar)
    const subjectCtx = document.getElementById('chartSubject');
    if (subjectCtx) {
        if (state.chartSubject) state.chartSubject.destroy();

        // Group masteries by subject to get average levels
        const subjectMap = {};
        masteries.forEach(m => {
            if (!subjectMap[m.subject]) subjectMap[m.subject] = { sum: 0, count: 0 };
            const val = m.level === 'hard' ? 3 : (m.level === 'medium' ? 2 : 1);
            subjectMap[m.subject].sum += val;
            subjectMap[m.subject].count++;
        });
        
        const labels = Object.keys(subjectMap);
        const data = labels.map(l => subjectMap[l].sum / subjectMap[l].count);

        state.chartSubject = new Chart(subjectCtx, {
            type: 'radar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Subject Proficiency',
                    data: data,
                    borderColor: '#F59E0B',
                    backgroundColor: 'rgba(245, 158, 11, 0.4)',
                    pointBackgroundColor: '#F59E0B',
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: false },
                    title: { display: true, text: 'Subject Proficiency', color: '#f8fafc' }
                },
                scales: {
                    r: {
                        beginAtZero: true,
                        max: 3,
                        ticks: { display: false },
                        pointLabels: { color: '#cbd5e1', font: { size: 12 } },
                        grid: { color: 'rgba(255,255,255,0.1)' },
                        angleLines: { color: 'rgba(255,255,255,0.1)' }
                    }
                }
            }
        });
    }
}

// ── Background Particles ──────────────────────────────────────────────────
function initParticles() {
    const container = document.getElementById("particles");
    const colors = ["#6366f1", "#8b5cf6", "#a78bfa", "#10b981", "#f59e0b"];
    for (let i = 0; i < 30; i++) {
        const p = document.createElement("div");
        p.className = "particle";
        const size = Math.random() * 6 + 2;
        p.style.width = size + "px";
        p.style.height = size + "px";
        p.style.left = Math.random() * 100 + "%";
        p.style.background = colors[Math.floor(Math.random() * colors.length)];
        p.style.animationDuration = Math.random() * 20 + 15 + "s";
        p.style.animationDelay = Math.random() * 10 + "s";
        container.appendChild(p);
    }
}

// ── Navigation (Sidebar Views) ────────────────────────────────────────────
function initSidebar() {
    document.querySelectorAll(".sidebar-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const view = btn.dataset.view;
            showView(view);
        });
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    });
}

function showView(viewName) {
<<<<<<< HEAD
    if (!viewName) return;
    state.currentView = viewName;

    document.querySelectorAll(".sidebar-btn[data-view]").forEach((btn) => {
        const isActive = btn.dataset.view === viewName;
        btn.classList.toggle("active", isActive);
        if (isActive) btn.setAttribute("aria-current", "page");
        else btn.removeAttribute("aria-current");
    });

    document.querySelectorAll(".view-panel").forEach((panel) => {
        panel.classList.toggle("active", panel.id === `view-${viewName}`);
    });

    const main = document.getElementById("main-content");
    if (main) main.scrollTo({ top: 0, behavior: "smooth" });
}

// ── Dashboard ──────────────────────────────────────────────────────────────
function buildAvatarStacks() {
    const palette = ["#f0b429", "#8b5cf6", "#3aa0e0", "#e0607e", "#2fb08a", "#f5822a"];
    document.querySelectorAll(".ava-stack").forEach((stack) => {
        const count = parseInt(stack.dataset.count || "3", 10);
        const extra = stack.dataset.extra;
        let html = "";
        for (let i = 0; i < count; i++) {
            html += `<span class="ava" style="background:${palette[i % palette.length]}">${svgIcon("user", "ic-fill")}</span>`;
        }
        if (extra) html += `<span class="ava-more">+${extra}</span>`;
        stack.innerHTML = html;
    });

    // Teacher initials avatars
    document.querySelectorAll(".ava[data-initials]").forEach((a) => {
        a.textContent = a.dataset.initials;
        if (a.dataset.color) a.style.background = a.dataset.color;
    });
}

function initDashboard() {
    // Course card "Continue" buttons + promo → start a quiz on that topic
    document.querySelectorAll(".course-card").forEach((card) => {
        const btn = card.querySelector(".btn-continue");
        if (btn) btn.addEventListener("click", () => startTopicQuiz(card.dataset));
    });

    document.querySelectorAll(".lesson-row").forEach((row) => {
        row.addEventListener("click", () => startTopicQuiz(row.dataset));
    });

    const promo = document.getElementById("promo-btn");
    if (promo) promo.addEventListener("click", () => startTopicQuiz(promo.closest(".promo-card").dataset));

    // Bookmark toggles
    document.querySelectorAll(".bookmark-btn").forEach((b) => {
        b.addEventListener("click", (e) => {
            e.stopPropagation();
            const saved = b.classList.toggle("is-saved");
            b.setAttribute("aria-pressed", saved ? "true" : "false");
        });
    });

    // Filter pills
    document.querySelectorAll(".filter-pills .pill").forEach((pill) => {
        pill.addEventListener("click", () => {
            document.querySelectorAll(".filter-pills .pill").forEach((p) => p.classList.remove("active"));
            pill.classList.add("active");
            const filter = pill.dataset.filter;
            document.querySelectorAll(".course-card").forEach((card) => {
                card.style.display = (filter === "all" || card.dataset.category === filter) ? "" : "none";
            });
        });
    });

    // Search — filters course cards + lesson rows by text
    const search = document.getElementById("global-search");
    if (search) {
        const run = () => {
            const q = search.value.trim().toLowerCase();
            document.querySelectorAll(".course-card").forEach((card) => {
                const hit = card.textContent.toLowerCase().includes(q);
                card.style.display = hit ? "" : "none";
            });
            document.querySelectorAll(".lesson-row").forEach((row) => {
                const hit = row.textContent.toLowerCase().includes(q);
                row.style.display = hit ? "" : "none";
            });
        };
        search.addEventListener("input", run);
        const sbtn = document.getElementById("search-btn");
        if (sbtn) sbtn.addEventListener("click", run);
    }

    const viewAll = document.getElementById("view-all-lessons");
    if (viewAll) viewAll.addEventListener("click", () => showView("quiz"));
}

// Generate a quiz for a topic, then drop straight into it.
async function startTopicQuiz(data) {
    if (!state.studentId) { showToast("Please log in first.", "error"); return; }
    const subject = data.subject;
    const topic = data.topic;
    const grade = data.grade || "Beginner";
    if (!subject || !topic) { showView("quiz"); return; }

    showToast(`Preparing your ${topic} quiz…`, "info");
    try {
        const resp = await fetch(`${API}/quick-generate`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ subject, grade_level: grade, topic, curriculum: null }),
        });
        if (!resp.ok) {
            const err = await resp.json();
            throw new Error(err.detail || "Couldn't generate a quiz for that topic.");
        }
        const info = await resp.json();
        state.sourceId = info.id;
        state.sourceInfo = info;
        showView("quiz");
        await startQuizFlow();
    } catch (err) {
        showView("quiz");
        showToast("Error: " + err.message, "error");
    }
=======
    state.currentView = viewName;
    
    // Update sidebar buttons
    document.querySelectorAll(".sidebar-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.view === viewName);
    });

    // Update panels
    document.querySelectorAll(".view-panel").forEach((panel) => {
        if (panel.id === `view-${viewName}`) {
            panel.classList.add("active");
        } else {
            panel.classList.remove("active");
        }
    });
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
}

// ── Drop Zone ─────────────────────────────────────────────────────────────
function initDropZone() {
    const zone = document.getElementById("drop-zone");
    const input = document.getElementById("file-input");
    const preview = document.getElementById("file-preview");
    const nameDisplay = document.getElementById("file-name");
    const removeBtn = document.getElementById("btn-remove");
<<<<<<< HEAD
    if (!zone) return;

    zone.addEventListener("click", () => input.click());
    zone.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); }
    });
    zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("drag-over"); });
    zone.addEventListener("dragleave", () => zone.classList.remove("drag-over"));
=======

    zone.addEventListener("click", () => input.click());

    zone.addEventListener("dragover", (e) => {
        e.preventDefault();
        zone.classList.add("drag-over");
    });

    zone.addEventListener("dragleave", () => zone.classList.remove("drag-over"));

>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    zone.addEventListener("drop", (e) => {
        e.preventDefault();
        zone.classList.remove("drag-over");
        if (e.dataTransfer.files.length) {
            input.files = e.dataTransfer.files;
            showFilePreview(e.dataTransfer.files[0]);
        }
    });
<<<<<<< HEAD
    input.addEventListener("change", () => { if (input.files.length) showFilePreview(input.files[0]); });
=======

    input.addEventListener("change", () => {
        if (input.files.length) showFilePreview(input.files[0]);
    });

>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    removeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        input.value = "";
        preview.style.display = "none";
    });

    function showFilePreview(file) {
        nameDisplay.textContent = file.name;
        preview.style.display = "flex";
    }
}

<<<<<<< HEAD
// ── Quick Start (custom topic, from the Quiz Hub) ──────────────────────────
function initQuickStartForm() {
    const form = document.getElementById("quick-start-form");
    if (!form) return;
    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!state.studentId) { showToast("Please log in first.", "error"); return; }

        const subject = document.getElementById("qs-subject").value.trim();
        const grade_level = document.getElementById("qs-grade").value.trim();
        const topic = document.getElementById("qs-topic").value.trim();
        const curriculumEl = document.getElementById("qs-curriculum");
        const curriculum = curriculumEl ? curriculumEl.value.trim() : "";
        if (!subject || !grade_level || !topic) return;

        const btn = document.getElementById("btn-quick-start");
        setLoading(btn, true);
        try {
            const resp = await fetch(`${API}/quick-generate`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ subject, grade_level, topic, curriculum: curriculum || null }),
            });
            if (!resp.ok) {
                const err = await resp.json();
                throw new Error(err.detail || "Couldn't generate a quiz for that topic.");
            }
            const data = await resp.json();
            state.sourceId = data.id;
            state.sourceInfo = data;
            await startQuizFlow();
        } catch (err) {
            showToast("Error: " + err.message, "error");
        } finally {
            setLoading(btn, false);
        }
    });
}

// ── Upload (PDF) ───────────────────────────────────────────────────────────
function initUploadForm() {
    const form = document.getElementById("upload-form");
    if (!form) return;
    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fileInput = document.getElementById("file-input");
        if (!fileInput.files.length) { showToast("Please select a PDF file.", "error"); return; }
=======
// ── Upload Form ───────────────────────────────────────────────────────────
function initUploadForm() {
    const form = document.getElementById("upload-form");
    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fileInput = document.getElementById("file-input");
        if (!fileInput.files.length) {
            alert("Please select a PDF file.");
            return;
        }
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093

        const btn = document.getElementById("btn-upload");
        setLoading(btn, true);

        const formData = new FormData();
        formData.append("file", fileInput.files[0]);
        formData.append("subject", document.getElementById("subject").value);
        formData.append("grade_level", document.getElementById("grade").value);
        formData.append("topic", document.getElementById("topic").value);

        try {
            const resp = await fetch(`${API}/upload-pdf`, { method: "POST", body: formData });
            if (!resp.ok) {
                const err = await resp.json();
                throw new Error(err.detail || "Upload failed");
            }
            const data = await resp.json();
            state.sourceId = data.id;
            state.sourceInfo = data;

<<<<<<< HEAD
            const result = document.getElementById("upload-result");
            result.style.display = "block";
            result.innerHTML = `
                <div class="result-title">${svgIcon("check")} Upload successful</div>
                <p>${escapeHtml(data.filename)} — ${data.chunk_count} chunks from ${data.total_pages} pages</p>`;

            document.getElementById("generate-section").style.display = "block";
            updateSourceInfo(data);
            document.getElementById("btn-upload").style.display = "none";
            document.getElementById("generate-section").scrollIntoView({ behavior: "smooth" });
        } catch (err) {
            showToast("Error: " + err.message, "error");
=======
            // Show result
            const result = document.getElementById("upload-result");
            result.style.display = "block";
            result.innerHTML = `
                <div class="result-title">✅ Upload Successful!</div>
                <p>${data.filename} — ${data.chunk_count} chunks from ${data.total_pages} pages</p>
            `;

            // Expand Generate Section inside the Study Center
            document.getElementById("generate-section").style.display = "block";
            document.getElementById("btn-upload").style.display = "none"; // Hide upload button after success

            // Auto-scroll to generate section
            document.getElementById("generate-section").scrollIntoView({ behavior: 'smooth' });
        } catch (err) {
            alert("Error: " + err.message);
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
        } finally {
            setLoading(btn, false);
        }
    });
}

function updateSourceInfo(data) {
    const el = document.getElementById("source-info");
<<<<<<< HEAD
    if (!el) return;
    el.innerHTML = `
        <div class="info-row"><span class="info-label">File</span><span class="info-value">${escapeHtml(data.filename || "")}</span></div>
        <div class="info-row"><span class="info-label">Subject</span><span class="info-value">${escapeHtml(data.subject || "")}</span></div>
        <div class="info-row"><span class="info-label">Grade</span><span class="info-value">${escapeHtml(data.grade_level || "")}</span></div>
        <div class="info-row"><span class="info-label">Topic</span><span class="info-value">${escapeHtml(data.topic || "")}</span></div>
        <div class="info-row"><span class="info-label">Chunks</span><span class="info-value">${data.chunk_count || 0}</span></div>`;
=======
    el.innerHTML = `
        <div class="info-row"><span class="info-label">File</span><span class="info-value">${data.filename}</span></div>
        <div class="info-row"><span class="info-label">Subject</span><span class="info-value">${data.subject}</span></div>
        <div class="info-row"><span class="info-label">Grade</span><span class="info-value">${data.grade_level}</span></div>
        <div class="info-row"><span class="info-label">Topic</span><span class="info-value">${data.topic}</span></div>
        <div class="info-row"><span class="info-label">Chunks</span><span class="info-value">${data.chunk_count}</span></div>
    `;
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
}

// ── Generate ──────────────────────────────────────────────────────────────
function initGenerateBtn() {
    const btn = document.getElementById("btn-generate");
<<<<<<< HEAD
    if (!btn) return;
    btn.addEventListener("click", async () => {
        if (!state.sourceId) { showToast("Please upload a PDF first.", "error"); return; }
        setLoading(btn, true);
=======
    btn.addEventListener("click", async () => {
        if (!state.sourceId) {
            alert("Please upload a PDF first.");
            return;
        }

        setLoading(btn, true);

>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
        try {
            const resp = await fetch(`${API}/generate-questions/${state.sourceId}`, { method: "POST" });
            if (!resp.ok) {
                const err = await resp.json();
                throw new Error(err.detail || "Generation failed");
            }
            const questions = await resp.json();
            state.questions = questions;
            renderQuestionsPreview(questions);
            document.getElementById("gen-actions").style.display = "block";
        } catch (err) {
<<<<<<< HEAD
            showToast("Error: " + err.message, "error");
=======
            alert("Error: " + err.message);
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
        } finally {
            setLoading(btn, false);
        }
    });
}

function renderQuestionsPreview(questions) {
    const container = document.getElementById("questions-preview");
    container.innerHTML = questions
<<<<<<< HEAD
        .map((q, i) => `
        <div class="q-preview-card" style="animation-delay:${i * 0.08}s;">
            <div class="q-preview-header">
                <span class="q-preview-type">${escapeHtml(q.type)}</span>
                <span class="q-preview-diff">${escapeHtml(q.difficulty)}</span>
            </div>
            <p class="q-preview-text">${escapeHtml(q.question)}</p>
        </div>`)
=======
        .map(
            (q, i) => `
        <div class="q-preview-card" style="animation-delay: ${i * 0.08}s;">
            <div class="q-preview-header">
                <span class="q-preview-type">${q.type}</span>
                <span class="q-preview-diff">${q.difficulty}</span>
            </div>
            <p class="q-preview-text">${q.question}</p>
        </div>
    `
        )
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
        .join("");
}

// ── Start Quiz ────────────────────────────────────────────────────────────
function initFetchQuizBtn() {
<<<<<<< HEAD
    const startQuizBtn = document.getElementById("btn-start-quiz");
    if (startQuizBtn) startQuizBtn.addEventListener("click", () => showView("quiz"));

    const preStartBtn = document.getElementById("btn-fetch-quiz");
    if (preStartBtn) preStartBtn.addEventListener("click", () => startQuizFlow());
}

async function startQuizFlow() {
    if (!state.studentId) { showToast("Please log in first.", "error"); showView("dashboard"); return; }
    if (!state.sourceInfo) { showToast("Pick a course, or generate a topic below to start.", "error"); return; }

    const btn = document.getElementById("btn-fetch-quiz");
    const prev = btn ? btn.textContent : "";
    if (btn) { btn.textContent = "Loading…"; btn.disabled = true; }

    try {
        await fetchQuiz();
        document.getElementById("quiz-pre-start").style.display = "none";
        document.getElementById("question-area").style.display = "block";
        showQuestion();
    } catch (err) {
        showToast("Error: " + err.message, "error");
    } finally {
        if (btn) { btn.textContent = prev || "Start quiz now"; btn.disabled = false; }
    }
=======
    document.getElementById("btn-start-quiz").addEventListener("click", () => {
        showView("quiz");
    });
    
    const preStartBtn = document.getElementById("btn-fetch-quiz");
    if(preStartBtn) {
        preStartBtn.addEventListener("click", async () => {
            if (!state.studentId) {
                alert("Please login via Dashboard first, or wait for student info.");
                showView("dashboard");
                return;
            }
            if (!state.sourceInfo) {
                alert("Please upload and generate a study topic first.");
                showView("study");
                return;
            }

            const btn = document.getElementById("btn-fetch-quiz");
            btn.textContent = "Loading...";
            
            try {
                await fetchQuiz();
                document.getElementById("quiz-pre-start").style.display = "none";
                document.getElementById("question-area").style.display = "block";
                showQuestion();
            } catch (err) {
                alert("Error: " + err.message);
            } finally {
                btn.textContent = "Start Quiz Now";
            }
        });
    }
}

// ── Student Entry ─────────────────────────────────────────────────────────
function initStudentEntry() {
    document.getElementById("btn-start-session").addEventListener("click", async () => {
        const btn = document.getElementById("btn-start-session");
        setLoading(btn, true);
        
        // If already logged in, just start quiz
        if (state.studentId) {
            try {
                await fetchQuiz();
                document.getElementById("student-entry").style.display = "none";
                document.getElementById("question-area").style.display = "block";
                showQuestion();
            } catch (err) {
                alert("Error: " + err.message);
            } finally {
                setLoading(btn, false);
            }
            return;
        }

        const name = document.getElementById("student-name").value.trim();
        if (!name) {
            alert("Please enter your name.");
            setLoading(btn, false);
            return;
        }

        try {
            // Create student
            const resp = await fetch(`${API}/students`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name }),
            });
            if (!resp.ok) throw new Error("Failed to create student");
            const student = await resp.json();
            state.studentId = student.id;
            state.studentName = student.name;

            // Persist session
            localStorage.setItem("peblo_student_id", student.id);

            // Fetch dashboard data
            await checkPersistentSession();
            
            // Redirect to study center after login if source doesn't exist, else quiz
            if (!state.sourceInfo) {
                showView("study");
            } else {
                showView("quiz");
            }
        } catch (err) {
            alert("Error: " + err.message);
        }
    });
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
}

async function fetchQuiz() {
    const info = state.sourceInfo;
    const resp = await fetch(
        `${API}/quiz?student_id=${state.studentId}&topic=${encodeURIComponent(info.topic)}&subject=${encodeURIComponent(info.subject)}&count=6`
    );
    if (!resp.ok) {
        const err = await resp.json();
        throw new Error(err.detail || "Failed to load quiz");
    }
    const data = await resp.json();
    state.quizQuestions = data.questions;
    state.masteryLevel = data.current_level;
    state.currentQuestionIdx = 0;
    updateMasteryRing(data.current_level);
    updateProgress();

<<<<<<< HEAD
    if (data.pool_exhausted && state.sourceId) {
        fetch(`${API}/regenerate-questions/${state.sourceId}`, { method: "POST" }).catch(() => {});
=======
    // If pool is exhausted, trigger regeneration in background
    if (data.pool_exhausted && state.sourceId) {
        console.log("Pool exhausted — regenerating more questions in background...");
        fetch(`${API}/regenerate-questions/${state.sourceId}`, { method: "POST" })
            .then(r => r.ok ? r.json() : null)
            .then(qs => {
                if (qs && qs.length > 0) {
                    console.log(`Generated ${qs.length} new questions in background.`);
                }
            })
            .catch(e => console.warn("Background regeneration failed:", e));
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    }
}

// ── Show Question ─────────────────────────────────────────────────────────
function showQuestion() {
    const q = state.quizQuestions[state.currentQuestionIdx];
<<<<<<< HEAD
    if (!q) { showResults(); return; }

    state.selectedAnswer = null;
    state.hintUsed = false;
    stopListening();

    const voiceTranscript = document.getElementById("voice-transcript");
    if (voiceTranscript) { voiceTranscript.style.display = "none"; voiceTranscript.textContent = ""; }

=======
    if (!q) {
        showResults();
        return;
    }

    state.selectedAnswer = null;
    state.hintUsed = false;

    // Reset UI
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    const card = document.getElementById("question-card");
    card.classList.remove("shake");

    document.getElementById("q-type-badge").textContent = q.type;

    const diffDot = document.querySelector(".diff-dot");
    diffDot.className = "diff-dot " + q.difficulty;
    document.querySelector(".diff-text").textContent = q.difficulty;

    document.getElementById("q-text").textContent = q.question;

<<<<<<< HEAD
=======
    // Reset hint
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    const hintBtn = document.getElementById("btn-hint");
    hintBtn.classList.remove("used");
    document.getElementById("hint-content").style.display = "none";
    document.getElementById("hint-text").textContent = q.hint || "";

<<<<<<< HEAD
=======
    // Options or fill-in-the-blank
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    const optionsGrid = document.getElementById("options-grid");
    const fillArea = document.getElementById("fill-input-area");

    if (q.type === "Fill-in-the-blank") {
        optionsGrid.style.display = "none";
        fillArea.style.display = "block";
<<<<<<< HEAD
        const fill = document.getElementById("fill-answer");
        fill.value = "";
        fill.focus();
        fill.addEventListener("input", function handler() {
=======
        document.getElementById("fill-answer").value = "";
        document.getElementById("fill-answer").focus();

        // Enable submit when typing
        document.getElementById("fill-answer").addEventListener("input", function handler() {
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
            document.getElementById("btn-submit-answer").disabled = !this.value.trim();
        });
    } else {
        optionsGrid.style.display = "grid";
        fillArea.style.display = "none";
<<<<<<< HEAD
        const letters = ["A", "B", "C", "D"];
        optionsGrid.innerHTML = (q.options || [])
            .map((opt, i) => `
            <button class="option-btn" data-value="${escapeHtml(opt)}">
                <span class="option-letter">${letters[i] || ""}</span>
                <span>${escapeHtml(opt)}</span>
            </button>`)
            .join("");
=======

        const letters = ["A", "B", "C", "D"];
        optionsGrid.innerHTML = (q.options || [])
            .map(
                (opt, i) => `
            <button class="option-btn" data-value="${escapeHtml(opt)}">
                <span class="option-letter">${letters[i] || ""}</span>
                <span>${escapeHtml(opt)}</span>
            </button>
        `
            )
            .join("");

        // Option click handlers
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
        optionsGrid.querySelectorAll(".option-btn").forEach((btn) => {
            btn.addEventListener("click", () => {
                optionsGrid.querySelectorAll(".option-btn").forEach((b) => b.classList.remove("selected"));
                btn.classList.add("selected");
                state.selectedAnswer = btn.dataset.value;
                document.getElementById("btn-submit-answer").disabled = false;
            });
        });
    }

    document.getElementById("btn-submit-answer").disabled = true;
    document.getElementById("feedback-overlay").style.display = "none";
    updateProgress();
<<<<<<< HEAD

    if (state.voiceTutorMode) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(buildSpokenQuestionText(q));
        utterance.rate = 0.95;
        window.speechSynthesis.speak(utterance);
    }
=======
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
}

// ── Hint ──────────────────────────────────────────────────────────────────
function initHintBtn() {
    document.getElementById("btn-hint").addEventListener("click", () => {
        if (state.hintUsed) return;
        state.hintUsed = true;
<<<<<<< HEAD
        document.getElementById("btn-hint").classList.add("used");
        document.getElementById("hint-content").style.display = "block";
=======

        const hintBtn = document.getElementById("btn-hint");
        hintBtn.classList.add("used");

        document.getElementById("hint-content").style.display = "block";

        // Update hints counter
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
        state.hintsUsed++;
        bumpStat("stat-hints", state.hintsUsed);
    });
}

// ── Submit Answer ─────────────────────────────────────────────────────────
<<<<<<< HEAD
async function submitCurrentAnswer() {
    const q = state.quizQuestions[state.currentQuestionIdx];
    if (!q) return;

    let answer = state.selectedAnswer;
    if (q.type === "Fill-in-the-blank") answer = document.getElementById("fill-answer").value.trim();
    if (!answer) return;

    const btn = document.getElementById("btn-submit-answer");
    btn.disabled = true;
    try {
        const resp = await fetch(`${API}/submit-answer`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                student_id: state.studentId,
                question_id: q.id,
                selected_answer: answer,
                hint_used: state.hintUsed,
            }),
        });
        if (!resp.ok) {
            const err = await resp.json();
            throw new Error(err.detail || "Submission failed");
        }
        const result = await resp.json();
        showFeedback(result, q, answer);
    } catch (err) {
        showToast("Error: " + err.message, "error");
        btn.disabled = false;
    }
}

function initSubmitAnswer() {
    document.getElementById("btn-submit-answer").addEventListener("click", () => submitCurrentAnswer());
}

function showFeedback(result, question, selectedAnswer) {
=======
function initSubmitAnswer() {
    document.getElementById("btn-submit-answer").addEventListener("click", async () => {
        const q = state.quizQuestions[state.currentQuestionIdx];

        // Get selected answer
        let answer = state.selectedAnswer;
        if (q.type === "Fill-in-the-blank") {
            answer = document.getElementById("fill-answer").value.trim();
        }

        if (!answer) return;

        const btn = document.getElementById("btn-submit-answer");
        btn.disabled = true;

        try {
            const resp = await fetch(`${API}/submit-answer`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    student_id: state.studentId,
                    question_id: q.id,
                    selected_answer: answer,
                    hint_used: state.hintUsed,
                }),
            });

            if (!resp.ok) {
                const err = await resp.json();
                throw new Error(err.detail || "Submission failed");
            }

            const result = await resp.json();
            showFeedback(result, q);
        } catch (err) {
            alert("Error: " + err.message);
            btn.disabled = false;
        }
    });
}

function showFeedback(result, question) {
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    const overlay = document.getElementById("feedback-overlay");
    const card = document.getElementById("feedback-card");
    const icon = document.getElementById("feedback-icon");
    const title = document.getElementById("feedback-title");
    const answerEl = document.getElementById("feedback-answer");
    const explanation = document.getElementById("feedback-explanation");
    const streak = document.getElementById("feedback-streak");

    card.className = "feedback-card " + (result.is_correct ? "correct" : "incorrect");
    title.className = "feedback-title " + (result.is_correct ? "correct" : "incorrect");
<<<<<<< HEAD
    icon.className = "feedback-icon " + (result.is_correct ? "correct" : "incorrect");
    icon.innerHTML = svgIcon(result.is_correct ? "check" : "x");

    if (result.is_correct) {
=======

    if (result.is_correct) {
        icon.textContent = "🎉";
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
        title.textContent = "Correct!";
        state.correct++;
        bumpStat("stat-correct", state.correct);
        fireConfetti();
    } else {
<<<<<<< HEAD
=======
        icon.textContent = "😞";
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
        title.textContent = "Not quite...";
        state.wrong++;
        bumpStat("stat-wrong", state.wrong);
        document.getElementById("question-card").classList.add("shake");
    }

    answerEl.textContent = `Correct answer: ${result.correct_answer}`;
    explanation.textContent = result.explanation || "";
    streak.textContent = result.streak_info;

<<<<<<< HEAD
    state.masteryLevel = result.new_mastery_level;
    updateMasteryRing(result.new_mastery_level);

    if (result.level_direction === "up" || result.level_direction === "down") {
        showLevelBanner(result.level_direction, result.new_mastery_level);
    }

    overlay.style.display = "flex";

    if (state.voiceTutorMode) {
        window.speechSynthesis.cancel();
        if (result.is_correct) speak("Correct! " + (result.streak_info || ""));
        else speakTutorExplanation(question.id, selectedAnswer, result.explanation || result.streak_info);
    }
}

function showLevelBanner(direction, newLevel) {
    const existing = document.querySelector(".level-banner");
    if (existing) existing.remove();

    const banner = document.createElement("div");
    banner.className = `level-banner ${direction}`;
    const message = direction === "up"
        ? `Leveled up to ${newLevel.toUpperCase()}`
        : `Difficulty adjusted down to ${newLevel.toUpperCase()}`;
    banner.innerHTML = `${svgIcon(direction === "up" ? "arrow-up" : "arrow-down")}<span>${escapeHtml(message)}</span>`;
    document.body.appendChild(banner);
    announce(message);
    setTimeout(() => banner.remove(), 2600);
=======
    // Update mastery
    state.masteryLevel = result.new_mastery_level;
    updateMasteryRing(result.new_mastery_level);

    overlay.style.display = "flex";
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
}

// ── Next Question ─────────────────────────────────────────────────────────
function initNextBtn() {
    document.getElementById("btn-next").addEventListener("click", () => {
        state.currentQuestionIdx++;
<<<<<<< HEAD
        if (state.currentQuestionIdx >= state.quizQuestions.length) showResults();
        else showQuestion();
=======

        if (state.currentQuestionIdx >= state.quizQuestions.length) {
            showResults();
        } else {
            showQuestion();
        }
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    });
}

// ── Results ───────────────────────────────────────────────────────────────
function showResults() {
    showView("history");

    const total = state.correct + state.wrong;
    const pct = total > 0 ? Math.round((state.correct / total) * 100) : 0;

    document.getElementById("results-subtitle").textContent =
        `${state.studentName}, you scored ${state.correct} out of ${total}!`;
<<<<<<< HEAD
=======

>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    document.getElementById("result-correct").textContent = state.correct;
    document.getElementById("result-wrong").textContent = state.wrong;
    document.getElementById("result-hints").textContent = state.hintsUsed;
    document.getElementById("result-percent").textContent = pct + "%";

<<<<<<< HEAD
=======
    // Animate result ring
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    const circumference = 2 * Math.PI * 42;
    const offset = circumference - (pct / 100) * circumference;
    const ring = document.getElementById("result-ring-fill");
    ring.style.strokeDasharray = circumference;
    ring.style.strokeDashoffset = circumference;
<<<<<<< HEAD
    setTimeout(() => { ring.style.strokeDashoffset = offset; }, 100);
=======
    setTimeout(() => {
        ring.style.strokeDashoffset = offset;
    }, 100);
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093

    document.getElementById("final-mastery").textContent =
        `Your final mastery level: ${state.masteryLevel.toUpperCase()}`;

<<<<<<< HEAD
    if (pct >= 70) { for (let i = 0; i < 3; i++) setTimeout(() => fireConfetti(), i * 400); }

=======
    // Big confetti for good scores
    if (pct >= 70) {
        for (let i = 0; i < 3; i++) setTimeout(() => fireConfetti(), i * 400);
    }

    // Fetch and render analytics
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    fetchAnalytics();
}

// ── Restart ───────────────────────────────────────────────────────────────
function initRestartBtn() {
<<<<<<< HEAD
    document.getElementById("btn-restart").addEventListener("click", () => {
=======
    document.getElementById("btn-restart").addEventListener("click", async () => {
        // Reset stats
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
        state.correct = 0;
        state.wrong = 0;
        state.hintsUsed = 0;
        state.currentQuestionIdx = 0;
        state.selectedAnswer = null;
        state.hintUsed = false;

<<<<<<< HEAD
        document.querySelector("#stat-correct .stat-val").textContent = "0";
        document.querySelector("#stat-wrong .stat-val").textContent = "0";
        document.querySelector("#stat-hints .stat-val").textContent = "0";
        document.getElementById("analytics-section").style.display = "none";

        showView("quiz");
=======
        // Reset UI counters
        document.querySelector("#stat-correct .stat-val").textContent = "0";
        document.querySelector("#stat-wrong .stat-val").textContent = "0";
        document.querySelector("#stat-hints .stat-val").textContent = "0";

        // Hide analytics
        document.getElementById("analytics-section").style.display = "none";

        showView("quiz");

        // Show pre-fetch screen
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
        document.getElementById("quiz-pre-start").style.display = "block";
        document.getElementById("question-area").style.display = "none";
        document.getElementById("feedback-overlay").style.display = "none";
    });
}

// ── Mastery Ring ──────────────────────────────────────────────────────────
function updateMasteryRing(level) {
    const levels = { easy: 0.33, medium: 0.66, hard: 1.0 };
    const pct = levels[level] || 0.66;
    const circumference = 2 * Math.PI * 42;
    const offset = circumference - pct * circumference;

    const ring = document.getElementById("ring-fill");
    ring.style.strokeDasharray = circumference;
    ring.style.strokeDashoffset = offset;
<<<<<<< HEAD
    document.getElementById("ring-label").textContent = level;

    const masteryRing = document.getElementById("mastery-ring");
    if (masteryRing) masteryRing.setAttribute("aria-label", `Current difficulty level: ${level}`);

    const colors = { easy: "#1f9d63", medium: "#d98407", hard: "#e04848" };
    ring.style.stroke = colors[level] || "#f15c3c";
=======

    document.getElementById("ring-label").textContent = level;

    // Color the ring based on level
    const colors = { easy: "#10b981", medium: "#f59e0b", hard: "#ef4444" };
    ring.style.stroke = colors[level] || "#6366f1";
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
}

// ── Progress Bar ──────────────────────────────────────────────────────────
function updateProgress() {
    const total = state.quizQuestions.length;
    const current = state.currentQuestionIdx;
    const pct = total > 0 ? (current / total) * 100 : 0;
<<<<<<< HEAD
=======

>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    document.getElementById("progress-fill").style.width = pct + "%";
    document.getElementById("progress-text").textContent = `${current} / ${total}`;
}

<<<<<<< HEAD
// ── Stat Bump ─────────────────────────────────────────────────────────────
=======
// ── Stat Bump Animation ───────────────────────────────────────────────────
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
function bumpStat(statId, value) {
    const el = document.querySelector(`#${statId} .stat-val`);
    el.textContent = value;
    el.classList.remove("bump");
<<<<<<< HEAD
    void el.offsetWidth;
=======
    void el.offsetWidth; // Trigger reflow
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    el.classList.add("bump");
}

// ── Confetti ──────────────────────────────────────────────────────────────
function fireConfetti() {
<<<<<<< HEAD
    if (prefersReducedMotion()) return;
=======
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    const canvas = document.getElementById("confetti-canvas");
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const pieces = [];
<<<<<<< HEAD
    const colors = ["#f15c3c", "#f4c64a", "#cbb6f7", "#b9e1f0", "#8b5cf6", "#1f9d63"];
=======
    const colors = ["#6366f1", "#8b5cf6", "#a78bfa", "#10b981", "#f59e0b", "#ef4444", "#ec4899"];

>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    for (let i = 0; i < 80; i++) {
        pieces.push({
            x: canvas.width / 2 + (Math.random() - 0.5) * 200,
            y: canvas.height / 2,
            vx: (Math.random() - 0.5) * 16,
            vy: Math.random() * -18 - 4,
            w: Math.random() * 10 + 4,
            h: Math.random() * 6 + 3,
            color: colors[Math.floor(Math.random() * colors.length)],
            rotation: Math.random() * 360,
            rotSpeed: (Math.random() - 0.5) * 12,
            gravity: 0.4,
            life: 1,
        });
    }

    let frame;
    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        let alive = false;
<<<<<<< HEAD
        for (const p of pieces) {
            p.x += p.vx; p.vy += p.gravity; p.y += p.vy; p.rotation += p.rotSpeed; p.life -= 0.012;
            if (p.life <= 0) continue;
            alive = true;
=======

        for (const p of pieces) {
            p.x += p.vx;
            p.vy += p.gravity;
            p.y += p.vy;
            p.rotation += p.rotSpeed;
            p.life -= 0.012;

            if (p.life <= 0) continue;
            alive = true;

>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate((p.rotation * Math.PI) / 180);
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            ctx.restore();
        }
<<<<<<< HEAD
        if (alive) frame = requestAnimationFrame(animate);
        else { ctx.clearRect(0, 0, canvas.width, canvas.height); cancelAnimationFrame(frame); }
    }
    animate();
}

// ── Analytics ─────────────────────────────────────────────────────────────
async function fetchAnalytics() {
    if (!state.studentId || !state.sourceInfo) return;
=======

        if (alive) {
            frame = requestAnimationFrame(animate);
        } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            cancelAnimationFrame(frame);
        }
    }

    animate();
}
// ── Analytics ─────────────────────────────────────────────────────────────
async function fetchAnalytics() {
    if (!state.studentId || !state.sourceInfo) return;

>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    const info = state.sourceInfo;
    try {
        const resp = await fetch(
            `${API}/analytics?student_id=${state.studentId}&topic=${encodeURIComponent(info.topic)}&subject=${encodeURIComponent(info.subject)}`
        );
        if (!resp.ok) return;
<<<<<<< HEAD
        renderAnalytics(await resp.json());
=======
        const data = await resp.json();
        renderAnalytics(data);
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    } catch (e) {
        console.warn("Failed to fetch analytics:", e);
    }
}

function renderAnalytics(data) {
    const section = document.getElementById("analytics-section");
    section.style.display = "block";

<<<<<<< HEAD
    const barsContainer = document.getElementById("diff-bars");
    const diffColors = { easy: "#1f9d63", medium: "#d98407", hard: "#e04848" };
=======
    // Render difficulty bars
    const barsContainer = document.getElementById("diff-bars");
    const diffColors = { easy: "#10b981", medium: "#f59e0b", hard: "#ef4444" };
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    const diffLabels = { easy: "Easy", medium: "Medium", hard: "Hard" };

    if (data.per_difficulty && data.per_difficulty.length > 0) {
        barsContainer.innerHTML = data.per_difficulty
<<<<<<< HEAD
            .map((d) => `
            <div class="diff-bar-row">
                <div class="diff-bar-label">
                    <span class="diff-dot-sm" style="background:${diffColors[d.difficulty] || "#f15c3c"}"></span>
                    ${diffLabels[d.difficulty] || d.difficulty}
                </div>
                <div class="diff-bar-track">
                    <div class="diff-bar-fill" style="width:${d.accuracy_pct}%;background:${diffColors[d.difficulty] || "#f15c3c"}"></div>
                </div>
                <div class="diff-bar-stat">${d.correct}/${d.total} (${d.accuracy_pct}%)</div>
            </div>`)
=======
            .map(
                (d) => `
            <div class="diff-bar-row">
                <div class="diff-bar-label">
                    <span class="diff-dot-sm" style="background:${diffColors[d.difficulty] || "#6366f1"}"></span>
                    ${diffLabels[d.difficulty] || d.difficulty}
                </div>
                <div class="diff-bar-track">
                    <div class="diff-bar-fill" style="width:${d.accuracy_pct}%;background:${diffColors[d.difficulty] || "#6366f1"}"></div>
                </div>
                <div class="diff-bar-stat">${d.correct}/${d.total} (${d.accuracy_pct}%)</div>
            </div>
        `
            )
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
            .join("");
    } else {
        barsContainer.innerHTML = '<p class="no-data">No difficulty data yet</p>';
    }

<<<<<<< HEAD
    const historyList = document.getElementById("history-list");
    if (data.recent_answers && data.recent_answers.length > 0) {
        historyList.innerHTML = data.recent_answers
            .map((a) => `
            <div class="history-item ${a.is_correct ? "correct" : "incorrect"}">
                <div class="history-icon ${a.is_correct ? "correct" : "incorrect"}">${svgIcon(a.is_correct ? "check" : "x")}</div>
                <div class="history-content">
                    <div class="history-question">${escapeHtml(a.question_text)}</div>
                    <div class="history-meta">
                        <span class="history-type">${escapeHtml(a.question_type)}</span>
                        <span class="history-diff">${escapeHtml(a.difficulty)}</span>
                        ${a.hint_used ? `<span class="history-hint">${svgIcon("bulb")} Hint used</span>` : ""}
                    </div>
                </div>
                <div class="history-answer ${a.is_correct ? "correct" : "incorrect"}">
                    ${a.is_correct ? svgIcon("check") : escapeHtml(a.selected_answer)}
                </div>
            </div>`)
=======
    // Render answer history
    const historyList = document.getElementById("history-list");
    if (data.recent_answers && data.recent_answers.length > 0) {
        historyList.innerHTML = data.recent_answers
            .map(
                (a) => `
            <div class="history-item ${a.is_correct ? "correct" : "incorrect"}">
                <div class="history-icon">${a.is_correct ? "✅" : "❌"}</div>
                <div class="history-content">
                    <div class="history-question">${escapeHtml(a.question_text)}</div>
                    <div class="history-meta">
                        <span class="history-type">${a.question_type}</span>
                        <span class="history-diff">${a.difficulty}</span>
                        ${a.hint_used ? '<span class="history-hint">💡 Hint used</span>' : ""}
                    </div>
                </div>
                <div class="history-answer ${a.is_correct ? "correct" : "incorrect"}">
                    ${a.is_correct ? "✓" : escapeHtml(a.selected_answer)}
                </div>
            </div>
        `
            )
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
            .join("");
    } else {
        historyList.innerHTML = '<p class="no-data">No answers recorded yet</p>';
    }
}

<<<<<<< HEAD
// ── Helpers ────────────────────────────────────────────────────────────────
=======
// ── Loading Button Helper ─────────────────────────────────────────────────
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
function setLoading(btn, loading) {
    const text = btn.querySelector(".btn-text");
    const loader = btn.querySelector(".btn-loader");
    if (loading) {
        if (text) text.style.display = "none";
        if (loader) loader.style.display = "block";
        btn.disabled = true;
    } else {
        if (text) text.style.display = "inline";
        if (loader) loader.style.display = "none";
        btn.disabled = false;
    }
}

<<<<<<< HEAD
function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str == null ? "" : str;
=======
// ── HTML Escape ───────────────────────────────────────────────────────────
function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    return div.innerHTML;
}
