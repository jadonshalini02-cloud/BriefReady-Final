# BriefReady — AI-Powered Project Brief & Requirements Workspace

BriefReady transforms raw, unstructured client project requests into verified requirement classifications, prioritized clarification questionnaires, and editable 14-section project briefs backed by server-side Gemini analysis and persistent local project storage.

## User Review & Critical Decisions

> [!IMPORTANT]
> The workspace starts from a clean Vite, React, TypeScript, and Express starter template rather than a pre-existing Next.js repository. The implementation builds the complete BriefReady application natively on this full-stack Vite + Express architecture with secure server-side API routes, preserving all functional, security, and UX requirements from your brief.

- **Persistence Strategy (Confirmed)**: Browser `localStorage` persistence with full JSON project export (plus JSON import restore) so projects, requirement edits, client answers, and brief revisions survive refreshes without requiring external database setup.
- **Visual Direction (Confirmed)**: Clean light editorial SaaS workspace using crisp white and slate-tinted neutral surfaces, hairline borders, and high-contrast typography without dark-theme clutter or decorative pill badges.
- **Sample Presets (Confirmed)**: Three distinct client request presets spanning a B2B SaaS analytics platform, a consumer mobile health & booking app, and a headless e-commerce redesign with ERP synchronization.
- **PDF & Document Export**: Client-side downloadable PDF generation alongside Markdown, plain TXT, and JSON exports so every brief can be shared immediately offline or in client review meetings.

---

## 1. Overview & Core Concept

- **What It Does**: Guides product managers, agency leads, and solution architects through a structured six-stage workflow: **Paste Client Request → Analyze Requirements → Review Findings → Ask & Answer Clarification Questions → Generate & Edit 14-Section Project Brief → Export & Save Project**.
- **Target Audience / Persona**: Digital agencies, freelance technical leads, product managers, and solutions consultants who routinely receive vague emails, Slack dumps, or discovery notes from prospective clients and need to turn them into rigorous, ambiguity-free project briefs.
- **Key Value**: Enforces strict separation between explicitly stated client facts, ambiguous statements, missing scope items, and client-confirmed answers—preventing scope creep and hallucinated assumptions before contracts or estimates are signed.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Dashboard & Project History**:
   - Opening the workspace displays a persistent left project sidebar and a clean project dashboard listing saved projects with status (`Draft`, `Awaiting Clarification`, `Ready`, `Finalized`), last updated timestamp, and search/status filtering.
   - Users can create a new project, open any saved project, rename inline, export/import JSON backups, or delete projects behind an explicit confirmation modal.
2. **Stage 1 — Client Request Editor**:
   - Large, distraction-free request editor supporting long descriptions, live character and word counts, validation against empty/too-short submissions, a dropdown/selector to load one of the **Three Sample Presets**, and a safe clear/reset action (with unsaved-edit warning if needed).
   - Submitting triggers server-side Gemini analysis with a non-blocking loading state and clear, retryable error banners if an API or rate-limit issue occurs.
3. **Stage 2 — Requirement Analysis Findings**:
   - Displays AI-classified requirements organized into three tabs/views: **Confirmed**, **Unclear**, and **Missing** (with count indicators in tabular numerals).
   - Every requirement shows its clear description, the exact verbatim source phrase from the client request (when present), and why clarification is needed—clearly distinguishing original request facts from client-provided answers.
4. **Stage 3 — Smart Clarification Workspace**:
   - Lists AI-generated clarification questions grouped by priority (**High**, **Medium**, **Low**) and linked to unclear/missing requirements.
   - Users can edit any question inline, delete irrelevant questions, add custom questions, regenerate questions, copy all open questions to the clipboard formatted for email/Slack, toggle answered state, and enter **Client Answers** directly beneath each question.
   - Clicking **Re-analyze with Client Answers** sends the preserved original request plus all client answers back to the server so classifications update transparently without overwriting the original request.
5. **Stage 4 — Interactive 14-Section Project Brief Builder**:
   - Generates a structured brief covering all 14 required sections (`Project Overview` through `Next Steps`), marking unknown or unconfirmed items explicitly as `"To Be Confirmed"` and separating AI-synthesized text from client-confirmed facts.
   - Users can edit any section inline, add custom sections, remove optional sections, save changes manually or automatically, reset to the AI-generated baseline (with confirmation), and mark the brief as **Finalized** only when explicitly ready.
   - Export toolbar provides one-click **Copy Complete Brief**, **Download PDF**, **Download Markdown (.md)**, **Download Plain Text (.txt)**, and **Export Project JSON**.

### Visual Identity & Theme

- **Aesthetic Direction**: Clean light editorial SaaS workspace inspired by high-craft linear/document tools—calm paper clarity paired with structured analytical precision.
- **Color Palette & Mood**:
  - *60% Dominant Canvas*: Crisp white (`#FFFFFF`) and cool alabaster (`#F8FAFC`) primary workspace field.
  - *30% Structural Surfaces*: Soft slate panels (`#F1F5F9`), `1px` hairline borders (`#E2E8F0`), deep charcoal body text (`#0F172A`), and muted slate metadata (`#475569`).
  - *10% Accent & Semantic Signals*: Cobalt blue (`#2563EB`) strictly for primary actions and active navigation; semantic status colors paired always with explicit text labels and icons—Emerald (`#16A34A`) for Confirmed/Ready, Amber (`#D97706`) for Unclear/Awaiting Clarification, Crimson (`#DC2626`) for Missing/High Priority.
- **Typography & Hierarchy**:
  - *Display & Navigation*: `Plus Jakarta Sans` (SemiBold 600 / Bold 700) with balanced headlines (`text-wrap: balance`).
  - *Body & Brief Prose*: `Public Sans` (Regular 400 / Medium 500) at 14px–16px with comfortable 1.6 line-height for long-form reading and editing.
  - *Metrics & Timestamps*: `JetBrains Mono` with `tabular-nums` for character counts, requirement counts, and update dates.
- **Component Styling & Layout**:
  - Persistent 260px desktop sidebar (collapsible drawer on mobile) + streamlined Top Bar (`BriefReady / <Project>` breadcrumb on the left, primary action on the right) + clean workflow step navigation.
  - Flat single-elevation surfaces separated by `1px` borders and generous whitespace—no nested cards-within-cards, no static pill capsules around metadata (clean `·` typographic separators instead), and no thick left accent stripes.
- **Interactive Feedback & Motion**:
  - Subtle `150ms` transitions for tab switches, copy confirmations, and save indicators; structured skeleton placeholders during Gemini analysis; explicit unsaved-edit guards and delete confirmations.

---

## 3. Key Product Decisions & Trade-Offs

- **Full-Stack Vite + Express Runtime**:
  - *Chosen Approach*: Run an Express server (`server.ts`) that mounts Vite middleware in development and serves the built SPA in production, hosting all Gemini API endpoints under `/api/*`.
  - *Why*: Matches the workspace's installed dependencies (`express`, `vite`, `tsx`, `@google/genai`), keeps `GEMINI_API_KEY` strictly on the server, and avoids exposing credentials or needing a separate proxy process.
  - *Alternatives Considered*: Rewriting to Next.js was avoided because the workspace is pre-configured for Vite + Express.

- **Structured Gemini Outputs with Strict Non-Hallucination Prompting**:
  - *Chosen Approach*: Upgrade `@google/genai` to the current SDK version supporting `gemini-4-hydrogen`, and enforce typed `responseSchema` JSON outputs plus server-side Zod validation for every AI endpoint.
  - *Why*: Guarantees reliable JSON shapes for requirements, prioritized questions, and 14-section briefs while validating schema compliance before returning data to the UI.
  - *Alternatives Considered*: Unstructured text parsing was rejected due to fragility when mapping directly into editable sections and requirement cards.

- **Browser `localStorage` Persistence + JSON Backup**:
  - *Chosen Approach*: Store all projects, versioned AI baselines, user brief edits, and client answers in `localStorage` with schema validation and JSON export/import.
  - *Why*: Zero-friction persistence across refreshes without external database credentials, plus portable sharing/backup via JSON.
  - *Trade-Off / Limitation*: Data is scoped to the current browser profile and device; clearing site data removes stored projects unless exported as JSON first.

- **Client-Side PDF Generation**:
  - *Chosen Approach*: Use a lightweight, dedicated PDF generator (`jsPDF`) to render clean multi-page formatted briefs with page margins, wrapped headings, section dividers, and metadata headers.
  - *Why*: Produces a real, directly downloadable `.pdf` file in every browser without relying on iframe print dialogs (which can be blocked or stripped in embedded preview frames).

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           Browser Client (SPA)                          │
│                                                                         │
│  ┌──────────────────────┐   ┌────────────────────────────────────────┐  │
│  │   Project Sidebar    │   │           Workspace Shell              │  │
│  │  • Search & Filter   │   │  • Top Bar Breadcrumb & Export Actions │  │
│  │  • Status Counts     │   │  • 5-Step Workflow Stepper             │  │
│  │  • New / Rename /    │   └───────────────────┬────────────────────┘  │
│  │    Delete Project    │                       │                       │
│  └──────────┬───────────┘                       ▼                       │
│             │               ┌────────────────────────────────────────┐  │
│             │               │          Active Stage View             │  │
│             ▼               │  1. Request Editor + 3 Sample Presets  │  │
│  ┌──────────────────────┐   │  2. Requirements (Confirmed/Unclear/   │  │
│  │   Project Store      │   │     Missing + Source Quotes)           │  │
│  │   (React State +     │◄─►│  3. Clarification Q&A + Re-analysis    │  │
│  │    localStorage +    │   │  4. 14-Section Brief Editor & Diffs    │  │
│  │    JSON Export)      │   │  5. Finalized Summary & Exports        │  │
│  └──────────────────────┘   └───────────────────┬────────────────────┘  │
└─────────────────────────────────────────────────┼───────────────────────┘
                                                  │ HTTP POST (JSON)
                                                  ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      Express Backend Server (Port 3000)                 │
│                                                                         │
│  • Request Validation (Zod) & Rate-Limit / Duplicate-Submit Guards      │
│  • Routes: /api/analyze, /api/reanalyze, /api/questions/regenerate,     │
│            /api/brief/generate                                          │
│  • Server-Side Gemini Client (@google/genai · gemini-4-hydrogen)        │
│    using process.env.GEMINI_API_KEY + Strict JSON responseSchema        │
└─────────────────────────────────────────────────────────────────────────┘
```

### Data Model & State

- **Project Entity**: Holds `id`, `title`, `status` (`Draft`, `Awaiting Clarification`, `Ready`, `Finalized`), `createdAt`, `updatedAt`, `originalRequest` (never overwritten during clarification re-analysis), `analysis`, `questions`, `brief`, and `aiBaselineBrief` (for Reset-to-AI-version recovery).
- **Requirement Item**: Holds `id`, `category` (`confirmed`, `unclear`, `missing`), `title`, `description`, `sourceQuote` (exact excerpt or `null`), `rationale` (why clarification is needed), and `origin` (`original_request` vs. `client_answer`).
- **Clarification Question**: Holds `id`, `priority` (`high`, `medium`, `low`), `question`, `linkedRequirement`, `clientAnswer`, `isAnswered`, and `isCustom`.
- **Brief Document**: Ordered array of structured sections (`id`, `number`, `title`, `content`, `hasUserEdits`, `isCustom`, `confirmedSources`), defaulting unprovided fields to `"To Be Confirmed"`.

### Interactive Component & State Mapping

- **Input Validation & Submission Lock**: Request editor blocks empty or whitespace-only inputs, disables duplicate submissions while an AI call is active, and surfaces clear inline validation and API error recovery banners with retry.
- **Non-Destructive Editing**: Editing brief sections marks `hasUserEdits = true` and preserves user prose across browser refreshes; resetting a brief or overwriting edits triggers an explicit confirmation check.
- **Clarification Loop**: Adding client answers updates `clientAnswer` and `isAnswered`, then **Re-analyze with Client Answers** merges answers with the preserved `originalRequest` on the server—promoting clarified items to `Confirmed` with `origin: "client_answer"` while keeping original text intact.
- **Security Safeguards**: All Gemini calls execute exclusively on the Express backend using `process.env.GEMINI_API_KEY`; request payloads and AI JSON responses are validated with Zod before reaching client state; client rendering relies strictly on React text bindings without unsafe HTML injection.
