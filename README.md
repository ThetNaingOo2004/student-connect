# Student Connect (KBU) — Stage 6 Full-Stack Build (Complete V1)

University project discovery, explainable team matching, applications, private team workspace, notifications, and admin dashboard for Kasem Bundit University (KBU).

## What's Included (Stages 1 – 6)
- **Stage 1:** React + Vite + Design System (Coral/Indigo/Lime/Ink/Cream) + EN/TH/ZH i18n + Django/DRF setup.
- **Stage 2:** KBU-configurable Registration, JWT Auth, Student Profiles, Admin-managed Skills & Levels, Interests, Roles, and Follow/Unfollow.
- **Stage 3:** Project Discovery with search, filters, sorting, flexible team composition, and Project Details.
- **Stage 4:** Explainable Matching Engine & Project Applications (apply, withdraw, transactional accept/reject with capacity locking).
- **Stage 5:** Private Team Workspace (Overview, Announcements, Group Chat, Task Board, File Uploads, Link Sharing) strictly restricted to approved team members.
- **Stage 6 (New — Notifications & Admin Dashboard):**
  - **Notifications (`apps/notifications/`):**
    - Auto-triggered when applications are submitted/accepted/rejected, tasks are assigned, or team announcements are posted.
    - Endpoints: `GET /api/notifications/`, `GET /api/notifications/unread-count/`, `PATCH /api/notifications/<id>/read/`, `POST /api/notifications/read-all/`.
    - Frontend notification badge in topbar + `NotificationsPage` (`/notifications`).
  - **Admin Dashboard (`apps/admin_panel/`):**
    - Strict `IsAdminRole` permission (`role == 'ADMIN'`).
    - Overview stats, student account activation/verification, project creation & status management, and skill/category management.
    - Full `AdminDashboardPage` (`/admin`) with tabs.
  - **Automated Tests:** Full coverage across accounts, projects, matching, applications, teams, notifications, and admin APIs.

## Quick Start

### 1. Backend (Django + DRF)
```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
# source venv/bin/activate

pip install -r requirements.txt
copy .env.example .env      # macOS/Linux: cp .env.example .env
python manage.py makemigrations
python manage.py migrate
python manage.py seed_stage3
python manage.py runserver
```
Default seeded accounts:
- **Admin:** `admin@kbu.local` / `admin12345`
- **Student:** `somchai@kbu.local` / `student12345`

### 2. Frontend (React + Vite)
Open a second terminal:
```bash
cd frontend
copy .env.example .env      # macOS/Linux: cp .env.example .env
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`

### 3. Run All Backend Tests
```bash
cd backend
python manage.py test
```
