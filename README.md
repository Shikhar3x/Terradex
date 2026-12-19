<h1 align="center">TerraDex</h1>

<p align="center"><strong>A pocket field guide for the natural and built world.</strong></p>

<p align="center">
  <a href="https://terra-dex.vercel.app">Open TerraDex</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="docs/setup.md">Configuration</a> ·
  <a href="docs/deployment.md">Deploy on Vercel</a> ·
  <a href="CONTRIBUTING.md">Contribute</a> ·
  <a href="LICENSE">MIT license</a>
</p>

![TerraDex Explore screen with camera and upload actions, a dinosaur examining a butterfly, and illustrated category shortcuts](docs/assets/explore.png)

TerraDex turns a photo into an entry in your own searchable encyclopedia. Scan a fern to see how it reproduces, or point your camera at a circuit board to learn what its components do. Ask a follow-up question, listen to the answer, and keep your observations alongside the photo.

The [hosted app](https://terra-dex.vercel.app) uses Clerk Development for testing. Sign in with Google or email to start a collection. Use non-sensitive photos and notes.

## From a photo to a field note

- **Choose a subject.** Capture or upload a photo, crop it, and select an object when several are visible.
- **Explore the identification.** Review the proposed name, certainty, alternatives, and key traits. When a process applies, step through an illustrated diagram.
- **Listen and ask.** Hear new discoveries in English or Hindi. Ask by voice or text, then choose a quick answer or a deeper scientific explanation.
- **Build a collection.** Search by name, filter by category or elemental type, compare discoveries, add notes, and export your records.

## Quick start

Install [Node.js 24](https://nodejs.org/) and Git, then run

```sh
git clone https://github.com/Shikhar3x/Terradex.git
cd Terradex
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). You can try the camera, upload a photo, crop it, and retake it without creating an account or using API credits.

For identification and saving, follow the [setup guide](docs/setup.md). Each installation uses its own **Clerk** accounts, **MongoDB Atlas** database, and **OpenAI** API key. OpenAI usage may incur charges.

## Privacy and accuracy

The camera preview stays on your device. TerraDex sends a photo for identification only when you submit it. Voice questions use OpenAI transcription. Location sharing and Wikipedia lookups are optional. [See how data is handled](docs/setup.md#data-and-privacy).

Each signed-in user has a separate collection. Hosts can invite specific accounts or [allow everyone who signs in](docs/setup.md#clerk). AI requests from all accounts use the host’s OpenAI budget.

Identification can be wrong. Never rely on a scan to decide whether something is edible, toxic, medically safe, or safe to handle.

## Development

TerraDex is a single Next.js App Router project written in TypeScript. It uses Tailwind CSS, the OpenAI Responses API, Clerk, and the MongoDB Node.js driver. It can be installed as a PWA on supported browsers.

Run `npm run verify` to check types, lint the code, run the unit and integration tests, and build the app. See [Contributing](CONTRIBUTING.md) for browser tests and the code layout. To host your own instance, [connect a GitHub fork to Vercel](docs/deployment.md).

## License

TerraDex’s original code is available under the [MIT License](LICENSE). Dependencies, fonts, and speech models have [separate terms](docs/third-party.md).
