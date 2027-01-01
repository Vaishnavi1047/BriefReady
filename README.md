# BriefReady

Paste a client's message and get a project brief that shows what they said, what is vague and what is missing. Nothing is marked Confirmed unless the client's exact words are in the message.

Team MNNITBugs, MNNIT Allahabad: Astha Jaiswal and Vaishnavi Tiwari.

Live app: [briefready-y799.onrender.com](https://briefready-y799.onrender.com/)

## Run it

You need Node 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. It works without any key or database.

For a production build:

```bash
npm run build
npm start
```

## Environment variables

All three are optional. Without them the app uses its built-in rules only.

| Name | What it is |
| --- | --- |
| `LLM_API_KEY` | Key for the AI service |
| `LLM_BASE_URL` | Base URL of any OpenAI-compatible API |
| `LLM_MODEL` | Model name |

Copy `.env.example` to `.env.local` and add your key. The example values are for Google Gemini. The key stays on the server.

## Put it online

1. Push this folder to a GitHub repository.
2. Import the repository in Vercel. It detects Next.js, so no settings need changing.
3. Add the three variables if you want AI, then deploy.
4. Open the link in a private window to check it.

## Test it

```bash
npm test
npm run eval
npx playwright install chromium
npm run test:e2e
```

`npm run eval` scores the built-in rules on the labelled messages in `data/`. Add `-- --verbose` to see every miss.

## How it works

1. `src/lib/extract.ts` and `phrases.ts` find deliverables, dates, money and responsibilities with rules. `ai.ts` asks the AI service for more, if it is set up.
2. `quoteLock.ts` looks for each quote in the message. No match means the item is dropped. A changed number or an added word is replaced with the client's own text.
3. Vague words (`vague.ts`), "maybe", rough figures and dates that are not exact become Unclear.
4. `review.ts` compares the result with a fixed list of fields and marks the gaps as Missing.
5. `questions.ts` picks up to 7 questions. `reply.ts` runs the client's reply through the same checks.

| Folder | What is in it |
| --- | --- |
| `src/app` | Page and two API routes |
| `src/components` | Screens |
| `src/lib` | All checks, with no React code |
| `data` | 67 labelled sample messages |
| `tests`, `e2e` | Unit, API and browser tests |
| `docs` | Submission text and product PDF |

## Known limits

- Built-in rules read English and common Hinglish. Hindi script is not read.
- Rules miss some unusual features. Whole lines that were not used are listed on the Review tab, but part of a line can still be missed.
- A quote proves the client wrote the words, not that they were understood correctly. The user still has to read each item.
- The brief is saved in one browser. It does not sync between devices.
- The AI call limit is counted in memory, so it resets when the server restarts.

## AI and third-party disclosure

- **AI assistance:** Claude (Anthropic) was used to generate most of the code, tests, sample messages and documentation in this repository, and to help prepare the Round 1 proposal.
- **Libraries:** Next.js, React, Tailwind CSS, Zod, Vitest, Playwright, tsx and TypeScript.
- **Font:** Figtree, SIL Open Font License, through Fontsource.
- **Optional service:** any OpenAI-compatible AI API.
- **Data:** every sample message is made up. No real client messages are included.
