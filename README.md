# MediBridge — Backend Setup

## 1. Install dependencies
```bash
pip install -r requirements.txt
```

## 2. Create a `.env` file in this directory
```
OPENAI_API_KEY=sk-...
HEALTHDIRECT_API_KEY=         # Leave blank to use mock clinic data (for development)
```

## 3. Run the development server
```bash
uvicorn main:app --reload --port 8000
```

## 4. API docs
Visit http://localhost:8000/docs for the interactive Swagger UI.

---

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | Health check |
| POST | `/api/chat` | AI chat (send conversation history, get reply) |
| GET | `/api/clinics` | Search clinics (filters: suburb, billing, type) |
| POST | `/api/cost` | Estimate gap fee |
| GET | `/api/cost/mbs-items` | List MBS items |
| GET | `/api/cost/oshc-providers` | List OSHC providers |

---

## Project structure
```
medibridge/
├── main.py              # FastAPI app + CORS + router registration
├── requirements.txt
├── .env                 # API keys (never commit this)
└── routers/
    ├── chat.py          # AI chat via LangChain (swap for LangGraph in Sprint 3)
    ├── clinics.py       # HealthDirect API + mock fallback
    └── cost.py          # MBS gap fee calculator
```

## Sprint roadmap
- **Sprint 2 (current)**: This backend skeleton + React frontend MVP
- **Sprint 3**: Replace `ChatOpenAI` in `chat.py` with a LangGraph agentic RAG pipeline
- **Sprint 4**: Wire React clinic cards to live `/api/clinics` endpoint
- **Sprint 5**: Wire React cost calculator to live `/api/cost` endpoint
- **Sprint 6**: Integration testing, rate limiting, auth (if needed)
