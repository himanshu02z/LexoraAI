# Lexora AI

**Every word. Better.**

Lexora AI is a full-stack, production-quality AI-powered writing assistant that transforms everyday sentences into clear, polished, and impactful communication — while preserving your original meaning, facts, and intent.

---

## Key Features

- **Focused Writing Editor**: Live word & character counters, character limit indicator, paste button, clear button, sample prompts, and inline validation.
- **10 Writing Tones**: Professional, Casual, Friendly, Formal, Confident, Academic, Persuasive, Simple, Creative, and Humorous.
- **6 Improvement Modes**: Fix Grammar, Rewrite, Improve Clarity, Make Concise, Expand, and Enhance Vocabulary.
- **Real Multi-Provider AI Engine**: Configurable FastAPI backend supporting **OpenAI** (and OpenAI-compatible APIs like Groq, OpenRouter, Together, or Ollama), **Google Gemini**, and **Anthropic Claude** with structured JSON validation, timeouts, and safe error handling.
- **Side-by-Side Comparison & Inline Diff**: Compare original vs. improved text side by side, toggle word-level diff highlighting (added/removed words), copy, regenerate, or try another tone.
- **What Lexora Improved**: Concise explanation, key corrections list, and detected language badge.
- **Explore Different Tones**: Generate multiple tone variations on demand (no unnecessary API calls) and copy or apply any variation.
- **Writing History**: Persistent SQLite storage via SQLAlchemy (PostgreSQL-ready via `DATABASE_URL`) with search, tone filtering, copy, delete, and a clean empty state.
- **Light & Dark Mode**: Complete theme toggle with smooth transitions and `localStorage` persistence.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, React Router, Lucide React |
| **Backend** | Python, FastAPI, Pydantic v2, SQLAlchemy 2, HTTPX |
| **Database** | SQLite (migration-friendly for PostgreSQL via `DATABASE_URL`) |
| **AI Providers** | OpenAI / OpenAI-compatible, Google Gemini, Anthropic Claude |
| **Testing** | Pytest, FastAPI TestClient, HTTPX MockTransport |

---

## Project Structure

```text
LexoraAI/
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── pytest.ini
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, exception handlers
│   │   ├── config.py            # Environment-based settings
│   │   ├── constants.py         # Tones & improvement modes metadata
│   │   ├── database.py          # SQLAlchemy engine & session setup
│   │   ├── models.py            # WritingHistory ORM model
│   │   ├── schemas.py           # Pydantic request/response schemas
│   │   ├── exceptions.py        # Domain exceptions (safe error messages)
│   │   ├── rate_limit.py        # Sliding-window per-client rate limiter
│   │   ├── routes/
│   │   │   ├── health.py        # GET /api/v1/health
│   │   │   ├── writing.py       # POST /api/v1/improve & /variations
│   │   │   └── history.py       # GET /api/v1/history & DELETE /{id}
│   │   └── services/
│   │       ├── prompt_builder.py # Lexora AI system & user prompts
│   │       └── ai_service.py     # Configurable real LLM integration
│   └── tests/
│       ├── conftest.py
│       ├── test_health.py
│       ├── test_improve.py
│       ├── test_variations.py
│       ├── test_history.py
│       └── test_ai_service.py
└── frontend/
    ├── .env.example
    ├── package.json
    ├── vite.config.ts
    ├── tailwind.config.js
    └── src/
        ├── components/          # Reusable SaaS UI components
        ├── constants/           # Tone/mode definitions & samples
        ├── hooks/               # Theme, writing assistant, history hooks
        ├── pages/               # HomePage, HistoryPage, AboutPage
        ├── services/            # Typed REST API client
        ├── types/               # TypeScript interfaces
        └── utils/               # Text stats & LCS word diff
```

---

## Local Setup

### 1. Configure Environment Variables

Copy the backend environment template and add your real AI provider credentials:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:

```env
# Supported: openai | gemini | anthropic
AI_PROVIDER=openai
AI_API_KEY=your_actual_api_key_here
AI_MODEL=gpt-4o-mini

# Optional for OpenAI-compatible services (e.g., Groq, OpenRouter, Ollama):
# AI_BASE_URL=https://api.groq.com/openai/v1
# AI_MODEL=llama-3.3-70b-versatile
```

> **Security note:** Never commit `backend/.env` or place API keys in frontend files. If no API key is configured, the API honestly returns `503 ai_not_configured` and the UI shows a setup banner — Lexora AI never substitutes fake responses.

### 2. Start the Backend (FastAPI)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- API docs (Swagger): `http://127.0.0.1:8000/docs`
- Health check: `http://127.0.0.1:8000/api/v1/health`

### 3. Start the Frontend (React + Vite)

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite automatically proxies `/api` requests to `http://127.0.0.1:8000`.

---

## API Reference

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Service, database, and AI configuration status |
| `POST` | `/api/v1/improve` | Improve writing (`text`, `tone`, `mode`) and save to history |
| `POST` | `/api/v1/variations` | Generate multiple tone variations on demand (`text`, `tones`, `mode`) |
| `GET` | `/api/v1/history` | List saved history entries (`limit`, `offset`) |
| `DELETE` | `/api/v1/history/{id}` | Delete a specific history entry |

---

## Running Tests & Checks

### Backend Tests

```bash
cd backend
.venv/bin/pytest -v
```

### Frontend Typecheck & Production Build

```bash
cd frontend
npm run typecheck
npm run build
```

---

## Switching to PostgreSQL

Update `DATABASE_URL` in `backend/.env` (and install `psycopg2-binary` or `psycopg[binary]`):

```env
DATABASE_URL=postgresql+psycopg2://user:password@localhost:5432/lexora
```
