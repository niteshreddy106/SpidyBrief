# SpidyBrief — "Catch the Gaps. Connect the Requirements."

**Hackathon:** Code of Duty  
**Team:** Team WebWeavers (P. Nitesh Reddy & K. Lakshmi Pranitha)  
**Round:** Round 2 MVP & Full Feature Implementation

## Core Mandate
> "Never treat an assumption as a confirmed fact."  
Only requirements with a strict, exact verbatim substring match inside the client's original message are labeled `CONFIRMED`. Everything vague or unstated is flagged as `UNCLEAR` or `MISSING/TBC`.

## Quick Start

### 1. Start FastAPI Backend (Port 8000)
```powershell
cd spidybrief\backend
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```
- Optional: copy `.env.example` to `.env` to enable MongoDB (`MONGODB_URI`) or Structured LLM JSON Mode (`OPENAI_API_KEY`). Without them, the app runs out-of-the-box with local JSON persistence and zero-hallucination quote-backed parsing.

### 2. Start React + Vite Frontend (Port 5174)
```powershell
cd spidybrief\frontend
npm.cmd run dev
```
Open `http://localhost:5174` in your browser.
