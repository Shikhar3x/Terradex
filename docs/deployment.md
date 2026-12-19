# Deploy TerraDex from GitHub to Vercel

[README](../README.md) · [Setup and privacy](setup.md) · [Vercel Git integration](https://vercel.com/docs/git/vercel-for-github)

TerraDex deploys as one Next.js application. A public source repository and a private collection can coexist. Each deployment needs its own service configuration.

## 1. Import the repository

[Fork TerraDex](https://github.com/Shikhar3x/Terradex/fork) if you do not own the repository you want to deploy. In [Vercel New Project](https://vercel.com/new), connect GitHub and select **Import** next to your repository.

Use the repository root and the Next.js preset. [vercel.json](../vercel.json) sets the install command to `npm ci --include=dev` and the build command to `npm run build`. Use Node.js 24, automatic output settings and Vercel’s default system variables. The build generates the browser voice assets.

## 2. Choose a Clerk setup

Vercel's Production environment serves the main project address. Clerk's Development and Production instances have separate users. Choose one setup before configuring Vercel.

### Testing with Clerk development accounts

To keep existing test accounts, use your current Clerk development instance and database. Configure the following in Vercel’s Production environment.

- Set `TERRADEX_PERSONAL_HOST` to the project's exact hostname, such as `my-guide.vercel.app`, without a protocol or path. Assign that domain to Production in Vercel, with `main` as the production branch.
- Use the matching `pk_test_` and `sk_test_` Clerk keys. Set `TERRADEX_ACCESS=authenticated` for any signed-in account. For restricted testing, set `TERRADEX_ACCESS=restricted` and supply exactly one Clerk ID in `TERRADEX_ALLOWED_USER_IDS`.
- Keep the database and OpenAI settings from the table below. Leave the personal host unset for Preview and local development.

The sign-in page is public. Private pages and APIs require a Clerk session. Clerk checks the session origin against the configured HTTPS address. [Clerk development instances](https://clerk.com/docs/guides/development/managing-environments) have reduced security and are unsuitable for production workloads. Avoid sensitive data. For a public service, remove `TERRADEX_PERSONAL_HOST` and use the live setup below.

### Live service

- **Clerk** requires a domain you own for its [production instance](https://clerk.com/docs/guides/development/deployment/production). Configure email and Google authentication, complete Clerk’s DNS steps, and use the exact OAuth callback URL shown by Clerk. Choose your registration policy in Clerk and [configure TerraDex access](setup.md#clerk).
- **MongoDB Atlas** needs a transaction-capable cluster. Use a scoped database user and configure network access for the deployed functions. The address used by a development machine does not cover deployment traffic. Prefer [static egress](https://vercel.com/docs/networking/static-ips) where available or another restricted setup. Choose a function region near the database.
- **OpenAI** needs project billing and access to the configured vision and transcription models. Set a spending alert before granting anyone else access.

> [!IMPORTANT]
> Clerk development and production users have distinct IDs, even for the same email. Moving to a production instance does not automatically transfer saved discoveries. Export existing records before a switch and retain the original database and account. JSON exports exclude photos.

## 3. Configure environment variables

Use the [environment template](../.env.example) and the [variable reference](setup.md#enable-identification-and-storage). Set the following in Vercel’s **Environment Variables** panel for **Production**.

| Variable | Production setting |
| --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Production key beginning with `pk_live_` |
| `CLERK_SECRET_KEY` | Matching secret beginning with `sk_live_` |
| `TERRADEX_ACCESS` | `authenticated` for everyone signed in, or `restricted` for selected users |
| `TERRADEX_ALLOWED_USER_IDS` | Comma-separated production user IDs for restricted access only |
| `MONGODB_URI` | Atlas connection string with credentials |
| `MONGODB_DB_NAME` | Target database, default `terradex` |
| `OPENAI_API_KEY` | Server-side project key |
| `OPENAI_MODEL` | Account-supported vision model, default `gpt-6.2-sol` |
| `OPENAI_TRANSCRIPTION_MODEL` | Account-supported transcription model, default `gpt-transcribe` |

Keep production secrets out of Git, build logs and pull request previews. Use separate test services for Preview. Review changes from forks before authorizing a build that can access any private value.

When `VERCEL_ENV=production`, the prebuild script checks required values, requires live Clerk keys by default, and checks for private settings exposed with a public prefix. The check validates configuration format only. To run it locally, provide values through the shell or an ignored `.env.production.local` file and run `npm run check:production`.

## 4. Deploy and verify

Select **Deploy**. Under **Settings → Domains**, connect the domain configured in Clerk. Finish DNS verification and wait for HTTPS. Changes to environment variables require a redeploy. By default, pushes to the production branch trigger new deployments.

1. In a signed-out browser, open `/collection` and confirm the sign-in redirect. A request to `/api/stats` should return HTTP 401.
2. Sign in and confirm that `/api/health` returns `ok: true`. In authenticated mode, test a second account and verify that it has its own collection. In restricted mode, confirm an unlisted account is denied.
3. Submit a non-sensitive test photo. Verify narration, a follow-up question, and a note after reloading. Remove only the test entry.
4. On a phone, test camera switching, microphone access, optional location and PWA installation. Deny a permission and confirm that upload or text input remains available.

Upload requests are bounded to 3.2 MB including multipart framing. The app streams JSON exports and sets a 120-second route maximum. Check [Vercel function limits](https://vercel.com/docs/functions/limitations) for your plan. A [code rollback](https://vercel.com/docs/instant-rollback) does not undo database changes.

## Update an existing deployment

With Vercel connected to the GitHub repository and `main` selected as the production branch, push changes from the repository root. Start on `main` with a clean working tree and pull before editing.

```sh
git switch main
git pull --ff-only
# Edit the project, then run the checks.
npm run verify
git status --short
git add -p
git diff --cached
git commit -m "Describe the change"
git push origin main
```

Stage new files individually with `git add path/to/file`. Check the staged diff for private data before committing. Keep credentials in Vercel and ignored local environment files.

Vercel builds the pushed commit automatically. In **Deployments**, confirm the commit matches GitHub, the environment is **Production** and the status is **Ready**. The same domain will serve the new build. GitHub checks run independently, so run verification locally before pushing. Changes made only in Vercel’s environment settings take effect on the next deployment.
