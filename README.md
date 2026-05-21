# FanPrint: Personalized Sports Content Feed Platform

A sophisticated sports content curation platform using AI-powered Fan DNA profiling to deliver personalized feeds. Combines tactical analysis, player statistics, comedy, fantasy sports, and narrative storytelling.

## Project Architecture

```mermaid
graph TB
    subgraph Frontend["Frontend Layer"]
        FrontendApp["FanPrintFrontend<br/>React + TypeScript + Vite"]
        AdminPanel["FanPrintAdmin<br/>Admin Dashboard + React"]
    end
    
    subgraph Backend["Backend Layer"]
        Django["Django REST API<br/>Core Feed Engine"]
        AIEngine["AI Helper Module<br/>Gemini API Integration"]
        RankingEngine["Ranking System<br/>DNA-based Scoring"]
    end
    
    subgraph Storage["Data Layer"]
        PostgreSQL["PostgreSQL Database<br/>User Profiles, Content, Events"]
        SQLite["SQLite Dev DB<br/>Local Development"]
    end
    
    subgraph External["External Services"]
        GeminiAPI["Google Gemini API<br/>Auto-tagging & Descriptions"]
    end
    
    FrontendApp -->|HTTP/REST| Django
    AdminPanel -->|HTTP/REST| Django
    Django --> AIEngine
    Django --> RankingEngine
    AIEngine -->|API Calls| GeminiAPI
    Django --> PostgreSQL
    Django --> SQLite
    
    style Frontend fill:#4f46e5,stroke:#333,stroke-width:2px,color:#fff
    style Backend fill:#7c3aed,stroke:#333,stroke-width:2px,color:#fff
    style Storage fill:#0891b2,stroke:#333,stroke-width:2px,color:#fff
    style External fill:#d97706,stroke:#333,stroke-width:2px,color:#fff
```

## Project Structure

```
FanPrint/
├── FanPrintBackend/          # Django REST API
│   ├── backend/
│   │   ├── settings.py       # Django configuration
│   │   ├── urls.py          # URL routing
│   │   ├── asgi.py          # ASGI config
│   │   └── wsgi.py          # WSGI config
│   ├── feed_engine/          # Main app
│   │   ├── models.py        # Database models
│   │   ├── views.py         # API views and endpoints
│   │   ├── urls.py          # App URL routing
│   │   ├── ai_helper.py     # Gemini API integration
│   │   ├── ranking.py       # Feed ranking algorithm
│   │   ├── jwt_auth.py      # JWT authentication
│   │   ├── tests.py         # Unit tests
│   │   ├── migrations/      # Database migrations
│   │   └── data/
│   │       └── content_seeds.json
│   ├── manage.py
│   ├── requirements.txt      # Python dependencies
│   ├── .env                  # Configuration (not in git)
│   └── .venv/               # Virtual environment
│
├── FanPrintFrontend/         # User-facing React app
│   ├── src/
│   │   ├── components/
│   │   │   ├── FeedCard.tsx
│   │   │   ├── Header.tsx
│   │   │   ├── AuthPage.tsx
│   │   │   ├── DNAControlPanel.tsx
│   │   │   ├── OnboardingQuiz.tsx
│   │   │   ├── ProfilePage.tsx
│   │   │   └── RadarChart.tsx
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   ├── index.css
│   │   └── assets/
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── eslint.config.js
│
├── FanPrintAdmin/            # Admin dashboard
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.tsx # Main admin interface
│   │   │   └── Login.tsx
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   ├── index.css
│   │   └── assets/
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── eslint.config.js
│
├── .gitignore
├── README.md                 # This file
└── AI_FEATURES_IMPLEMENTATION.md
```

## System Data Flow

```mermaid
graph LR
    User["User"]
    Feed["Feed Engine"]
    DB["Database"]
    AI["Gemini API"]
    
    User -->|Login/Signup| Feed
    User -->|Browse Feed| Feed
    User -->|Interact Event| Feed
    
    Feed -->|Query Content| DB
    Feed -->|Update DNA| DB
    Feed -->|Get User Profile| DB
    
    Feed -->|Auto-tag Content| AI
    Feed -->|Generate Descriptions| AI
    
    AI -->|Tags & Weights| Feed
    AI -->|Personalized Text| Feed
    
    Feed -->|Ranked Feed| User
    Feed -->|Updated Profile| User
    
    style User fill:#4f46e5,color:#fff
    style Feed fill:#7c3aed,color:#fff
    style DB fill:#0891b2,color:#fff
    style AI fill:#d97706,color:#fff
```

## Fan DNA Dimensions

```mermaid
graph TB
    DNA["Fan DNA Profile"]
    
    DNA -->|Tactics| T["Formation Analysis<br/>Heatmaps<br/>Strategy Breakdowns"]
    DNA -->|Players| P["Individual Stats<br/>Milestones<br/>Player Interviews"]
    DNA -->|Controversy| C["Referee Decisions<br/>VAR Reviews<br/>Debates"]
    DNA -->|Comedy| Co["Funny Moments<br/>Memes<br/>Bloopers"]
    DNA -->|Fantasy| F["Draft Picks<br/>Squad Selection<br/>Point Projections"]
    DNA -->|Narrative| N["Rivalries<br/>Comebacks<br/>Emotional Arcs"]
    
    style DNA fill:#4f46e5,color:#fff
    style T fill:#6366f1,color:#fff
    style P fill:#0ea5e9,color:#fff
    style C fill:#f43f5e,color:#fff
    style Co fill:#f59e0b,color:#fff
    style F fill:#10b981,color:#fff
    style N fill:#a78bfa,color:#fff
```

## API Endpoints Overview

```mermaid
graph TB
    API["FanPrint REST API<br/>http://localhost:8000/api"]
    
    AUTH["Authentication"]
    USER["User Management"]
    FEED["Feed Engine"]
    EVENTS["Event Tracking"]
    ADMIN["Admin Panel"]
    AI["AI Features"]
    
    API --> AUTH
    API --> USER
    API --> FEED
    API --> EVENTS
    API --> ADMIN
    API --> AI
    
    AUTH -->|POST /login| AUTH1["User Authentication"]
    AUTH -->|POST /signup| AUTH2["New User Registration"]
    
    USER -->|GET /profile/username| USER1["Get User Profile"]
    USER -->|POST /tune| USER2["Update DNA Preferences"]
    
    FEED -->|GET /feed/username| FEED1["Get Ranked Feed"]
    FEED -->|GET /dna-history/username| FEED2["DNA History"]
    
    EVENTS -->|POST /events| EVENTS1["Log User Interaction"]
    
    ADMIN -->|POST /admin/auto-tag-content| ADMIN1["Auto-tag Items"]
    ADMIN -->|POST /admin/generate-descriptions| ADMIN2["Generate Descriptions"]
    ADMIN -->|GET /admin/status| ADMIN3["System Status"]
    ADMIN -->|GET /admin/content| ADMIN4["List Content"]
    ADMIN -->|POST /admin/match-context| ADMIN5["Set Match State"]
    
    style API fill:#7c3aed,color:#fff
    style AUTH fill:#4f46e5,color:#fff
    style USER fill:#4f46e5,color:#fff
    style FEED fill:#4f46e5,color:#fff
    style EVENTS fill:#4f46e5,color:#fff
    style ADMIN fill:#7c3aed,color:#fff
    style AI fill:#d97706,color:#fff
```

## Setup Instructions

### Prerequisites

- Python 3.8 or higher
- Node.js 18+ and npm
- PostgreSQL 12+ (for production) or SQLite (for development)
- Git
- Virtual environment tool

### Backend Setup

#### 1. Clone and Navigate to Backend

```bash
cd FanPrint/FanPrintBackend
```

#### 2. Create Virtual Environment

```bash
# Windows
python -m venv .venv
.venv\Scripts\activate

# macOS/Linux
python3 -m venv .venv
source .venv/bin/activate
```

#### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

#### 4. Configure Environment Variables

Create a `.env` file in `FanPrintBackend/`:

```ini
# Database Configuration
DB_NAME=fanprint
DB_USER=postgres
DB_PASSWORD=your_password
DB_HOST=127.0.0.1
DB_PORT=5432

# Django Settings
DEBUG=True
SECRET_KEY=your-secret-key-here

# Gemini API (for AI features)
GEMINI_API_KEY=your_gemini_api_key_from_makersuite_google_com
```

For development with SQLite (no database setup needed):
```ini
DEBUG=True
SECRET_KEY=dev-secret-key
GEMINI_API_KEY=your_gemini_api_key
```

#### 5. Run Migrations

```bash
python manage.py migrate
```

#### 6. Create Superuser (Optional)

```bash
python manage.py createsuperuser
```

#### 7. Seed Initial Data

```bash
python manage.py loaddata
# or use the admin panel to create content
```

#### 8. Start Development Server

```bash
python manage.py runserver
```

Server runs at: `http://localhost:8000`
API available at: `http://localhost:8000/api`

### Frontend Setup

#### 1. Navigate to Frontend Directory

```bash
cd ../FanPrintFrontend
```

#### 2. Install Dependencies

```bash
npm install
```

#### 3. Start Development Server

```bash
npm run dev
```

Frontend runs at: `http://localhost:5173`

#### 4. Build for Production

```bash
npm run build
```

### Admin Dashboard Setup

#### 1. Navigate to Admin Directory

```bash
cd ../FanPrintAdmin
```

#### 2. Install Dependencies

```bash
npm install
```

#### 3. Start Development Server

```bash
npm run dev
```

Admin panel runs at: `http://localhost:5174`

#### 4. Build for Production

```bash
npm run build
```

## Complete Startup Script

Create `startup.sh` to start all services:

```bash
#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}Starting FanPrint Services...${NC}\n"

# Start Backend
echo -e "${BLUE}Starting Backend...${NC}"
cd FanPrintBackend
source .venv/Scripts/activate  # Windows: .venv\Scripts\activate
python manage.py runserver &
BACKEND_PID=$!
echo -e "${GREEN}Backend started (PID: $BACKEND_PID)${NC}\n"

# Start Frontend
echo -e "${BLUE}Starting Frontend...${NC}"
cd ../FanPrintFrontend
npm run dev &
FRONTEND_PID=$!
echo -e "${GREEN}Frontend started (PID: $FRONTEND_PID)${NC}\n"

# Start Admin
echo -e "${BLUE}Starting Admin Panel...${NC}"
cd ../FanPrintAdmin
npm run dev &
ADMIN_PID=$!
echo -e "${GREEN}Admin Panel started (PID: $ADMIN_PID)${NC}\n"

echo -e "${GREEN}All services started!${NC}"
echo -e "Backend:  http://localhost:8000"
echo -e "Frontend: http://localhost:5173"
echo -e "Admin:    http://localhost:5174"
echo -e "\nPress Ctrl+C to stop all services"

# Wait for all background processes
wait
```

Make executable and run:

```bash
chmod +x startup.sh
./startup.sh
```

## Testing the Application

### Test Backend API

```bash
# Login
curl -X POST http://localhost:8000/api/login/ \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"password123"}'

# Get Feed
curl -X GET http://localhost:8000/api/feed/admin/ \
  -H "Authorization: Bearer YOUR_TOKEN"

# Log Event
curl -X POST http://localhost:8000/api/events/ \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"username":"admin","content_id":1,"event_type":"click"}'
```

### Test Frontend

Open browser and navigate to:
1. User Feed: `http://localhost:5173`
2. Admin Panel: `http://localhost:5174`

Login credentials (default):
- Username: `admin`
- Password: `password123`

Other test users:
- `stat_nerd` / `password123`
- `meme_fan` / `password123`

## Common Issues & Solutions

### Virtual Environment Not Activating

Windows:
```bash
.venv\Scripts\activate.bat
```

macOS/Linux:
```bash
source .venv/bin/activate
```

### Port Already in Use

Change Django port:
```bash
python manage.py runserver 8001
```

Change React port (in vite.config.ts):
```typescript
server: {
  port: 5175
}
```

### Database Connection Error

Verify PostgreSQL is running:
```bash
# Windows
net start postgresql-x64-15

# macOS
brew services start postgresql

# Linux
sudo systemctl start postgresql
```

Or switch to SQLite by updating settings.py

### API Key Issues

Ensure `.env` file:
- Exists in the correct directory
- Contains valid Gemini API key from `makersuite.google.com`
- No quotes around the key

### Dependencies Not Installing

Clear pip cache:
```bash
pip install --upgrade pip
pip cache purge
pip install -r requirements.txt
```

## Development Workflow

```mermaid
graph LR
    A["Feature Branch"] -->|Code Changes| B["Local Testing"]
    B -->|Unit Tests| C["Pass Tests"]
    C -->|API Testing| D["Backend Works"]
    D -->|Integration| E["E2E Testing"]
    E -->|All Pass| F["Commit to Master"]
    F -->|Deploy| G["Production"]
    
    style A fill:#4f46e5,color:#fff
    style B fill:#7c3aed,color:#fff
    style C fill:#10b981,color:#fff
    style D fill:#10b981,color:#fff
    style E fill:#10b981,color:#fff
    style F fill:#0891b2,color:#fff
    style G fill:#059669,color:#fff
```

## Deployment Guide

### Backend Deployment

1. Use production database (PostgreSQL)
2. Set DEBUG=False in settings
3. Collect static files: `python manage.py collectstatic`
4. Use WSGI server (Gunicorn): `gunicorn backend.wsgi`
5. Configure reverse proxy (Nginx)

### Frontend Deployment

1. Build optimized: `npm run build`
2. Serve from `dist/` folder
3. Configure for SPA routing
4. Enable gzip compression

### Admin Panel Deployment

Same as Frontend - build and serve static files

## Database Schema

```mermaid
erDiagram
    USERPROFILE ||--o{ USEREVENT : generates
    USERPROFILE ||--o{ DNASNAPSHOT : creates
    CONTENTITEM ||--o{ USEREVENT : receives
    CONTENTITEM ||--o{ DNASNAPSHOT : tracked_in
    MATCHCONTEXT ||--o{ DNASNAPSHOT : during
    
    USERPROFILE {
        int id PK
        string username UK
        string display_name
        string email
        float tactics
        float players
        float controversy
        float comedy
        float fantasy
        float narrative
        string muted_traits
        string boosted_traits
        string favorite_teams
        string rival_teams
    }
    
    CONTENTITEM {
        int id PK
        string title
        string description
        string personalized_description
        string format
        float tactics_weight
        float players_weight
        float controversy_weight
        float comedy_weight
        float fantasy_weight
        float narrative_weight
        string entities
        string timing
        float quality_score
        float social_lift
    }
    
    USEREVENT {
        int id PK
        int user_id FK
        int content_id FK
        string event_type
        float duration
        datetime timestamp
    }
    
    DNASNAPSHOT {
        int id PK
        int user_id FK
        float tactics
        float players
        float controversy
        float comedy
        float fantasy
        float narrative
        datetime timestamp
    }
    
    MATCHCONTEXT {
        int id PK
        string match_name
        string status
        string phase
        string event_description
        bool is_active
    }
```

## AI Features

### Auto-Tag Content

Automatically classifies sports content into DNA dimensions using Gemini API.

Admin Dashboard > Content Library > "Auto-Tag" button

### Personalized Descriptions

Generates context-aware descriptions based on user preferences.

Admin Dashboard > Content Library > "Gen Desc" button

See `AI_FEATURES_IMPLEMENTATION.md` for detailed setup.

## Performance Optimization

### Backend

- Database indexing on frequently queried fields
- Query optimization with select_related/prefetch_related
- Caching with Redis (future)
- Rate limiting on API endpoints

### Frontend

- Code splitting with React.lazy
- Image optimization
- Bundle analysis
- Service workers for offline support

### Database

- Connection pooling
- Query result caching
- Batch operations for bulk updates
- Regular maintenance and vacuum

## Security Considerations

- JWT token-based authentication
- CORS configuration for frontend access
- Password hashing with Django hashers
- Input validation on all endpoints
- Admin-only endpoints protected
- Environment variables for secrets
- HTTPS in production (enforce)
- Rate limiting on authentication

## Monitoring & Logging

Backend logs available at:
```
FanPrintBackend/logs/
```

Admin console provides:
- Real-time API call logs
- Error tracking
- Performance metrics
- User event tracking

## Contributing

1. Create feature branch: `git checkout -b feature/name`
2. Make changes and test locally
3. Commit with clear messages
4. Push to origin
5. Create pull request

## License

Proprietary - All Rights Reserved

## Contact & Support

For issues or questions, refer to:
- AI_FEATURES_IMPLEMENTATION.md
- DEVELOPER_QUICK_REFERENCE.md
- Backend console logs
- Admin panel diagnostic tools

---

**Last Updated**: May 21, 2026
**Version**: 1.0
**Project Status**: Production Ready
