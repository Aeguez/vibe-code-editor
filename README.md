<p align="center">
  <img src="./public/logo.svg" width="84" alt="" />
</p>

# VibeCode Editor

VibeCode is a browser-based code editor for building and testing JavaScript and TypeScript projects. Start with a template or import a public GitHub repository, edit files in Monaco, and run the project in a WebContainer. You can keep the AI assistant, editor, and live preview open side by side.

## Try a playground

1. Sign in with GitHub and choose **Add New** on the dashboard.
2. Select **React**, name the playground, and open `src/App.tsx`.
3. Open **AI** and try this prompt.

   > Add a counter with increment, decrement, and reset buttons. Use the existing project dependencies. Show the complete file and tell me where to paste it.

4. Copy the code block into the indicated file, save it, and try the buttons in the preview.
5. Return to the dashboard and star the project to keep it in the sidebar.

The six starters cover **React, Next.js, Vue, Angular, Express, and Hono**. For a backend project, use the preview to check a route and the terminal to inspect server output.

## How projects work

- **Editing and recovery.** Save individual files or all open changes to your account. Unsaved edits and chat history can recover after a refresh in the same tab. Save your work before closing the tab or switching devices.
- **AI assistance.** Ask questions about your project, review code, troubleshoot errors, or request inline completions. AI requests send prompts and relevant code context to OpenAI. Keep credentials out of prompts and source files.
- **Runtime.** WebContainers install dependencies and run the project in your browser. The Next.js server handles authentication, project storage, GitHub downloads, and AI requests.

### Import a public GitHub repository

Choose **Import GitHub Repository** and paste a URL such as `https://github.com/owner/repository`. VibeCode saves an independent copy of the default branch. Edits stay in your playground. There is no synchronization with GitHub.

Review the source and `package.json` before selecting **Install and run preview**. Installation and startup scripts can execute third-party code. Only run projects you trust.

| Import requirement | Details |
| --- | --- |
| Project structure | A root `package.json` declaring one of the six supported frameworks |
| Startup | Uses `npm run dev` when available, otherwise `npm run start` |
| Size | Up to 500 text files and 800 KB of text, with a 900 KB serialized project limit |
| Archive | Up to 5 MiB compressed and 12 MiB unpacked |
| Skipped content | Binary files, symbolic links, `.env*`, `.npmrc`, dependencies, and common build directories |

Projects that depend on skipped assets, external services, or native binaries may need changes before they run in the browser.

## Run locally

Use Node.js 24.11 or later in the 24.x series, npm, a MongoDB database, and a browser that supports WebContainers. You also need a GitHub OAuth app for sign-in and an OpenAI API key for AI features.

### 1. Install dependencies

```bash
git clone https://github.com/Aeguez/vibe-code-editor.git
cd vibe-code-editor
npm ci
```

### 2. Configure GitHub sign-in

[Register a GitHub OAuth app](https://github.com/settings/applications/new) with these local URLs.

| Field | Value |
| --- | --- |
| Homepage URL | `http://localhost:3000` |
| Authorization callback URL | `http://localhost:3000/api/auth/callback/github` |

### 3. Set environment variables

Create `.env.local` in the repository root. Replace the placeholders with your own values. Include the database name in the MongoDB connection string.

```dotenv
DATABASE_URL=mongodb://127.0.0.1:27017/vibecode
AUTH_URL=http://localhost:3000
AUTH_SECRET=replace_with_a_random_secret
AUTH_GITHUB_ID=your_github_oauth_client_id
AUTH_GITHUB_SECRET=your_github_oauth_client_secret
OPENAI_API_KEY=your_openai_api_key
```

Generate a value for `AUTH_SECRET` with `openssl rand -base64 32`. Keep these values server-side and leave `.env.local` out of Git.

### 4. Start the editor

```bash
npm run dev
```

Open [localhost:3000](http://localhost:3000) and sign in with GitHub.

## AI usage controls

The assistant uses `gpt-5.4-mini`. Each user can make up to 10 chat requests and 20 completion requests per UTC day, subject to a shared demo budget. The app tracks estimated usage in MongoDB and reserves funds before sending each request.

The default shared limits are $1 per UTC day and $4.50 total. These are application estimates. Review [the usage controls](./lib/demo-ai.ts) and your OpenAI billing settings before making a deployment public.

## Development checks

| Command | Purpose |
| --- | --- |
| `npm run lint` | Check application code with ESLint |
| `node --test tests/github-import.test.mjs` | Test repository imports against all six starters |
| `npm run build` | Create a production build using Webpack |
| `npm start` | Serve the production build locally |
| `npm run contract:emit` | Regenerate Prisma contract files after schema changes |

## Deploy to Vercel

Import the repository as a Next.js project using the repository root and `npm run build`. Configure the environment variables above in Vercel. Set `AUTH_URL` to the production origin and configure the production GitHub OAuth callback at `https://your-domain.example/api/auth/callback/github`. Use a separate OAuth app to keep local sign-in working.

Make sure the deployment can reach MongoDB. Preserve the playground isolation headers in [next.config.ts](./next.config.ts) so WebContainers can start. After deployment, test GitHub sign-in, a live preview, saving and reopening a project, and an AI request.
