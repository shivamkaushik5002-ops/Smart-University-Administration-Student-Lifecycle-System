# University Management System — Frontend

## Setup & Run

```bash
npm install
npm run dev
```

Open browser at: **http://localhost:3000**

## Requirements
- Node.js 18+
- Backend running at http://localhost:8080
- Backend started with: `mvn clean spring-boot:run`

## Default Login Credentials
| Role | Username | Password |
|------|----------|----------|
| Admin | admin | admin123 |
| Student | Register via /register page | (admin must approve) |
| Faculty | Created by Admin in dashboard | (set by admin) |

## Complete Workflow
1. Login as **admin** → go to Admin Dashboard
2. Create a **Department** (Departments tab)
3. Add a **Faculty** member (Faculty tab) 
4. Create a **Course** and assign faculty (Courses tab)
5. Student **registers** at /register page
6. Admin **approves** student in Reports tab
7. Student **logs in** and enrolls in courses
8. Faculty **marks attendance** and **uploads marks**
9. Student views attendance, marks, and downloads marksheet

## Tech Stack
- React 18 + Vite
- React Router DOM v6
- Axios
- Plain CSS
