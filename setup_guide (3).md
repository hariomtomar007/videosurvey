# Setup Guide - Video Survey Platform

## Complete Installation Steps

### Step 1: Prerequisites Check

Ensure you have:
- ✅ Docker Desktop installed and running
- ✅ Git installed
- ✅ Text editor (VS Code recommended)
- ✅ Ports 3000, 8000, 5432 available
- ✅ Modern browser (Chrome, Firefox, Edge)

### Step 2: Clone & Setup Project Structure

```bash
# Create project directory
mkdir video-survey-platform
cd video-survey-platform

# Initialize git
git init

# Create backend structure
mkdir -p backend/app
mkdir -p backend/media/{videos,images,exports}

# Create frontend structure
mkdir -p frontend/app/{admin/create,survey/[id]}
mkdir -p frontend/components
```

### Step 3: Backend Files

Create the following files in `backend/`:

**backend/requirements.txt**
```
fastapi==0.109.0
uvicorn[standard]==0.27.0
sqlalchemy==2.0.25
psycopg2-binary==2.9.9
pydantic==2.5.3
python-multipart==0.0.6
user-agents==2.2.0
requests==2.31.0
```

**backend/Dockerfile**
```dockerfile
FROM python:3.11-slim

WORKDIR /app

RUN apt-get update && apt-get install -y \
    gcc \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .
RUN mkdir -p media/videos media/images media/exports

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

Copy the following Python files (provided earlier):
- `backend/app/main.py`
- `backend/app/models.py`
- `backend/app/schemas.py`
- `backend/app/database.py`
- `backend/app/utils.py`

Create `backend/app/__init__.py` (empty file).

### Step 4: Frontend Files

**frontend/package.json**
```json
{
  "name": "video-survey-frontend",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start"
  },
  "dependencies": {
    "next": "14.1.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "@vladmandic/face-api": "^1.7.12"
  },
  "devDependencies": {
    "@types/node": "^20.11.5",
    "@types/react": "^18.2.48",
    "@types/react-dom": "^18.2.18",
    "autoprefixer": "^10.4.17",
    "postcss": "^8.4.33",
    "tailwindcss": "^3.4.1",
    "typescript": "^5.3.3"
  }
}
```

**frontend/Dockerfile**
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "run", "dev"]
```

**frontend/next.config.js**
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
}

module.exports = nextConfig
```

**frontend/postcss.config.js**
```javascript
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

Copy the following TypeScript files (provided earlier):
- `frontend/tsconfig.json`
- `frontend/tailwind.config.ts`
- `frontend/app/layout.tsx`
- `frontend/app/page.tsx`
- `frontend/app/globals.css`
- `frontend/app/admin/create/page.tsx`
- `frontend/app/survey/[id]/page.tsx`
- `frontend/components/SurveyTaker.tsx`

### Step 5: Docker Compose Configuration

**docker-compose.yml** (in root directory)
```yaml
version: '3.8'

services:
  db:
    image: postgres:15-alpine
    container_name: videosurvey_db
    environment:
      POSTGRES_USER: user
      POSTGRES_PASSWORD: password
      POSTGRES_DB: survey_db
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U user"]
      interval: 5s
      timeout: 5s
      retries: 5

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: videosurvey_backend
    environment:
      DATABASE_URL: postgresql://user:password@db:5432/survey_db
    volumes:
      - ./backend/media:/app/media
      - ./backend/app:/app/app
    ports:
      - "8000:8000"
    depends_on:
      db:
        condition: service_healthy
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: videosurvey_frontend
    environment:
      NEXT_PUBLIC_API_URL: http://localhost:8000
    ports:
      - "3000:3000"
    depends_on:
      - backend
    volumes:
      - ./frontend:/app
      - /app/node_modules
      - /app/.next

volumes:
  postgres_data:
```

### Step 6: Additional Configuration Files

**frontend/.gitignore**
```
node_modules/
.next/
out/
build/
*.log
.env*.local
```

**backend/.gitignore**
```
__pycache__/
*.py[cod]
*$py.class
venv/
media/videos/*
media/images/*
media/exports/*
!media/videos/.gitkeep
!media/images/.gitkeep
!media/exports/.gitkeep
```

**Root .gitignore**
```
.DS_Store
*.swp
*.swo
.env
.env.local
```

### Step 7: Create Placeholder Files

```bash
# Backend media directories
touch backend/media/videos/.gitkeep
touch backend/media/images/.gitkeep
touch backend/media/exports/.gitkeep
```

### Step 8: Build and Run

```bash
# Build containers
docker-compose build

# Start all services
docker-compose up

# Or run in detached mode
docker-compose up -d
```

### Step 9: Verify Installation

1. **Check containers are running:**
```bash
docker ps
```

You should see 3 containers:
- videosurvey_frontend
- videosurvey_backend
- videosurvey_db

2. **Check backend health:**
```bash
curl http://localhost:8000
```

Expected response: `{"message": "Video Survey Platform API", "status": "running"}`

3. **Check frontend:**
Open browser to http://localhost:3000

4. **Check API docs:**
Open http://localhost:8000/docs

### Step 10: Test Complete Flow

1. **Create a survey:**
   - Go to http://localhost:3000/admin/create
   - Enter title: "Test Survey"
   - Add 5 questions:
     - "Are you in a well-lit room?"
     - "Do you consent to video recording?"
     - "Can you see the camera clearly?"
     - "Are you alone in the room?"
     - "Is the audio working properly?"
   - Click "Create & Publish Survey"
   - Copy the survey URL

2. **Take the survey:**
   - Open the survey URL in a new tab
   - Allow camera access when prompted
   - Wait for face detection (green indicator)
   - Answer all 5 questions
   - Verify completion screen appears

3. **Export data:**
   - Get submission ID from database or logs
   - Download export:
   ```bash
   curl http://localhost:8000/api/submissions/{submission_id}/export -o submission.zip
   ```
   - Unzip and verify contents:
     - metadata.json
     - videos/ folder with recordings
     - images/ folder with face snapshots

## Troubleshooting

### Port Already in Use

```bash
# Check what's using the port
lsof -i :3000
lsof -i :8000
lsof -i :5432

# Kill the process or change ports in docker-compose.yml
```

### Camera Not Working

1. Ensure you're using HTTPS or localhost
2. Check browser permissions
3. Try different browser
4. Check if another app is using the camera

### Face Detection Not Loading

1. Check browser console for errors
2. Verify face-api.js models are loading from CDN
3. Try clearing browser cache
4. Check network tab for failed requests

### Database Connection Failed

```bash
# Check database is running
docker-compose logs db

# Restart database
docker-compose restart db

# Reset database
docker-compose down -v
docker-compose up -d
```

### Backend Errors

```bash
# View backend logs
docker-compose logs backend

# Restart backend
docker-compose restart backend

# Rebuild backend
docker-compose build backend
docker-compose up backend
```

### Frontend Not Loading

```bash
# View frontend logs
docker-compose logs frontend

# Clear Next.js cache
docker-compose exec frontend rm -rf .next

# Rebuild frontend
docker-compose build frontend
docker-compose up frontend
```

## Development Tips

### Hot Reload

Both frontend and backend support hot reload:
- Frontend: Changes to `.tsx` files will auto-reload
- Backend: Changes to `.py` files will auto-reload

### Database Access

```bash
# Connect to PostgreSQL
docker-compose exec db psql -U user -d videosurvey

# List tables
\dt

# Query submissions
SELECT * FROM survey_submissions;

# Exit
\q
```

### View Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f db
```

### Stop Services

```bash
# Stop all
docker-compose down

# Stop and remove volumes (WARNING: deletes database data)
docker-compose down -v
```

## Next Steps

1. Review the README.md for full documentation
2. Check API documentation at http://localhost:8000/docs
3. Explore the code architecture
4. Customize for your specific needs
5. Deploy to production (see deployment guide)

## Production Deployment

### Environment Variables

Create production `.env` files:

**backend/.env.production**
```
DATABASE_URL=postgresql://user:secure_password@prod_host:5432/survey_db
ALLOWED_ORIGINS=https://yourdomain.com
```

**frontend/.env.production**
```
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
```

### Security Considerations

1. **HTTPS Required**: Camera access requires HTTPS in production
2. **Strong Database Password**: Change default password
3. **CORS Configuration**: Restrict allowed origins
4. **Rate Limiting**: Add rate limiting to APIs
5. **File Size Limits**: Implement upload size limits
6. **Input Validation**: Validate all user inputs
7. **Authentication**: Add admin authentication
8. **Backup Strategy**: Regular database backups

## Support

For issues:
1. Check logs first
2. Review troubleshooting section
3. Check GitHub issues
4. Create new issue with logs and error details

Happy surveying! 🎥📊
