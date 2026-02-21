# Python Colab Solver AI 🐍✨

An AI-powered full-stack web application — upload Python files & datasets, ask questions, and get production-ready code with live execution.

## Quick Start

### 1. Set up the AI key

```bash
cd backend
copy .env.example .env
# Edit .env and add your Gemini API key:
# Get one FREE at https://aistudio.google.com/app/apikey
```

### 2. Start the Backend
```bash
# Option A: Double-click
start-backend.bat

# Option B: Terminal
cd backend
python -m uvicorn main:app --reload --port 8000
```

### 3. Start the Frontend
```bash
# Option A: Double-click
start-frontend.bat

# Option B: Terminal
cd frontend
npm run dev
```

### 4. Open the app
👉 **http://localhost:3000**

---

## Features

| Feature | Details |
|---|---|
| 🤖 AI Engine | Google Gemini — senior Python developer persona |
| 📁 File Upload | Drag & drop .py .ipynb .csv .xlsx .txt .json |
| ▶ Code Execution | Sandboxed subprocess with 30s timeout |
| 📊 Charts | Matplotlib auto-saved and displayed |
| 📓 Colab Mode | Download .ipynb notebook |
| 🌙 Dark/Light | Theme toggle |
| 🔄 Streaming | SSE streaming AI responses |

## Project Structure

```
python-colab-solver/
├── backend/
│   ├── main.py                     # FastAPI app
│   ├── requirements.txt
│   ├── .env.example
│   ├── routers/
│   │   ├── chat.py                 # /api/chat, /ws/chat
│   │   ├── files.py                # /api/upload, /api/files/{id}
│   │   ├── execute.py              # /api/execute
│   │   └── notebook.py             # /api/notebook
│   └── services/
│       ├── ai_service.py           # Gemini API wrapper
│       ├── execution_service.py    # Python sandbox runner
│       └── file_service.py         # Upload handling + preview
└── frontend/
    ├── app/
    │   ├── page.tsx                # Main chat page
    │   ├── layout.tsx
    │   └── globals.css
    └── components/
        ├── Sidebar.tsx             # Chat history
        ├── CodeBlock.tsx           # Syntax highlight + Run button
        ├── FileUpload.tsx          # Drag & drop
        ├── ColabModal.tsx          # Notebook viewer/download
        ├── MarkdownRenderer.tsx    # AI response rendering
        ├── ThemeProvider.tsx
        └── ThemeToggle.tsx
```

## API Reference

| Endpoint | Method | Description |
|---|---|---|
| `/api/chat` | POST | Stream AI response (SSE) |
| `/ws/chat` | WS | WebSocket streaming |
| `/api/upload` | POST | Upload files |
| `/api/files/{id}` | DELETE | Remove a file |
| `/api/execute` | POST | Run Python code |
| `/api/notebook` | POST | Generate .ipynb |
| `/health` | GET | Health check |
| `/docs` | GET | Swagger UI |
