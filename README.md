# EduPulse AI — Student Learning & Performance Analytics Platform

Full-stack web application built with **React**, **Python (FastAPI)**, **MySQL**, and **Google Gemini API** for the DIGIT IT Technical Assignment.

---

## 1. Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS v4, Recharts, Lucide Icons, Axios
- **Backend:** Python, FastAPI, SQLAlchemy, PyMySQL, JWT (`python-jose` + `passlib/bcrypt`)
- **Database:** MySQL 8.0
- **AI Integration:** Google Gemini API (`google-genai`, model `gemini-2.5-flash`)

---

## 2. Demo Login Credentials (Seeded)
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@digitit.edu` | `Admin@123` |
| **Instructor** | `instructor@digitit.edu` | `Instructor@123` |
| **Student** | `student@digitit.edu` | `Student@123` |

*(Additional seeded accounts: `priya.nair@digitit.edu` / `Instructor@123`, `maya.patel@digitit.edu` / `Student@123`, `rohan.verma@digitit.edu` / `Student@123`)*

---

## 3. Installation & Execution Instructions

### Prerequisites
- Python 3.9+
- Node.js 18+ and npm
- MySQL Server 8.0+
- Google Gemini API Key

### Step 1: Create MySQL Database
```sql
CREATE DATABASE student_analytics CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### Step 2: Configure & Run Backend
```bash
cd backend
cp .env.example .env
# Edit .env and set DATABASE_URL, SECRET_KEY, and GEMINI_API_KEY

# Activate virtual environment (Windows PowerShell)
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# Seed fictional demo data
python -m app.seed

# Start FastAPI server
uvicorn app.main:app --reload --port 8000
```
API docs will be available at `http://localhost:8000/docs`.

### Step 3: Configure & Run Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 4. Requirement Completion Checklist
- [x] Role-based authentication & access control (`Admin`, `Instructor`, `Student`)
- [x] Admin management of students, instructors, courses, and enrollments
- [x] Instructor course topics, learning materials upload/management
- [x] Gemini AI MCQ generation based on topic, difficulty, and learning materials
- [x] Instructor review, editing, approval, and rejection workflow before publishing
- [x] Online MCQ assessments with configurable duration & passing marks
- [x] **Persistent timer across page refresh** (server-side `expires_at` + auto-saved answers)
- [x] **Duplicate submission prevention** (DB unique constraint + attempt status guard)
- [x] **Hidden correct answers until results are released** (`results_released` flag)
- [x] Automatic grading, DB-backed analytics, topic-wise charts, and CSV export
- [x] Personalized learning recommendations for topics scored `< 50%`
- [x] Search and filtering across users, courses, materials, and questions

---

## 5. AI Usage Declaration & Known Limitations
- **AI Integration:** Google Gemini (`gemini-2.5-flash`) is used in `backend/app/services/ai_service.py` to generate draft MCQs (stored as `pending_review` until instructor approval) and personalized study recommendations for topics below 50%.
- **Fallback Behavior:** If `GEMINI_API_KEY` is not set or the API is unreachable, the backend gracefully falls back to structured template drafts so core workflows remain testable.
- **Assumptions & Limitations:**
  - Passing marks are configured as a percentage threshold (`0–100%`).
  - Each student is allowed one attempt per assessment (enforced by `uq_assessment_student`).
  - Development AI coding assistance was used during scaffolding and implementation.
