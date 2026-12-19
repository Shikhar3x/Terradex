# TerraDex from GitHub to Vercel

This project runs as a single Next.js application. Use the project folder containing `package.json` and `vercel.json`. If you received the source ZIP, extract it first. No separate backend, file host or global Vercel install is needed.

## 1. Put TerraDex on GitHub

Create a [new GitHub repository](https://github.com/new) named `terradex`. Select **Private**. Leave README, .gitignore, and license unselected. Copy the HTTPS repository URL from GitHub.

Open PowerShell in your TerraDex folder. If you are starting from an extracted source ZIP without a local Git repository, initialize it first with `git init -b main`, then `git add .` and `git commit -m "Initial TerraDex release"`. The prepared local workspace already has this commit. Check that `git ls-files .env.local` prints nothing. Never upload your environment files, ZIP, build output, or personal data.

Follow [GitHub's push instructions](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github). Replace the example URL with your own and sign in when prompted.

```powershell
git remote add origin https://github.com/YOUR-USERNAME/terradex.git
git push -u origin main
```

Refresh the GitHub repository page. You should see `app`, `package.json`, and `vercel.json` at the top level. Open [Vercel New Project](https://vercel.com/new), connect GitHub, grant access to the private TerraDex repository, and click **Import**. Wait to click **Deploy** until you have configured the production settings below.

The included [Vercel settings](vercel.json) use the Next.js preset, `npm ci --include=dev` and `npm run build`. Keep the output directory automatic, [Node.js 24.x](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), Fluid compute and the default system environment variables enabled. This keeps the generated voice worker, WASM assets and server routes in the build. Never copy local `.next`, `node_modules`, `.env.local` or generated `public/voice` files to Vercel.

## 2. Set up the production account

1. Choose a domain you own for this app. Once the Vercel project exists, add it under **Settings → Domains** and follow the DNS records supplied by Vercel.
2. In the [Clerk dashboard](https://dashboard.clerk.com/), create the [production instance](https://clerk.com/docs/guides/development/deployment/production) for that domain. Complete Clerk DNS verification and certificate deployment. Enable email authentication. Configure your own Google OAuth credentials and use the exact callback URL shown by Clerk.
3. Create your own production user in Clerk and copy its `user_…` ID. Approve only accounts that should use the API budget. Restrict registration in Clerk as well if desired.
4. Before switching, export your current collection from Profile. Development and production Clerk users have different IDs. Even if the email matches, production starts with a separate library. Keep the local account and database available. The JSON export excludes photos. This release does not transfer or delete any records.

## 3. Connect Atlas and configure Vercel

Use a transaction-capable MongoDB Atlas cluster and a database user scoped to this app. Pick a Vercel function region close to Atlas. Allow the deployment's outbound network in Atlas. Your laptop's IP alone will not cover Vercel. Prefer [static egress IPs](https://vercel.com/docs/networking/static-ips) where available or another restricted networking arrangement. Avoid opening the database to the entire internet.

Expand **Environment Variables** on the Vercel import screen. Configure the values below for **Production**. If you need to adjust their scope, use **Project → Settings → Environment Variables**. Mark server secrets sensitive and keep live credentials out of Preview. Use distinct test accounts and data for Preview. The [environment template](.env.example) contains no secrets.

| Variable | Production value |
| --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk production publishable key beginning with `pk_live_` |
| `CLERK_SECRET_KEY` | Matching production secret beginning with `sk_live_` |
| `TERRADEX_ALLOWED_USER_IDS` | Comma-separated production user IDs |
| `MONGODB_URI` | Atlas connection string with URL-encoded credentials |
| `MONGODB_DB_NAME` | `terradex` or a separate production database |
| `OPENAI_API_KEY` | Server-side key for the intended OpenAI project |
| `OPENAI_MODEL` | `gpt-6.2-sol` or another accessible vision model supporting structured outputs |
| `OPENAI_TRANSCRIPTION_MODEL` | `gpt-transcribe` or another supported transcription model |

Only the Clerk publishable key belongs in the browser. Never paste secrets into chat or commit an environment file. Changes to Vercel variables need a new deployment.

When [VERCEL_ENV](https://vercel.com/docs/environment-variables/system-environment-variables) is `production`, the build checks required settings and rejects development Clerk keys. It never contacts your providers during this check. For an optional local format check, run `npm run check:production` with production values already in your shell or in an ignored `.env.production.local` in a separate secure checkout. The local development file is intentionally excluded from that command. The format check cannot prove credentials are valid.

## 4. Deploy and verify

Click **Deploy** in Vercel. Connect the domain from step 2 and wait for DNS and HTTPS to be ready. With the [Vercel GitHub integration](https://vercel.com/docs/git/vercel-for-github), future pushes to the production branch (`main`) trigger deployments automatically.

Use the configured HTTPS domain for Clerk sign-in. Verify the following before relying on the deployment.

- In a private window, opening `/collection` goes to sign-in and `/api/stats` returns HTTP 401. An unapproved account cannot access discoveries or paid AI.
- With your approved Google or email account, `/api/health` reports `ok: true`. This checks configuration and database reachability. Use a real scan to verify model access.
- Test camera and gallery on a phone, then check identification, narration, a voice question, note saving after reload and access from another signed-in device. Use a non-sensitive object. Verify deletion using only a test entry.
- Check browser permissions for camera, microphone and optional location. Check PWA installation and the public offline screen. The initial Piper download is about 92 MB.
- Review Vercel logs for errors without sharing secrets or personal content. If a later release fails, use [Vercel rollback](https://vercel.com/docs/instant-rollback) to restore the previous working deployment. Rolling back code does not revert database changes.

The application limits uploads to 3.2 MB including framing, streams JSON exports, and sets a 120-second route maximum. See [Vercel function limits](https://vercel.com/docs/functions/limitations) and [local verification details](TESTING.md).
