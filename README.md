# Tubelight  — Adaptive Quiz Engine

Tubelight is an AI-powered educational platform that transforms uploaded course material (PDFs) into an interactive, adaptive quiz experience. Designed with a modern "TurboAI" Glassmorphism UI, it dynamically scales the difficulty of auto-generated questions based on the student's mastery level in real-time.

## Features ✨

###  Adaptive Learning Engine
- **Dynamic Difficulty**: Questions are assigned Easy, Medium, or Hard difficulty levels.
- **Mastery Tracking**: Students build a streak for correct answers. Get enough correct, and the system automatically bumps the difficulty of the next question up. Get them wrong, and it scales down.
- **Hint Scaffolding**: Struggling on a hard question? Use a hint! If you answer correctly with a hint, you don't advance your streak (but you don't lose points). If you answer incorrectly with a hint, it triggers an immediate downgrade attempt.
- **Recycling Engine**: If the question pool exhausts, the system strategically prioritizes re-administering questions you previously got wrong.

###  Intelligent Content Ingestion
- **PDF Upload Flow**: Drop any curriculum PDF into the Study Center and tag it with Subject, Topic, and Grade Level.
- **LLM Generation**: The system uses Groq to generate MCQ, True/False, and Fill-in-the-blank questions perfectly tailored to the content scope.
- **Smart Deduplication**: Employs an intelligent fuzzy-matching algorithm on both the question texts and sorted answer options to entirely eliminate duplicate questions.


## Tech Stack 🛠

**Backend:**
- **Python / FastAPI**: High-performance async REST API.
- **SQLAlchemy / SQLite**: Relational data persistence with strict foreign key mapping.
<<<<<<< HEAD
- **PyMuPDF**: Document parsing.
=======
- **PyPDF2**: Document parsing.
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
- **Groq API**: Lightning-fast LLM inference engine.

**Frontend:**
- **HTML5 / CSS3 / JavaScript (Vanilla)**: No heavy frameworks.
- **Chart.js**: Client-side data visualization.

<<<<<<< HEAD
### Accessibility ♿
- Full keyboard navigation with visible focus states, skip-to-content link, and ARIA landmarks/labels throughout.
- Live regions announce quiz feedback and mastery-level changes to screen readers as they happen.
- **Read Aloud**: questions and options can be spoken aloud via the browser's built-in text-to-speech — no external service required.
- Respects `prefers-reduced-motion` (disables background particles/confetti) for users sensitive to motion.

---

## ⚙️ Setup

**Backend**
```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env        # then fill in your own GROQ_API_KEY
python run.py
```

**Frontend**
```bash
cd frontend
python -m http.server 5500  # or any static file server
```
Open `http://localhost:5500`. By default the frontend talks to the backend at `http://localhost:8000/api`; when deployed, set `window.TUBELIGHT_API_BASE` (see `frontend/index.html`) to your deployed backend's URL before `app.js` loads.

> **Security note:** never commit your real `.env`. Get a Groq key at [console.groq.com](https://console.groq.com/keys). If a key is ever exposed (e.g. pushed to a public repo), revoke it immediately from the Groq console and generate a new one.
=======
---

>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093

---

## 👩‍💻 Usage
1. Open the UI and type your name on the **Dashboard** to create a session.
2. Go to the **Study Center**, drop a PDF, and click **Upload**.
3. Once processed, click **Generate with AI** to create a pool of unique questions based on the PDF.
4. Jump into the **Quiz Hub** and start testing your knowledge! Your mastery rings and analytics will update dynamically.
