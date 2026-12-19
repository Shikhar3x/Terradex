# Run TerraDex locally

[README](../README.md) · [Deployment](deployment.md) · [Contributing](../CONTRIBUTING.md)

## Local preview

From a fresh clone with Node.js 24 installed, run `npm ci` and `npm run dev`. Visit [localhost:3000](http://localhost:3000). With no configuration, camera capture, cropping and gallery uploads work locally. Private API calls require authentication. The preview does not create sample discoveries.

## Enable identification and storage

Copy [`.env.example`](../.env.example) to `.env.local` in the project root. If the file already exists, edit it in place. Keep it out of version control. Restart the development server after changes.

| Setting | Value |
| --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk publishable key for the current environment |
| `CLERK_SECRET_KEY` | Matching server key from the same Clerk instance |
| `TERRADEX_ACCESS` | `restricted` (default) or `authenticated` for everyone who signs in |
| `TERRADEX_ALLOWED_USER_IDS` | Comma-separated Clerk user IDs, required only for restricted access |
| `MONGODB_URI` | MongoDB connection string with credentials |
| `MONGODB_DB_NAME` | Database name, defaults to `terradex` |
| `OPENAI_API_KEY` | Server key for a funded OpenAI project |
| `OPENAI_MODEL` | Vision and structured output model, defaults to `gpt-6.2-sol` |
| `OPENAI_TRANSCRIPTION_MODEL` | Audio transcription model, defaults to `gpt-transcribe` |

Only the Clerk publishable key belongs in a public environment variable.

### Clerk

Create a [Clerk application](https://dashboard.clerk.com/) and enable email and [Google sign-in](https://clerk.com/docs/guides/configure/auth-strategies/social-connections/google). Use development keys locally. Create a user in the dashboard or visit [sign-up](http://localhost:3000/sign-up) with the keys configured.

Set `TERRADEX_ACCESS=authenticated` to let anyone who completes Clerk sign-in enter their own field guide immediately. Enable public registration in Clerk if new users should be able to join. Existing accounts keep their collections. The host pays for AI requests from all users.

For a private installation, use `TERRADEX_ACCESS=restricted` and copy each permitted account’s `user_…` ID from the Clerk dashboard into `TERRADEX_ALLOWED_USER_IDS`. An empty list in this mode denies access to everyone. Restart the server after changes.

### MongoDB Atlas

Create an [Atlas deployment](https://www.mongodb.com/docs/atlas/driver-connection/) and a database user with read and write access to the selected database. Allow your development IP in Atlas. Use the Node.js connection string and URL-encode special characters in credentials.

TerraDex creates indexes on first connection and uses transactions for related records. A replica set or sharded cluster is required. A standalone MongoDB process cannot run those transactions.

### OpenAI

Create a [project API key](https://developers.openai.com/api/docs/quickstart) and set usage alerts. Check the [model catalog](https://developers.openai.com/api/docs/models) for access. The identification model must support image inputs, the Responses API, and [structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs). The [transcription endpoint](https://developers.openai.com/api/docs/guides/speech-to-text) uses a separate model.

## Verify the installation

```sh
npm run check:services
npm run dev
```

The service check verifies database reachability and topology, Clerk credentials, and OpenAI model metadata. It makes no generation or transcription requests. A real scan is needed to verify billing, model inference and database writes.

Sign in and open [the health endpoint](http://localhost:3000/api/health). Try a non-sensitive photo, then reopen its entry from Collection to verify storage. Use HTTPS when testing on a phone. Browser permissions for camera and microphone usually require a secure context.

## Data and privacy

| Feature | Data flow |
| --- | --- |
| Capture | Preview frames stay in the browser. On submission, the client compresses the photo to a JPEG up to 1.8 MB. The server re-encodes it to strip metadata. |
| Identification and chat | OpenAI receives the submitted image, optional subject selection, or the question with its discovery analysis and up to ten recent messages. Responses requests use `store: false`. Review [OpenAI’s data controls](https://developers.openai.com/api/docs/guides/your-data). |
| Voice | Recordings of up to 30 seconds go to OpenAI for transcription. TerraDex does not store recordings. Review the transcript before sending a question. |
| Narration | Piper runs in the browser and downloads public English voice models on demand. The first download is about 92 MB. Device voices, including Hindi, may use online speech services. Set voice, speed and automatic playback in Profile. |
| Optional context | A Wikipedia lookup sends a subject title to Wikipedia. Location is rounded to three decimal places and stored with the discovery. Notes and coordinates are excluded from AI requests. |
| Storage | MongoDB stores the user’s discoveries, compressed images, settings, notes, and the latest 100 messages per discovery. Private API routes verify the signed-in user. |
| Offline access | The service worker caches the offline page and public icons. New AI requests require an internet connection. |

Profile exports records and conversations as JSON without photos. Deleting a discovery removes its image and conversation in the same transaction. Deleting a Clerk account alone does not purge MongoDB records.

Each account has daily limits of 30 analyses, 80 questions or comparisons, and 25 transcriptions. Attempts count even on provider errors. Choosing among several subjects can use a second analysis. Limits reset at midnight UTC and are defined in [lib/schema.ts](../lib/schema.ts). These per-user limits do not cap total spending across accounts.
