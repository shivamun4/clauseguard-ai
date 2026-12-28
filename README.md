# ClauseGuard AI — Smart Contract & Document Risk Analyzer

A full-stack contract auditing web app that scans **Offer Letters, Freelance Agreements, and NDAs** (PDF or text), masks sensitive personal data (PII), highlights risky clauses with exact quotes, and suggests safer alternative wording.

## Key Features
- **Hybrid Analysis Engine:** Works out-of-the-box with a deterministic **14-rule Contract Risk Engine**, and seamlessly upgrades to **Gemini AI** when an API key is provided.
- **Privacy-First PII Masking:** Automatically redacts emails, phone numbers, PAN, SSN/Aadhaar, and card/account numbers before AI processing or storage.
- **Interactive Split-Screen UI:** Click any flagged clause to jump directly to its highlighted quote inside the document.
- **Audit History & Export:** Save reports locally, export JSON, or print/save as PDF.

## Risk-Avoidance Engineering
1. **Hallucination Guard:** AI findings are verified against the source document using exact-quote grounding.
2. **Prompt-Injection Isolation:** Document text is wrapped in strict `<CONTRACT_DOCUMENT>` delimiters and treated as untrusted data.
3. **Upload & Abuse Protection:** File type allowlist (`.pdf`, `.txt`, `.md`), 5MB limit, and Express rate limiting.
4. **Clear Legal Boundary:** Displays risk score, confidence level, and assistive-tool disclaimer.

## Architecture
```mermaid
flowchart LR
  UI["React + Vite Client"] -->|Upload PDF / Paste Text| API["Express API + Rate Limiter"]
  API --> PDF["PDF/Text Extractor"]
  PDF --> PII["PII Masker"]
  PII -->|Gemini Key Present| AI["Gemini AI + Grounding Check"]
  PII -->|No Key / Fallback| Rules["Deterministic Rule Engine"]
  AI --> Store["Report Store (JSON)"]
  Rules --> Store
  Store --> UI
```

## Quick Start
```bash
pnpm install
pnpm test
pnpm dev
```
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:4000`
