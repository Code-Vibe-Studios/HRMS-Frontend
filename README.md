# HRMS Frontend (Multi-Tenant SaaS)

Production-grade React frontend for a multi-tenant HRMS platform with JWT authentication, role-based access control, and API-driven workflows.

## Tech Stack

- React 18+
- TypeScript
- Vite
- React Router v6
- Axios
- Zustand
- TanStack React Query
- Tailwind CSS
- Zod + React Hook Form
- JWT auth flow

## Project Structure

```
src/
  api/
    axios.ts
  auth/
    authStore.ts
    useAuth.ts
  components/
    Layout.tsx
    ProtectedRoute.tsx
    RoleGuard.tsx
    Table.tsx
    Modal.tsx
    PasswordChangeForm.tsx
    FirstLoginPasswordModal.tsx
  pages/
    LoginPage.tsx
    TenantPage.tsx
    UsersPage.tsx
    LeavesPage.tsx
    ProfilePage.tsx
  services/
    authService.ts
    tenantService.ts
    userService.ts
    leaveService.ts
    profileService.ts
  types/
    index.ts
  utils/
    date.ts
    error.ts
    role.ts
  App.tsx
  main.tsx
```

## Environment

Create environment files in project root:

```bash
.env
VITE_API_BASE_URL=http://localhost:8080

.env.development
VITE_API_BASE_URL=http://localhost:8080

.env.production
VITE_API_BASE_URL=https://api.hrms.codevibestudios.com
```

The app fails fast if `VITE_API_BASE_URL` is missing.

### Backend Local DB (for local backend setup)

Database credentials are configured in the **backend service**, not in this frontend app.

Typical Spring datasource settings on backend:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/<your_db_name>
spring.datasource.username=root
spring.datasource.password=<your_local_password>
```

Keep real passwords out of committed frontend files (`.env`, `.env.production`).

## Setup & Run

```bash
npm install
npm run dev
```

App runs at: [http://localhost:5173](http://localhost:5173)

## Build

```bash
npm run build
npm run preview
```

## Authentication

- Login API: `POST /auth/login`
- Login payload supports `tenantCode` (for non-superadmin users)
- Auth state stored in Zustand:
  - `token`
  - `userId`
  - `role`
  - `tenantCode`
  - `databaseName`
  - `isFirstLogin`
- Token persisted in `localStorage`
- Axios request interceptor injects: `Authorization: Bearer <token>`
- Axios response interceptor handles `401` globally and redirects to `/login`

## Role-Based Routes

- `/login` → public
- `/tenants` → `SUPER_ADMIN`
- `/users` → `ADMIN`, `HR`
- `/leave` → `ADMIN`, `HR`, `EMPLOYEE`
- `/profile` → all authenticated roles

`ProtectedRoute` enforces authentication. `RoleGuard` enforces role authorization.

## Page Features

### Login

- Fields: `email`, `password`, `tenantCode`
- `tenantCode` is required for non-superadmin users
- Includes SUPER_ADMIN toggle to make tenant code optional
- Stores auth payload in global state
- Redirect rules:
  - `SUPER_ADMIN` → `/tenants`
  - Others → `/dashboard`

### First Login Password Change

- If `isFirstLogin = true`, a blocking modal is shown after login
- Navigation is disabled until password is changed
- API call: `PUT /profile/password`

### Users (ADMIN/HR)

- List users from `GET /users`
- Displays business user ID (e.g., `ACME-0001`)
- Hides UUID exposure in UI
- Create user via modal: `POST /users`
  - Supports optional `joiningDate`
- Edit user via modal: `PUT /users/{id}`
- Edit permission is ADMIN-only (HR cannot edit)

### Tenants (SUPER_ADMIN)

- Create tenant requires:
  - `name`
  - `tenantCode`
  - `adminEmail`
  - `adminPassword`
  - `adminDesignation`
- Calls `POST /tenants`

### Leaves (ADMIN/HR/EMPLOYEE)

- Route: `/leave`
- Legacy `/leaves` URLs redirect to `/leave`
- ADMIN can configure leave types from `GET /leave-types`, `POST /leave-types`, and
  `PUT /leave-types/{id}`
- HR and EMPLOYEE see only leave balance cards from `GET /leave-balance/me`
- Apply leave form:
  - `fromDate`
  - `toDate`
  - `leaveTypeId`
  - `assignedToUserId`
- Calls `POST /leaves`
- Leave policy APIs:
  - `GET /leave-types`
  - `GET /leave-balance/me`
- Apply rules in UI:
  - `EMPLOYEE` enters HR approver user ID
  - `HR` can assign only to `ADMIN`
  - self-assignment is blocked
- `ADMIN` can review leaves but cannot apply leave
- Table includes `userId`, `fromDate`, `toDate`, `status`, `assignedTo`
- Approval actions shown only when:
  - current user is assignee
  - leave status is `PENDING`
- Status update API: `PUT /leaves/{id}/status`

### Profile

- Route: `/profile`
- Shows:
  - `email`
  - `role`
  - `designation`
- Editable:
  - password (`oldPassword`, `newPassword`, `confirmPassword`)
- API call: `PUT /profile/password`

## Error Handling

- API errors handled from backend format:

```json
{
  "timestamp": "...",
  "status": 400,
  "error": "...",
  "message": "...",
  "path": "..."
}
```

- Surface errors via:
  - toast notifications
  - inline form-level and field-level errors

## Security Notes

- Password is never stored in state or localStorage
- JWT token is persisted in localStorage
- Auto-logout on API 401 responses
