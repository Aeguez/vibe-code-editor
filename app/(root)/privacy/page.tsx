import { PolicyPage } from "@/modules/home/policy-page";

export const metadata = {
  title: { absolute: "Privacy Policy | VibeCode Editor" },
};

export default function Privacy() {
  return (
    <PolicyPage title="Privacy Policy">
      <p>
        This page explains how VibeCode Editor handles information when you sign
        in, save code, and use AI features.
      </p>
      <h2>Sign-in and hosting</h2>
      <p>
        GitHub handles sign-in. The app stores account details in MongoDB,
        including your name, email, avatar URL, GitHub account identifier, and
        OAuth tokens supplied by GitHub. Session cookies keep you signed in.
        Vercel hosts the app and processes requests and deployment logs.
      </p>
      <h2>Projects and drafts</h2>
      <p>
        MongoDB stores playground details, saved files, imported snapshots, and
        stars. You can delete playgrounds from the dashboard. The browser uses
        tab storage to recover unsaved edits and chat messages after a refresh.
        Close the tab when you finish on a shared device.
      </p>
      <h2>AI requests</h2>
      <p>
        Chat and code completion send prompts and relevant code context to
        OpenAI. The app asks OpenAI to disable response storage and records
        usage counts and estimated costs in MongoDB to enforce limits. Keep
        secrets and personal data out of prompts and code.
      </p>
      <h2>Imports and previews</h2>
      <p>
        For public imports, the server requests a repository archive from
        GitHub. Installing dependencies and running previews in your browser can
        send requests to package registries and other services used by the
        project.
      </p>
    </PolicyPage>
  );
}
