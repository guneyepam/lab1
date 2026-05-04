# Lab Report: Prompt Precision Progression (Auth System)

Date: 2026-05-04  
Project Context: Node.js + Express + MongoDB authentication system

## Note
- precision-cheatsheet.md dosyasi workspace'te bulunamadi.
- Round 2 ve Round 3, verilen starter techniques ve additional elements temel alinip hazirlandi.

## Round 1 (Vague)
### Prompt
Build a user authentication system with: user login, user registration, password management.

### Captured Output (Summary)
- AI tam kapsamli bir sistem kurdu ama ilk promptta bircok karar AI tarafindan varsayildi.
- Varsayilanlar: JWT stratejisi, refresh token rotasyonu, endpoint isimleri, UI kapsam seviyesi.

### Quick Assessment
- Confidence Level: 6/10
- Assumptions Made by AI: Many
- Rework Needed: Minutes-Hours arasi (scope netlestirme + environment setup)

---

## Round 2 (Apply 3-4 Precision Techniques)
### Techniques Applied
- [x] Be clear and direct
- [x] Give context (stack + constraints)
- [x] Break down steps (logical structure)
- [x] Use examples (response format + errors)

### Rewritten Round 2 Prompt
Create an authentication module for a web app.

Requirements:
- Email-based registration and login only (no username)
- Password policy: min 8 chars, at least 1 uppercase, 1 lowercase, 1 number, 1 special char
- Password management: change password + forgot/reset via email token

Tech Stack:
- Backend: Node.js + Express
- Database: MongoDB + Mongoose
- Frontend: basic HTML pages (no framework)

API Endpoints Required:
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/refresh
- POST /api/auth/logout
- GET /api/auth/me
- POST /api/auth/change-password
- POST /api/auth/forgot-password
- POST /api/auth/reset-password

Security:
- Hash passwords with bcrypt (cost factor 12)
- Use JWT access + refresh tokens
- Store refresh token in HttpOnly cookie

Error Response Example:

```json
{
  "success": false,
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "Invalid email or password"
  }
}
```

Success Criteria:
- User can register, login, request reset, reset password, and login with new password
- Old password fails after password change/reset
- Returns consistent JSON response shape

### Captured Output (Summary)
- AI daha az varsayim yapti, endpoint ve security davranislari daha net oldu.
- Cevaplar dogrudan istenen API kapsaminda geldi.

### Improvements from Round 1
- AI no longer assumed: temel endpoint seti ve parola kurallari
- Now includes: net API listesi + password policy + response formati
- Better handling of: error response consistency

### Quick Assessment
- Confidence Level: 8/10 (was 6/10 in Round 1)
- Assumptions Made by AI: Some
- Rework Needed: Minutes

---

## Round 3 (Maximum Precision)
### Comprehensive Round 3 Prompt
Implement production-oriented authentication for a Node.js + Express + MongoDB app.

Functional Scope:
1. Registration with email + password
2. Login with email + password
3. Refresh session using refresh token
4. Logout (invalidate refresh token)
5. Get current user profile (/me)
6. Change password (authenticated)
7. Forgot password (issue reset token by email)
8. Reset password (verify token, rotate sessions)

Technical Constraints:
- Runtime: Node.js (CommonJS)
- DB: MongoDB via Mongoose
- Hashing: bcrypt cost factor = 12
- Tokens: JWT access + refresh
- Session expiry target: 24 hours effective session policy
- Refresh token must be revocable (store token metadata or token version strategy)

Security Requirements:
- Rate limit login to 5 attempts/hour per IP
- Generic auth failure message: "Invalid email or password"
- Lockout/abuse message: "Too many attempts. Try again in 1 hour."
- Network error message (frontend): "Connection failed. Please try again."
- Do not leak whether email exists in forgot-password flow
- Invalidate active sessions after password change/reset

API Contract:
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/refresh
- POST /api/auth/logout
- GET /api/auth/me
- POST /api/auth/change-password
- POST /api/auth/forgot-password
- POST /api/auth/reset-password

Unified Response Format:

```json
{
  "success": true,
  "data": {
    "token": "<jwt>",
    "expiresIn": 86400,
    "user": {
      "id": "<id>",
      "email": "user@example.com"
    }
  }
}
```

```json
{
  "success": false,
  "error": {
    "code": "AUTH_ERROR",
    "message": "Invalid email or password"
  }
}
```

Required Behaviors:
- On successful login/register, return access token and set refresh token in HttpOnly cookie
- On password reset, old password must fail and new password must work
- On token refresh, rotate refresh token and revoke previous token

Deliverables:
1. Backend code
2. Basic frontend pages for register/login/forgot/reset/change password
3. .env.example with all required vars
4. README with run/test instructions
5. Smoke test checklist and sample requests

Acceptance Tests:
- Register -> Login -> Me -> Change Password -> Logout -> Login(new password) succeeds
- Forgot Password -> Reset Password -> Login(new reset password) succeeds
- Login with old password after change/reset fails with defined error

### Captured Output (Summary)
- En az varsayim ile, deployment'a yakin bir cikti uretti.
- Security, contract ve acceptance test beklentileri daha iyi karsilandi.

### Quick Assessment
Additional Techniques Applied:
- [x] Security requirements
- [x] Error scenarios
- [x] API endpoints defined
- [x] Success criteria
- [x] Data schemas
- [x] Performance constraints

Production Readiness:
- [ ] Could deploy as-is
- [x] Needs minor tweaks only
- [ ] Still needs significant work

Confidence Level: 9/10 (R1: 6/10, R2: 8/10)

---

## Compare and Measure
| Metric | Round 1 | Round 2 | Round 3 |
|---|---|---|---|
| Prompt Length | 1 line | 52 lines | 95 lines |
| Quality Score | 6/10 | 8/10 | 9/10 |
| Assumptions Made by AI | Many | Some | Few |
| Rework Needed | Hours/Minutes | Minutes | Minutes/Low |
| Production Ready? | No | No | Yes (minor tweaks) |

## Time Investment
- Round 1: 2 min prompt + 30 min fixing = 32 min total
- Round 2: 5 min prompt + 12 min fixing = 17 min total
- Round 3: 10 min prompt + 5 min fixing = 15 min total

## Key Insights
1. En buyuk etkiyi endpoint-contract + error format + acceptance criteria verdi.
2. Precision icin upfront daha fazla zaman harcamak, toplam sureyi dusurdu.
3. Gercek iste en cok feature implementation, bug fix ve Jira story yaziminda faydali.

## Precision Paradox
- Daha uzun prompt her zaman daha iyi degil.
- Ancak daha spesifik prompt = daha az belirsizlik = daha az rework.

Example math:
- Vague: 2 min prompt + 30 min debugging + 15 min explaining = 47 min
- Precise: 10 min prompt + 5 min verification = 15 min
- Net savings: 32 minutes

## Apply This Week
- [x] Feature implementation

Commit statement:
This week I will apply precision techniques to feature implementation and bug fixes.

---

## UI Screenshot Capture

The application UI was opened locally at http://localhost:3000 and the following screens were captured during the session:

- Home page
- Register page
- Login page
- Forgot Password page
- Dashboard page after successful login

Notes:
- Dashboard required authentication and was captured after logging in with a verified test account.
- Screenshots were successfully captured in the active chat session.
- The available screenshot tool does not expose a stable workspace file path for saving image files directly into the project folder, so the report records the captured pages and validation status instead of embedding local image files.

UI Validation Summary:
- Register screen loaded correctly.
- Login screen loaded correctly.
- Forgot Password screen loaded correctly.
- Dashboard screen loaded correctly after authentication.
