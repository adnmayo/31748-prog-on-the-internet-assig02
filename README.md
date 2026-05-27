# UTS Trip Tracking Service

## Project Summary
The UTS Trip Tracking Service is a web application that solves the problem of manually managing domestic flight trip details across scattered notes or apps. It gives users one place to add, view, edit, and delete upcoming trips with clear validation rules and structured storage. Users must register and log in before accessing their trips, with each account seeing only their own data. An admin account can log in to view all trips across all users. The interface is built around a table and modal workflow, while the backend enforces data validation, authentication, and role-based access control.

## Technical Stack
- Frontend: HTML5 + JavaScript (DOM rendering, modal interactions, Fetch API calls)
- Styling: Custom CSS (responsive layout, modern visual theme, interactive buttons/modals)
- Backend and routing: Node.js + Express with REST endpoints
- Authentication: JSON Web Tokens (JWT) for session management, bcryptjs for password hashing
- Data layer: MySQL, with normalized tables for cities, users, and trips
- Deployment: Not deployed in this assignment (locally viewed on localhost:3000)

## Feature List
- User registration and login with hashed passwords and JWT-based sessions
- Per-user trip isolation — each user only sees and manages their own trips
- View all trips in a sorted table loaded dynamically from the API
- Add a new trip through a modal form
- Edit an existing trip from the trip detail view
- Delete a trip with a confirmation prompt
- Live search bar that filters the trip table in real-time as the user types
- City validation to prevent identical origin and destination
- Server-side validation for required fields, seat count, and valid city IDs
- Admin view — a separate dashboard showing all trips across all users, accessible only with admin credentials

## Folder Structure
- `public/index.html` — Single-page interface: auth forms, user trip table, admin dashboard, and modals
- `public/style.css` — Global styles, responsive rules, modal/table/button/auth card design
- `public/js/main.js` — Frontend logic: auth state management, API calls, table rendering, live search, and modal behaviour
- `server.js` — Entry point; opens the database connection then starts the HTTP server
- `src/app.js` — Express app factory; registers middleware and mounts all route groups
- `src/db/connection.js` — MySQL connection factory and connection helper
- `src/middleware/auth.js` — JWT verification middleware (`authenticateToken`) and admin guard (`requireAdmin`)
- `src/routes/auth.js` — Public auth endpoints: `POST /api/auth/register` and `POST /api/auth/login`
- `src/routes/cities.js` — `GET /api/cities` (protected)
- `src/routes/bookings.js` — CRUD endpoints for trips scoped to the logged-in user (protected)
- `src/routes/admin.js` — `GET /api/admin/bookings` returning all trips with username (admin-only)
- `scripts/create-admin.js` — One-time seed script to create the admin user
- `mysql/schema.sql` — Database schema: cities, users, and trips tables plus a view definition
- `package.json` — Node project metadata, dependencies, and npm scripts

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | None | Create a new user account |
| POST | `/api/auth/login` | None | Log in and receive a JWT |
| GET | `/api/cities` | JWT | List all available cities |
| GET | `/api/bookings` | JWT | List the logged-in user's trips |
| POST | `/api/bookings` | JWT | Add a new trip |
| PUT | `/api/bookings/:id` | JWT | Update a trip |
| DELETE | `/api/bookings/:id` | JWT | Delete a trip |
| GET | `/api/admin/bookings` | JWT + Admin | List all trips across all users |

## Quick Start (Local)
1. Install dependencies:
	```
	npm install
	```
2. Create the database and tables:
	```
	source mysql/schema.sql
	```
3. Update database credentials if needed:
	- Edit `src/db/connection.js`
4. Create the admin user:
	```
	npm run create-admin
	```
	Default credentials: username `admin`, password `admin1234`
5. Start the server:
	```
	npm start
	```
6. Open in browser:
	```
	http://localhost:3000
	```
