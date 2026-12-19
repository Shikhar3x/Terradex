# TerraDex

The world is yours to discover.

A private camera and pocket encyclopedia in one Next.js application. Take or upload a picture, choose a subject, listen to an explanation, ask questions and keep the result in your collection.

**New scans speak automatically by default.** Tap **Identify & save** and choose a subject if prompted. The scanner prepares audio while identifying the photo. Once the discovery opens, TerraDex reads the explanation once. Reopening saved entries stays quiet. Use **Profile → Narrate new discoveries** to turn automatic speech off. If the browser blocks playback, **Listen** stays available. The first Piper download can delay speech.

After a scan, **Process** shows a diagram when the subject has a relevant sequence to explain, such as how a plant reproduces or how a device works. Select a stage or use **Next step** to read the explanation. **Traits** connects the subject to its recorded properties. Older discoveries and scans without a usable process open directly to this map. OpenAI generates the diagram as part of the original identification request. Opening a saved map costs no additional API call. The diagrams describe general knowledge and can contain mistakes.

Under **Personal notes**, choose **Save notes** and wait for the green **Notes saved** confirmation. Each discovery has one editable note. Choose **Edit notes** to revise it. To remove only the note, erase the text and choose **Clear notes**. If saving fails, keep the page open and retry with the current draft.

## Open it locally

Use Node.js 24 LTS and npm. From the project folder run

```sh
npm install
npm run dev
```

Open [localhost:3000](http://localhost:3000). With no Clerk keys you can explore the interface and try camera capture, upload, cropping and retakes locally. No private endpoint accepts requests in this state. No demo records are created. Run the service setup below for identification, sign-in and saving.

On Windows, if PowerShell blocks npm.ps1, use `npm.cmd` in place of `npm`. If Turbopack cannot create junctions, use a normal writable project folder outside a restricted sandbox or use `npm run dev -- --webpack` and `npm run build -- --webpack`.

## Connect the three services

Stop the dev server with Ctrl+C. Copy [.env.example](.env.example) to `.env.local` in the same directory. Do this once, without overwriting existing secrets. In PowerShell use

```powershell
Copy-Item .env.example .env.local
```

On macOS or Linux use `cp .env.example .env.local`. Edit the new file locally. Never share it, put secrets into a chat or commit it. Keep each setting on its own line.

### 1. Clerk

1. Create a Clerk application. Enable email sign-in and Google in the [Clerk dashboard](https://dashboard.clerk.com/). See [Next.js setup](https://clerk.com/docs/nextjs/getting-started/quickstart) and [Google connection settings](https://clerk.com/docs/guides/configure/auth-strategies/social-connections/google).
2. Copy the publishable key to `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and its matching secret to `CLERK_SECRET_KEY`. The publishable key is the only value intended for the browser.
3. Create your own account in Clerk or launch the server and visit [/sign-up](http://localhost:3000/sign-up). With both keys present, access is denied until you approve the account. This is expected.
4. Copy your own Clerk user ID from the **Account approval needed** page or from Users in Clerk. Set `TERRADEX_ALLOWED_USER_IDS` in `.env.local` to this ID, including its `user_` prefix. Use commas for more than one ID. Leave the list limited to yourself for a personal app. An empty list denies everyone. You can also restrict registration in Clerk.
5. Restart after changes and choose **Check access again**. Keep using the same browser address you signed in with. [/sign-in](http://localhost:3000/sign-in) handles returning users. Profile opens Clerk account management and sign-out.

If sign-in refreshes repeatedly, check that both Clerk keys belong to the same instance and that the Windows clock is synchronized. Open Settings → Time & language → Date & time → Sync now. The development server allows 15 seconds of clock drift. Production uses [Clerk's standard token timing checks](https://clerk.com/docs/reference/backend/authenticate-request). Visits to sign-in or sign-up with an active session go straight to Explore.

### 2. MongoDB Atlas

Create a cluster and database user through [Atlas](https://www.mongodb.com/docs/atlas/driver-connection/). Give the user read/write access to the `terradex` database, including collection and index creation. Allow your development IP in Network Access. Choose Drivers and Node.js, then copy the connection URI to `MONGODB_URI`. Replace credential placeholders and URL-encode special characters in username and password. Keep `MONGODB_DB_NAME=terradex` unless you chose another name.

The server prepares indexes on first connection. Use a replica set or a sharded deployment that supports transactions. A standalone mongod cannot perform the atomic discovery, image and conversation writes.

### 3. OpenAI

Create an [API project and key](https://developers.openai.com/api/docs/quickstart), enable billing and set a project spending alert. Put the key in `OPENAI_API_KEY`. Avoid using the same key for unrelated projects.

- `OPENAI_MODEL=gpt-6.2-sol` uses [GPT-6.2 Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol) for vision, structured descriptions, questions and comparison. The [model catalog](https://developers.openai.com/api/docs/models) describes its cost and capability trade-off. Choose another Responses model with image input and [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs) if necessary.
- `OPENAI_TRANSCRIPTION_MODEL=gpt-transcribe` uses the [file transcription API](https://developers.openai.com/api/docs/guides/speech-to-text). Change only to an available transcription model that accepts the recorded format and returns text.

Run

```sh
npm run check:services
npm run dev
```

The check reads service metadata, verifies the approved account IDs with Clerk, and checks the MongoDB connection and topology. It makes no generation or transcription requests. A metadata check cannot prove inference permissions, adequate billing, production Google OAuth or database write privileges. After sign-in, visit [/api/health](http://localhost:3000/api/health) for database reachability and configuration status.

## First scan

1. Open Scan and allow camera access. On a phone use HTTPS. A plain HTTP address on a local network usually cannot use camera or microphone permissions. Upload photo works without camera access.
2. Center the subject and press the shutter. You can retake, replace, or choose Crop and drag over part of the image. Use JPEG, PNG or WebP up to 24 MB and 64 megapixels.
3. Location and Wikipedia lookup are optional. Identify & save submits the image. If you see several subjects, select one for a second analysis. A successful scan is stored automatically. A rejected or unclear identification requests a better photo.
4. Open **Profile → Guide preferences → Voice** to try Lessac or Ryan with **Preview voice** and save your choice. English defaults to Piper Lessac unless you previously selected a device voice. Hindi uses device speech synthesis. Install a Hindi voice on your device if needed. Change language, explanation depth, speed and automatic playback in Profile.
5. Tap the microphone to record up to 30 seconds. Stop to transcribe, edit the text and press Send. A text question works without a microphone. Review past answers on the same discovery page.
6. Search Collection by name, scientific name or category. Compare two saved records, add notes, mark favorites or share the short summary. The share action omits your private image, notes, location and private link.

## Data and privacy

- English [Piper speech](https://www.npmjs.com/package/@mintplex-labs/piper-tts-web) runs locally in a browser worker. First playback downloads roughly 92 MB including a public model from Hugging Face. A second model adds about 63 MB. The browser stores voice models locally where supported. Narration text stays on the device when Piper is used. Choose **Best device voice** for a lighter option. Browser voices may use their own online services and serve as a fallback if Piper is unavailable. Neither option uses paid OpenAI speech generation.

- This is an AI field guide. Check uncertain identifications independently. Never use an image to decide whether something is edible, toxic, medically safe or safe to handle.
- Camera frames stay local until submission. The client makes a JPEG at up to 1600 pixels on the long side and 1.8 MB. The server decodes, checks and re-encodes images to remove metadata. Optional location is rounded to three decimal places and stored with the record. Do not photograph sensitive information.
- The OpenAI service receives submitted images, selected subject labels, questions, relevant analyses, up to ten recent messages and recordings you send for transcription. Responses use `store: false`. Review [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data) before processing sensitive content. Browser speech voices may use remote device services. TerraDex does not store raw audio in MongoDB.
- Opt-in Wikipedia lookup sends a generic article title to the English Wikipedia API. Only resolved main-namespace, non-disambiguation pages are linked. Further reading helps you check the identification. It does not independently substantiate every AI claim.
- Each discovery keeps the most recent 100 messages. Export in Profile downloads JSON with settings, discovery data, notes and conversations. Binary photos are excluded. Delete on a discovery permanently removes the record, photograph and conversation in a transaction. Delete your discoveries before closing a Clerk account. Deleting a Clerk identity by itself does not purge MongoDB.
- Daily limits per approved account are 30 image analyses, 80 questions or comparisons and 25 transcriptions. UTC rollover resets them. Charged attempts include provider errors and extra object selections. Usage documents expire after about a week. Adjust limits in `lib/schema.ts`. If a connection fails mid-scan, check Collection before trying again.
- The production service worker caches only the offline page and public icons. Private API data and authenticated images are excluded. The offline page cannot perform scans. Browser installation depends on HTTPS and PWA support.

## Quality checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
npm start
```

Vitest downloads an official MongoDB test binary on first run and starts a temporary local replica set. Allow disk space and access to fastdl.mongodb.org. It never needs Atlas credentials. The browser tests use installed Chrome, simulated camera and microphone devices, and network fixtures. Run them against a clean production build **without** real credentials in a separate checkout or CI environment. They start a loopback server on port 3121. For bundled Chromium use `npx playwright install chromium` and set `PW_CHANNEL=chromium`.

See [TESTING.md](TESTING.md) for the verification record and live acceptance checklist. Never run automated scans against a personal production library.

## Deploy privately on Vercel

Use the [GitHub to Vercel guide](DEPLOYMENT.md) to push TerraDex to a private GitHub repository, import it into Vercel, set up your production domain and Clerk account, configure Atlas access and verify the deployed app. The project uses Node.js 24, a locked npm install, and a production configuration check before the build. Keep local development credentials out of Production.

For additional browser coverage, run `npx playwright install webkit firefox` and `npm run test:compat` after the production build. Finish one Playwright suite before starting the next one. Both use the same isolated loopback server.

## Code map

| Path | Responsibility |
| --- | --- |
| `app/(guide)` | Explore, scanner, library, comparison, profile and individual entries |
| `components` | Navigation, shadcn-style button, Radix dialog usage in details, audio and conversation |
| `proxy.ts`, `lib/access.ts`, `lib/api.ts` | Clerk session handling, account approval, route authorization, validation and errors |
| `app/api` | Next.js method exports for all 13 protected paths |
| `lib/db.ts` | MongoDB connection pool, indexes, usage, ownership, pagination and transactions |
| `lib/ai.ts`, `lib/schema.ts` | OpenAI SDK, Zod schemas, qualitative uncertainty and external article lookup |
| `lib/camera.ts`, `lib/media.ts` | Local capture and server-side file checks |
| `public`, `app/manifest.ts` | Original illustrated category navigation, artwork, app icons and PWA shell |

The dinosaur mascot is original generated artwork. The globe and category stickers are custom SVGs. The interface serves Fredoka and Nunito from the app itself. All collection photos come from the user's submissions.

`npm run dev` and `npm run build` prepare the browser worker and WebAssembly files in `public/voice`. If using a custom deployment command, run `node scripts/voice-assets.mjs` before `next build`.
