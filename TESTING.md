# Verification record

## Automated checks performed

| Check | Result |
| --- | --- |
| npm run typecheck | Passed, strict TypeScript and generated Next.js route types |
| npm run lint | Passed with no lint errors or warnings |
| npm test | 21 passed in Vitest, including checks for missing production configuration, development keys and public secret names |
| npm run build | Production build passed with Next.js 16.5.3 and Node 24.19.0 after a separate clean npm ci install without .env.local or pregenerated voice files |
| npm run test:e2e | 18 passed in headless Chrome across desktop and mobile layouts, including additional discovery width checks at 320, 844 and 1024 pixels |
| npm run test:compat | 3 passed in WebKit at 375 × 812 and 768 × 1024 and Firefox at 1280 × 800 |
| npm run check:services | Passed with the configured account, Atlas cluster and both OpenAI models |
| Client asset check | No exact matches for either private key, the MongoDB connection URI or the approval list in 138 local source, public and browser files |
| Dependency audit | The clean npm install and a separate production dependency audit reported zero known vulnerabilities |

The Windows sandbox prevented Turbopack from creating a junction to sharp. The production build succeeded with normal Windows permissions. Playwright used temporary loopback servers and isolated browser contexts.

### What was exercised

- These release checks ran on Windows against a local server. No Vercel deployment or physical phone was used. The additional WebKit and Firefox suite exercised responsive navigation, category filters, photo upload and compression, diagram interactions, and routes for profile, comparison and authentication. It used test data and an isolated browser context with service workers blocked for request interception. Chrome tested the real service worker separately.

- The protected discovery API saved and read back multilingual notes from an isolated MongoDB replica set. The tests checked that edits and clears persisted, rejected writes by another user and oversized notes, and ensured favorite changes left the note intact.
- Both browser layouts used a stateful test endpoint to verify visible save confirmation, reload, editing, cancellation, clearing and draft retention after simulated connection loss or a mismatched server response.

- Diagram tests cover uncertain identification, invalid stages, missing or sparse facts, and distinct category and elemental label colors.
- Chrome tests switch between Process and Traits, select individual stages, restart the sequence and load a saved scan without a diagram. They also check the selected category fill and several elemental fills and borders.
- A live identification request using the public fox illustration returned a three-stage process about how a fox pounces and four traits. It created no collection entry.
- A temporary MongoDB 8.3.16 replica set exercised real transactions, user isolation, cascade deletion, binary image access, notes, favorites, settings, index creation, cursor pagination, escaped text search, counts, export and concurrent usage checks.
- Vitest supplied simulated Clerk identities to test anonymous, unapproved and approved access. The OpenAI Node SDK serialized real requests and parsed test-only responses for selection, identification, transcription, follow-up and comparison. The tests checked schema errors, image metadata removal, invalid audio, unsafe article titles and provider error redaction.
- Playwright used Chrome simulated camera and microphone streams. Tests covered capture, switch, retake, upload, multiple objects, automatic narration controls, editable transcripts, chat, notes, deletion, filters, list view, network loss, rate limiting, missing keys and offline fallback. Browser speech synthesis and paid API responses were simulated. The service worker cache contained only the public offline document and icons.
- The automated fixtures use isolated test data. Runtime code has no test login or substitute AI responses.

## Live checks performed during the account fix

- After approving the single verified account locally, refreshed the existing signed-in Chrome tab at localhost. Explore displayed a personalized greeting and loaded statistics from the private collection. Signed-out requests to health, discoveries, analysis, settings and stats returned HTTP 401.
- Connected to Atlas and checked transaction support. Verified the approved Clerk ID and retrieved both OpenAI model records.
- Called the TerraDex recognition service with a crop of the public fox illustration. It identified a fox with high certainty and returned narration. Sent a short synthetic spoken question to transcription and verified the expected words. The Wikipedia lookup resolved Red fox. These checks created no saved discoveries and used no personal media.

## Redesign and narration checks

- Tested automatic playback with session storage unavailable. The normal suite uses a generated WAV in place of the model and checks that a non-silent buffer starts on a running audio context, that pause, resume and stop work, and that refreshing a saved scan stays quiet. The object-selection test simulates a failed worker and checks the device speech fallback with the selected subject's narration.
- To run the same playback check with a real model, set `TERRADEX_TEST_PIPER=1` for the test command and run `npm run test:e2e -- tests/narration.spec.ts --project=desktop`. This downloads the public voice and uses test-only discovery data.

- Traced Clerk navigation in an isolated Chrome profile. The initial development handshake used HTTP redirects and rendered the sign-in document once. A deliberate refresh rendered it once more. Automated tests used simulated session state to verify the signed-in redirect, callback handling and absence of a redirect from the destination.
- Checked the actual sign-in interface at desktop and phone widths. Checked the redesigned Explore page in both Playwright projects. The development clock was behind Clerk by about 8–9 seconds. Development tolerance is 15 seconds with no change to production verification.
- The real English Piper worker passed the desktop automatic scan playback check in Chrome. The result page started a non-silent buffer without pressing Listen, and the saved entry stayed quiet after reload. This checks audio output in the browser, not speakers on a physical phone.

## Live acceptance checklist

The following additional checks cover login methods, real devices and deployment.

1. Sign in separately with Google and email. Confirm an unapproved account sees the approval instructions. Confirm session expiry and sign-out block private API access.
2. Scan a non-sensitive photo on an approved account. Confirm one stored entry, a protected photo and a matching usage count in Atlas. Check the same account on a second device.
3. Test object selection and optional Wikipedia lookup on a multi-object scene. Check the article's relevance manually. Check the response to a deliberately blurred scene.
4. Test portrait and landscape orientation, rear/front switching, cropping, backgrounding and permission denial on a physical Android phone and iPhone. Verify camera and microphone indicators turn off.
5. Listen with installed English and Hindi voices. Record a short question, correct the transcription and send. Check the saved conversation after a reload. Compare two discoveries.
6. Export JSON and inspect it privately. Delete one test discovery and verify its associated records are gone. Confirm the other entry remains intact.
7. Install from the production HTTPS origin. Turn on airplane mode, navigate and confirm the offline message. Confirm no authenticated image or API data is in Cache Storage.
