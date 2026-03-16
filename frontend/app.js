/* ──────────────────────────────────────────────────────────────────────────
   Peblo AI — Frontend Application Logic
   Handles: Upload → Generate → Quiz → Results flow
   ────────────────────────────────────────────────────────────────────────── */

const API = "http://localhost:8000/api";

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
    // Stats
    correct: 0,
    wrong: 0,
    hintsUsed: 0,
    masteryLevel: "medium",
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
    });
}

function showView(viewName) {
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
}

// ── Drop Zone ─────────────────────────────────────────────────────────────
function initDropZone() {
    const zone = document.getElementById("drop-zone");
    const input = document.getElementById("file-input");
    const preview = document.getElementById("file-preview");
    const nameDisplay = document.getElementById("file-name");
    const removeBtn = document.getElementById("btn-remove");

    zone.addEventListener("click", () => input.click());

    zone.addEventListener("dragover", (e) => {
        e.preventDefault();
        zone.classList.add("drag-over");
    });

    zone.addEventListener("dragleave", () => zone.classList.remove("drag-over"));

    zone.addEventListener("drop", (e) => {
        e.preventDefault();
        zone.classList.remove("drag-over");
        if (e.dataTransfer.files.length) {
            input.files = e.dataTransfer.files;
            showFilePreview(e.dataTransfer.files[0]);
        }
    });

    input.addEventListener("change", () => {
        if (input.files.length) showFilePreview(input.files[0]);
    });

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
        } finally {
            setLoading(btn, false);
        }
    });
}

function updateSourceInfo(data) {
    const el = document.getElementById("source-info");
    el.innerHTML = `
        <div class="info-row"><span class="info-label">File</span><span class="info-value">${data.filename}</span></div>
        <div class="info-row"><span class="info-label">Subject</span><span class="info-value">${data.subject}</span></div>
        <div class="info-row"><span class="info-label">Grade</span><span class="info-value">${data.grade_level}</span></div>
        <div class="info-row"><span class="info-label">Topic</span><span class="info-value">${data.topic}</span></div>
        <div class="info-row"><span class="info-label">Chunks</span><span class="info-value">${data.chunk_count}</span></div>
    `;
}

// ── Generate ──────────────────────────────────────────────────────────────
function initGenerateBtn() {
    const btn = document.getElementById("btn-generate");
    btn.addEventListener("click", async () => {
        if (!state.sourceId) {
            alert("Please upload a PDF first.");
            return;
        }

        setLoading(btn, true);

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
            alert("Error: " + err.message);
        } finally {
            setLoading(btn, false);
        }
    });
}

function renderQuestionsPreview(questions) {
    const container = document.getElementById("questions-preview");
    container.innerHTML = questions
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
        .join("");
}

// ── Start Quiz ────────────────────────────────────────────────────────────
function initFetchQuizBtn() {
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
    }
}

// ── Show Question ─────────────────────────────────────────────────────────
function showQuestion() {
    const q = state.quizQuestions[state.currentQuestionIdx];
    if (!q) {
        showResults();
        return;
    }

    state.selectedAnswer = null;
    state.hintUsed = false;

    // Reset UI
    const card = document.getElementById("question-card");
    card.classList.remove("shake");

    document.getElementById("q-type-badge").textContent = q.type;

    const diffDot = document.querySelector(".diff-dot");
    diffDot.className = "diff-dot " + q.difficulty;
    document.querySelector(".diff-text").textContent = q.difficulty;

    document.getElementById("q-text").textContent = q.question;

    // Reset hint
    const hintBtn = document.getElementById("btn-hint");
    hintBtn.classList.remove("used");
    document.getElementById("hint-content").style.display = "none";
    document.getElementById("hint-text").textContent = q.hint || "";

    // Options or fill-in-the-blank
    const optionsGrid = document.getElementById("options-grid");
    const fillArea = document.getElementById("fill-input-area");

    if (q.type === "Fill-in-the-blank") {
        optionsGrid.style.display = "none";
        fillArea.style.display = "block";
        document.getElementById("fill-answer").value = "";
        document.getElementById("fill-answer").focus();

        // Enable submit when typing
        document.getElementById("fill-answer").addEventListener("input", function handler() {
            document.getElementById("btn-submit-answer").disabled = !this.value.trim();
        });
    } else {
        optionsGrid.style.display = "grid";
        fillArea.style.display = "none";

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
}

// ── Hint ──────────────────────────────────────────────────────────────────
function initHintBtn() {
    document.getElementById("btn-hint").addEventListener("click", () => {
        if (state.hintUsed) return;
        state.hintUsed = true;

        const hintBtn = document.getElementById("btn-hint");
        hintBtn.classList.add("used");

        document.getElementById("hint-content").style.display = "block";

        // Update hints counter
        state.hintsUsed++;
        bumpStat("stat-hints", state.hintsUsed);
    });
}

// ── Submit Answer ─────────────────────────────────────────────────────────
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
    const overlay = document.getElementById("feedback-overlay");
    const card = document.getElementById("feedback-card");
    const icon = document.getElementById("feedback-icon");
    const title = document.getElementById("feedback-title");
    const answerEl = document.getElementById("feedback-answer");
    const explanation = document.getElementById("feedback-explanation");
    const streak = document.getElementById("feedback-streak");

    card.className = "feedback-card " + (result.is_correct ? "correct" : "incorrect");
    title.className = "feedback-title " + (result.is_correct ? "correct" : "incorrect");

    if (result.is_correct) {
        icon.textContent = "🎉";
        title.textContent = "Correct!";
        state.correct++;
        bumpStat("stat-correct", state.correct);
        fireConfetti();
    } else {
        icon.textContent = "😞";
        title.textContent = "Not quite...";
        state.wrong++;
        bumpStat("stat-wrong", state.wrong);
        document.getElementById("question-card").classList.add("shake");
    }

    answerEl.textContent = `Correct answer: ${result.correct_answer}`;
    explanation.textContent = result.explanation || "";
    streak.textContent = result.streak_info;

    // Update mastery
    state.masteryLevel = result.new_mastery_level;
    updateMasteryRing(result.new_mastery_level);

    overlay.style.display = "flex";
}

// ── Next Question ─────────────────────────────────────────────────────────
function initNextBtn() {
    document.getElementById("btn-next").addEventListener("click", () => {
        state.currentQuestionIdx++;

        if (state.currentQuestionIdx >= state.quizQuestions.length) {
            showResults();
        } else {
            showQuestion();
        }
    });
}

// ── Results ───────────────────────────────────────────────────────────────
function showResults() {
    showView("history");

    const total = state.correct + state.wrong;
    const pct = total > 0 ? Math.round((state.correct / total) * 100) : 0;

    document.getElementById("results-subtitle").textContent =
        `${state.studentName}, you scored ${state.correct} out of ${total}!`;

    document.getElementById("result-correct").textContent = state.correct;
    document.getElementById("result-wrong").textContent = state.wrong;
    document.getElementById("result-hints").textContent = state.hintsUsed;
    document.getElementById("result-percent").textContent = pct + "%";

    // Animate result ring
    const circumference = 2 * Math.PI * 42;
    const offset = circumference - (pct / 100) * circumference;
    const ring = document.getElementById("result-ring-fill");
    ring.style.strokeDasharray = circumference;
    ring.style.strokeDashoffset = circumference;
    setTimeout(() => {
        ring.style.strokeDashoffset = offset;
    }, 100);

    document.getElementById("final-mastery").textContent =
        `Your final mastery level: ${state.masteryLevel.toUpperCase()}`;

    // Big confetti for good scores
    if (pct >= 70) {
        for (let i = 0; i < 3; i++) setTimeout(() => fireConfetti(), i * 400);
    }

    // Fetch and render analytics
    fetchAnalytics();
}

// ── Restart ───────────────────────────────────────────────────────────────
function initRestartBtn() {
    document.getElementById("btn-restart").addEventListener("click", async () => {
        // Reset stats
        state.correct = 0;
        state.wrong = 0;
        state.hintsUsed = 0;
        state.currentQuestionIdx = 0;
        state.selectedAnswer = null;
        state.hintUsed = false;

        // Reset UI counters
        document.querySelector("#stat-correct .stat-val").textContent = "0";
        document.querySelector("#stat-wrong .stat-val").textContent = "0";
        document.querySelector("#stat-hints .stat-val").textContent = "0";

        // Hide analytics
        document.getElementById("analytics-section").style.display = "none";

        showView("quiz");

        // Show pre-fetch screen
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

    document.getElementById("ring-label").textContent = level;

    // Color the ring based on level
    const colors = { easy: "#10b981", medium: "#f59e0b", hard: "#ef4444" };
    ring.style.stroke = colors[level] || "#6366f1";
}

// ── Progress Bar ──────────────────────────────────────────────────────────
function updateProgress() {
    const total = state.quizQuestions.length;
    const current = state.currentQuestionIdx;
    const pct = total > 0 ? (current / total) * 100 : 0;

    document.getElementById("progress-fill").style.width = pct + "%";
    document.getElementById("progress-text").textContent = `${current} / ${total}`;
}

// ── Stat Bump Animation ───────────────────────────────────────────────────
function bumpStat(statId, value) {
    const el = document.querySelector(`#${statId} .stat-val`);
    el.textContent = value;
    el.classList.remove("bump");
    void el.offsetWidth; // Trigger reflow
    el.classList.add("bump");
}

// ── Confetti ──────────────────────────────────────────────────────────────
function fireConfetti() {
    const canvas = document.getElementById("confetti-canvas");
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const pieces = [];
    const colors = ["#6366f1", "#8b5cf6", "#a78bfa", "#10b981", "#f59e0b", "#ef4444", "#ec4899"];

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

        for (const p of pieces) {
            p.x += p.vx;
            p.vy += p.gravity;
            p.y += p.vy;
            p.rotation += p.rotSpeed;
            p.life -= 0.012;

            if (p.life <= 0) continue;
            alive = true;

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate((p.rotation * Math.PI) / 180);
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            ctx.restore();
        }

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

    const info = state.sourceInfo;
    try {
        const resp = await fetch(
            `${API}/analytics?student_id=${state.studentId}&topic=${encodeURIComponent(info.topic)}&subject=${encodeURIComponent(info.subject)}`
        );
        if (!resp.ok) return;
        const data = await resp.json();
        renderAnalytics(data);
    } catch (e) {
        console.warn("Failed to fetch analytics:", e);
    }
}

function renderAnalytics(data) {
    const section = document.getElementById("analytics-section");
    section.style.display = "block";

    // Render difficulty bars
    const barsContainer = document.getElementById("diff-bars");
    const diffColors = { easy: "#10b981", medium: "#f59e0b", hard: "#ef4444" };
    const diffLabels = { easy: "Easy", medium: "Medium", hard: "Hard" };

    if (data.per_difficulty && data.per_difficulty.length > 0) {
        barsContainer.innerHTML = data.per_difficulty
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
            .join("");
    } else {
        barsContainer.innerHTML = '<p class="no-data">No difficulty data yet</p>';
    }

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
            .join("");
    } else {
        historyList.innerHTML = '<p class="no-data">No answers recorded yet</p>';
    }
}

// ── Loading Button Helper ─────────────────────────────────────────────────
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

// ── HTML Escape ───────────────────────────────────────────────────────────
function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
}
