# Round 2 submission: BriefReady

Fill in everything in [square brackets] before you submit.

## 1. Final working project link

[[Vercel link]](https://briefready-y799.onrender.com/)

## 2. Final source-code repository

[[GitHub link]](https://github.com/Vaishnavi1047/BriefReady)

## 3. Final product PDF

`docs/BriefReady_Product.pdf`

## 4. Complete list of features

**Review**
- Accepts one pasted client message, up to 6,000 characters
- Keeps the original wording on screen beside the review
- Labels every point Confirmed, Unclear or Missing
- Shows the client's phrase for each confirmed and unclear point
- Links both ways: click a phrase to find its point, or a point to find its phrase
- Lists lines it could not place, so they are not silently lost

**The three improvements we named in Round 1**
- **Quote Lock:** no exact quote in the message means no Confirmed label. Changed numbers and added words are replaced with the client's text.
- **Two Readings:** 17 groups of vague words, such as "modern", "simple" and "ASAP", each show two possible meanings for the client to pick from.
- **Reply Merge:** paste the client's reply and only the answered fields change. If the reply disagrees with a settled point, the user is asked first.

**Questions**
- Up to 7 questions, ranked by how much the answer affects the work
- Copied as one ready-to-send message
- Question numbers stay the same between replies

**Brief**
- Every line can be edited, removed or added
- The user's own details are marked "Added by you", never Confirmed
- Deliverables checklist, title and team notes
- Copy as text, copy as Markdown, or download
- Open points always read "To be confirmed"

**Reliability**
- Works with no AI key, and falls back to rules if the AI service fails
- Falls back to checking in the browser if our server cannot be reached
- Undo, and the brief survives a page reload

## 5. Technical architecture and implementation summary

Next.js 16, React 19, TypeScript, Tailwind CSS and Zod. There is no database and no login.

1. The browser sends the message to `/api/review`.
2. Rules find possible points. If an AI key is set and the user agrees, an OpenAI-compatible model suggests more, each with a quote.
3. Quote Lock searches for each quote in the message. Points that fail are dropped.
4. Plain code marks vague words, "maybe", rough figures, inexact dates and conflicting answers as Unclear.
5. A fixed field list finds what is Missing, and a ranking picks the questions.
6. The browser shows the review and saves it in local storage. `/api/reply` runs the same checks on a client's reply.

**Main decision:** the AI only suggests. The label is always set by code that we can unit test.

**Security:** the AI key stays on the server, input is validated on every request, AI calls are limited per address, and the client's text is always shown as text, never as HTML.

## 6. What we changed from the original proposal

- **Rules do more than planned.** The Round 1 plan used AI to extract points. We built a full rules engine first and made AI optional, so the product works without a key and cannot go down with the AI service.
- **Detail-finding target not proven.** We aimed to find 85% of stated details. Rules alone found 68% on messages the engine had not seen. Details are in section 7.
- **Sample messages.** We planned 40 and made 67. They were written and labelled with AI help, not fully by hand as we had said.
- **Small additions.** The "Lines we could not place" list, Undo and "Not included" were added to close gaps we found in testing.
- **Freelancer tests.** [We planned to test with 5 freelancers. Write how many you did and what you changed, or say that this was not done.]

## 7. Testing details

| Test | Result |
| --- | --- |
| Unit and API tests | 63 of 63 pass |
| Browser tests, on desktop and phone sizes | 18 of 18 pass |
| Confirmed points without a real quote, on 67 messages | 0 |
| Server time for a short message, rules only, on our test machine | under 0.1 seconds |

**How many stated details the rules find**

| Messages | First run, before any fixes | Now |
| --- | --- | --- |
| 40 used while building | not a fair test | 100% |
| 15 new ones | 42% | 93% |
| 12 new ones, after the sentence parser | 68% | 83% |

The first-run figures are the honest ones, because we fixed the rules after seeing each set. 68% is our best estimate for a new message. On that first run, 3 of 47 confirmed points were not in our labels. One was a real mistake: "Nothing to pay online" was read as a payment feature. We fixed it.

**What the browser tests cover:** the full journey, empty input, a message with no project in it, text that is too long, HTML in the message, doing everything twice, adding the same reply twice, reload, undo, removing every line, server not reachable, damaged saved data, and layout width.

**Not tested:** the AI path was tested with simulated answers, including fake quotes, errors, timeouts and broken JSON. [Add your result with a live key, or leave this sentence: We have not measured it with a live AI service.]

## 8. Product roadmap

1. **Find more of what clients say.** Collect 200 real messages with permission, measure rules and AI separately on them, and fix the most common misses. This comes first because 68% is the weakest number we have.
2. **Read Hindi script.** Many Indian clients mix scripts in one message, and today only Latin letters are read.
3. **Sign-off link.** Send the client a read-only brief with an Agree button, so the draft ends in a clear yes. This needs a database and expiring links.

## Team contributions

| Member | What they did |
| --- | --- |
| Astha Jaiswal | Collaborated across the user interface, review and brief workflows, API/rules integration, tests, and documentation. |
| Vaishnavi Tiwari | Collaborated across the user interface, review and brief workflows, API/rules integration, tests, and documentation. |

Both members contributed across the project; the work was collaborative rather than split into exclusive code ownership.

## Disclosure

Claude (Anthropic) was used to generate most of the code, tests, sample messages and documentation, and to help prepare the Round 1 proposal. Libraries and the font are listed in the README.
