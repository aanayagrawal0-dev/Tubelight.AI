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
- **PyPDF2**: Document parsing.
- **Groq API**: Lightning-fast LLM inference engine.

**Frontend:**
- **HTML5 / CSS3 / JavaScript (Vanilla)**: No heavy frameworks.
- **Chart.js**: Client-side data visualization.

---


---

## 👩‍💻 Usage
1. Open the UI and type your name on the **Dashboard** to create a session.
2. Go to the **Study Center**, drop a PDF, and click **Upload**.
3. Once processed, click **Generate with AI** to create a pool of unique questions based on the PDF.
4. Jump into the **Quiz Hub** and start testing your knowledge! Your mastery rings and analytics will update dynamically.
