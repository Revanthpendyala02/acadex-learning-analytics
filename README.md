# Acadex — Student Learning & Performance Analytics Platform

Full-stack academic intelligence and performance analytics platform built with **React**, **Python (FastAPI)**, **MySQL**, and **Google Gemini API** for the DIGIT IT Technical Assignment.

---

## 1. Live Links & Submission Details
- **Public GitHub Repository:** https://github.com/Revanthpendyala02/acadex-learning-analytics
- **Deployed Application URL:** https://acadex-learning-analytics.vercel.app
- **Backend API URL:** https://acadex-backend-sgbf.onrender.com

---

## 2. Test Login Credentials (All 3 Roles)
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@digitit.edu` | `Admin@123` |
| **Instructor** | `instructor@digitit.edu` *(Prof. Rajesh Sharma)* | `Instructor@123` |
| **Student** | `student@digitit.edu` *(Aarav Sharma)* | `Student@123` |

*(Additional seeded student account: `maya.patel@digitit.edu` / `Student@123`)*

---

## 3. Tech Stack & Architecture
- **Frontend:** React 18, Vite, Tailwind CSS v4, Recharts, Lucide Icons, Axios (deployed on **Vercel**)
- **Backend:** Python 3.11, FastAPI, SQLAlchemy, PyMySQL, JWT (`python-jose` + `passlib/bcrypt`), `fpdf2` (deployed on **Render**)
- **Database:** MySQL 8.0 (hosted on **Aiven Cloud**)
- **AI Integration:** Google Gemini API (`google-genai`, model `gemini-2.5-flash`)

---

## 4. Installation & Local Execution

### Prerequisites
- Python 3.11+ (or 3.9+)
- Node.js 18+ and npm
- MySQL Server 8.0+
- Google Gemini API Key

### Step 1: Create MySQL Database
```sql
CREATE DATABASE student_analytics CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### Step 2: Configure & Run Backend
```powershell
cd backend
copy .env.example .env
# Edit .env with DATABASE_URL, SECRET_KEY, and GEMINI_API_KEY

.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m app.seed --btech
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```
API docs: `http://localhost:8000/docs`

### Step 3: Configure & Run Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## 5. Requirement Completion Checklist
- [x] User authentication, forgot/reset password, and role-based access (`Admin`, `Instructor`, `Student`)
- [x] Admin management of students, instructors, courses, enrollments, and locked academic records (ID, Roll No, Branch, Section)
- [x] 10+ B.Tech courses with 1 dedicated Indian instructor per course and detailed 2–3 page PDF/DOC study materials with diagrams & flowcharts
- [x] Student self-enrollment via Course Catalog & enrolled-only access to materials and assessments
- [x] Post-reading Topic Practice Mini-Quiz inside the Material Reader
- [x] Dynamic AI question generation during assessment scheduling (no predefined questions; multi-topic & "Select All Topics" support; per-student randomized sampling)
- [x] Configurable duration, passing marks, scheduled start time, submission deadline, plus **Revoke & Reschedule** recovery controls
- [x] **Persistent timer across page refresh** (server-side `expires_at` + auto-saved answers)
- [x] **Duplicate submission prevention** (`uq_assessment_student` DB constraint + status guard)
- [x] **Hidden correct answers & scores until results are released** (`results_released` flag)
- [x] Automatic AI grading, DB-calculated analytics, vibrant Recharts visualizations, enrolled-student progress tracking, and CSV export
- [x] Personalized learning recommendations for topics scored `< 50%`
- [x] Responsive Light & Dark theme support across desktop and mobile browsers

---

## 6. AI Usage Declaration & Known Limitations
- **AI Integration:** Google Gemini (`gemini-2.5-flash`) is used in `backend/app/services/ai_service.py` to generate MCQs dynamically during scheduling, evaluate submitted attempts, and generate personalized study recommendations for topics `< 50%`.
- **Fallback Behavior:** If `GEMINI_API_KEY` is unavailable or rate-limited, a topic- and material-aware dynamic draft engine ensures uninterrupted operation.
- **Known Limitations:**
  - The Render free-tier backend spins down after 15 minutes of inactivity; the first request after idle may take ~30–50 seconds to wake up.
  - Uploaded profile photos on ephemeral free-tier containers reset if the container restarts; production deployments should mount persistent object storage (e.g., S3/Cloudinary).
  - Development AI coding assistance was used during scaffolding and implementation.
