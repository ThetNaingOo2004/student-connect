# Student Connect — Security Hardening & GitHub Deployment Guide

## Security Controls Applied
1. **Production Fail-Closed Secrets (`backend/config/settings.py`):** Refuses to boot when `DEBUG=False` unless a strong `SECRET_KEY` (>= 32 chars) is provided via environment variables.
2. **Signed Email Verification Tokens (`TimestampSigner`):** Email verification requires a cryptographically signed, 24-hour expiring token instead of a raw email address, with anti-enumeration responses on resend.
3. **JWT Token Rotation & Server-Side Revocation:** Access tokens expire in 30 minutes; refresh tokens rotate and blacklist on use and on `/api/auth/logout/`. Frontend automatically refreshes expired access tokens transparently.
4. **API Rate Limiting (DRF Throttling):** Enforces `10/min` on login, `5/min` on registration, `10/min` on verification, `60/min` anonymous, and `180/min` authenticated traffic.
5. **Password Policy:** Enforces Django's 4 built-in password validators (length, similarity, common passwords, numeric-only rejection).
6. **File & URL Validation:** Validates file magic bytes (headers) in addition to extension/size allowlists, sanitizes filenames against path traversal, restricts deletions to resource creator/team leader/admin, forces `X-Content-Type-Options: nosniff` on downloads, and blocks non-`http(s)` links on both backend and frontend.
7. **HTTPS & Security Headers:** Automatically enforces `SECURE_SSL_REDIRECT`, `HSTS` (1 year), `HttpOnly` + `Secure` cookies, `X-Frame-Options: DENY`, `Referrer-Policy`, and `WhiteNoise` static serving when `DEBUG=False`.
8. **Git Hygiene (`.gitignore`):** Blocks `.env`, SQLite DBs, media uploads, and `node_modules` from ever being pushed to GitHub.

## Local Development Quick Start
```bash
# Backend
cd backend
cp .env.example .env
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_stage3
python manage.py runserver

# Frontend (in a second terminal)
cd frontend
cp .env.example .env
npm install
npm run dev
```
