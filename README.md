# Disaster Relief Management Portal

A full-stack disaster-response coordination portal for NGOs.

- **Frontend**: vanilla HTML / CSS / JavaScript (no external libraries)
- **Backend**: Node.js + Express + MongoDB (Mongoose)

## Project Structure

```
.
├── index.html              # Frontend entry
├── styles.css              # Frontend styles
├── script.js               # Frontend logic (auth, dashboard, kanban, modals)
└── iefops-backend/         # Express + MongoDB REST API
    ├── config/db.js
    ├── middleware/error.js
    ├── models/
    │   ├── Task.js
    │   └── Volunteer.js
    ├── routes/
    │   ├── task.routes.js
    │   └── volunteer.routes.js
    ├── controllers/
    │   ├── task.controller.js
    │   └── volunteer.controller.js
    ├── server.js
    └── package.json
```

## Frontend — Run Locally

From the project root:

```bash
python -m http.server 5500
```

Then open: `http://localhost:5500/index.html`

### Features
- Admin Sign Up / Login (session persisted in `localStorage`)
- Sidebar SPA with three views: **Dashboard**, **Operations** (Kanban), **Volunteers**
- Dashboard stats + priority distribution + recent tasks/volunteers
- Operations: search + priority filter pills + Kanban (Pending / Active / Completed)
- Status badge cycles `Pending → Active → Completed`
- Floating Action Button (FAB) to create tasks
- Validation: title min 5, description max 200 with live counter, email format, ≥1 skill
- Assign / Unassign volunteers (availability auto-toggles)
- Delete with CSS-only fade + collapse animation
- Modal focus trap, ESC to close, focus restore

## Backend — Run Locally

```bash
cd iefops-backend
npm install
cp .env.example .env
npm run dev
```

Default API: `http://localhost:5000`

See [`iefops-backend/README.md`](iefops-backend/README.md) for full endpoint docs.

### Endpoints
- `GET/POST /api/tasks`, `GET/PUT/DELETE /api/tasks/:id`
- `PATCH /api/tasks/:id/status/cycle`
- `POST /api/tasks/:id/assign`, `POST /api/tasks/:id/unassign`
- `GET/POST /api/volunteers`, `GET/PUT/DELETE /api/volunteers/:id`
- `PATCH /api/volunteers/:id/availability`

## Defined Skill Set

`First Aid` · `Logistics` · `Medical` · `Engineering` · `Search & Rescue` · `Communication` · `Water & Sanitation`
