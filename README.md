# BriefReady

BriefReady turns a vague project request into a structured brief. It separates confirmed requirements from unclear wording and missing decisions, quotes the source for each point, and suggests questions to send to the client. Analysis is done by the Gemini API on the server.

## Run locally

Prerequisites: Node.js 22 or newer.

1. Install dependencies:
   `npm install`
2. Create a file named `.env` in the project root (not `.env.local`; the server loads `.env`):
   `GEMINI_API_KEY=your_key_here`
3. Start the dev server:
   `npm run dev`
4. Open http://localhost:3000

## Production build

```
npm run build
npm start
```

`npm start` serves the built app and the API on `PORT` (default 3000).

## Deploy (Render)

1. Push this repo to GitHub.
2. On Render, create a new **Web Service** from the repo.
3. Build command: `npm install && npm run build`
4. Start command: `npm start`
5. Add the environment variable `GEMINI_API_KEY` in the Render dashboard.
6. Deploy, then open the Render URL and test the sample request.

Never commit `.env` or put the API key in frontend code. The key is read only on the server.

## Scripts

- `npm run dev` runs the server with Vite middleware (development).
- `npm run build` builds the frontend into `dist/`.
- `npm start` runs the production server.
- `npm run lint` runs the TypeScript type check.

## Structure

- `server.ts`: Express server and API routes (`/api/analyze`, `/api/reanalyze`, `/api/questions/regenerate`, `/api/brief/generate`).
- `server/gemini.ts`: Gemini calls, model fallback and error mapping.
- `server/schemas.ts`: Zod validation for requests and AI output.
- `src/`: React frontend.
