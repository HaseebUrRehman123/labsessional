# IEFOps Backend — Disaster Relief Management Portal

Express + MongoDB REST API for the Disaster Relief Management Portal.

## Folder Structure

```
iefops-backend/
├── config/
│   └── db.js                  # MongoDB connection
├── middleware/
│   └── error.js               # 404 + error handler
├── models/
│   ├── Task.js                # Task schema
│   └── Volunteer.js           # Volunteer schema
├── routes/
│   ├── task.routes.js         # CRUD for tasks + status + assign
│   └── volunteer.routes.js    # CRUD for volunteers + availability
├── controllers/
│   ├── task.controller.js
│   └── volunteer.controller.js
├── server.js
├── package.json
├── .env.example
└── README.md
```

## Setup

```bash
cd iefops-backend
npm install
cp .env.example .env       # then edit MONGO_URI if needed
npm run dev                # or: npm start
```

Default URL: `http://localhost:5000`

You need a running MongoDB instance. The default `MONGO_URI` is `mongodb://127.0.0.1:27017/iefops`.

## Environment Variables (.env)

```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/iefops
NODE_ENV=development
CORS_ORIGIN=*
```

## Defined Skill Set

`First Aid`, `Logistics`, `Medical`, `Engineering`, `Search & Rescue`, `Communication`, `Water & Sanitation`

## Endpoints

### Health

| Method | Path           | Description |
| ------ | -------------- | ----------- |
| GET    | `/`            | Service info |
| GET    | `/api/health`  | Health check |

### Tasks (`/api/tasks`)

| Method | Path                          | Description |
| ------ | ----------------------------- | ----------- |
| GET    | `/`                           | List all tasks. Query: `priority`, `status`, `search` |
| POST   | `/`                           | Create a task |
| GET    | `/:id`                        | Get one task |
| PUT    | `/:id`                        | Update a task |
| DELETE | `/:id`                        | Delete a task (frees assigned volunteers) |
| PATCH  | `/:id/status/cycle`           | Cycle status: Pending → Active → Completed |
| PATCH  | `/:id/status`                 | Set status (`{ "status": "Active" }`) |
| POST   | `/:id/assign`                 | Assign a volunteer (`{ "volunteerId": "..." }`) |
| POST   | `/:id/unassign`               | Unassign a volunteer (`{ "volunteerId": "..." }`) |

#### Create Task body

```json
{
  "title": "Distribute water in District 7",
  "description": "Coordinate water trucks and bottled water for 200 families.",
  "priority": "Critical",
  "minVolunteers": 4,
  "requiredSkills": ["Logistics", "Water & Sanitation"]
}
```

Validation:
- `title` required, min 5 chars
- `description` required, max 200 chars
- `priority` ∈ `Critical | High | Medium`
- `minVolunteers` integer ≥ 1
- `requiredSkills[]` must be from the defined skill set

### Volunteers (`/api/volunteers`)

| Method | Path                           | Description |
| ------ | ------------------------------ | ----------- |
| GET    | `/`                            | List volunteers. Query: `availability`, `search` |
| POST   | `/`                            | Register a volunteer |
| GET    | `/:id`                         | Get one volunteer |
| PUT    | `/:id`                         | Update a volunteer |
| DELETE | `/:id`                         | Delete a volunteer (removes from tasks) |
| PATCH  | `/:id/availability`            | Set availability (`{ "availability": "On Task" }`) |

#### Register Volunteer body

```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "skills": ["First Aid", "Medical"]
}
```

Validation:
- `name` required
- `email` required, valid format, unique
- `skills[]` at least one, all from the defined set
- `availability` defaults to `Available`

## Quick test (curl)

```bash
# Create volunteer
curl -X POST http://localhost:5000/api/volunteers \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane","email":"jane@example.com","skills":["First Aid"]}'

# Create task
curl -X POST http://localhost:5000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Rescue ops","description":"Search & rescue","priority":"Critical","minVolunteers":2,"requiredSkills":["Search & Rescue"]}'

# Assign volunteer
curl -X POST http://localhost:5000/api/tasks/<TASK_ID>/assign \
  -H "Content-Type: application/json" \
  -d '{"volunteerId":"<VOLUNTEER_ID>"}'

# Cycle status
curl -X PATCH http://localhost:5000/api/tasks/<TASK_ID>/status/cycle
```
