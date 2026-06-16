# HRMS Portal

Project folders are separated to avoid confusion:

```txt
HRMS Portal/
  frontend/   React + Vite app
  backend/    FastAPI app
```

## Frontend

Open and run frontend from:

```txt
frontend/
```

Commands:

```bash
cd frontend
npm run dev
```

Browser URL on laptop:

```txt
http://localhost:5173
```

Frontend API config:

```txt
frontend/.env
frontend/src/api/config.js
frontend/src/api/config.json
frontend/public/reset-password.html
```

Backend API used by frontend:

```txt
http://192.168.1.186:8001
```

## Backend

Open and run backend from:

```txt
backend/
```

Command:

```bash
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8001
```

Backend URL:

```txt
http://192.168.1.186:8001
```

Backend config:

```txt
backend/.env
backend/app/main.py
backend/app/database.py
backend/app/settings.py
```

## Database

Use only this PostgreSQL database:

```txt
PostgreSQL 18
Database: postgres
Schema: public
Table: users
```

Backend database URL:

```txt
postgresql+psycopg://postgres:1013@localhost:5432/postgres
```

## Design Link

```txt
https://www.figma.com/design/lT4a8eMEbBj1xxU5S2js1r/onboarding-Project?node-id=1389-4081&t=REvdv0Zlsj3aYJeu-1
```
