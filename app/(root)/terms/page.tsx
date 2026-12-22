import { PolicyPage } from "@/modules/home/policy-page";

export const metadata = {
  title: { absolute: "Terms of Service | VibeCode Editor" },
};

export default function Terms() {
  return (
    <PolicyPage title="Terms of Service">
      <p>
        VibeCode Editor is a coding demo. Sign in with GitHub to create
        playgrounds, try the AI assistant, and run projects in your browser.
      </p>
      <h2>Using the playground</h2>
      <p>
        Use code you have permission to copy and run. Respect repository
        licenses and keep credentials and confidential information out of your
        projects and prompts. Do not attempt to access other accounts, bypass
        usage limits, or disrupt the service.
      </p>
      <h2>Running code</h2>
      <p>
        Review imported projects, installation scripts, and AI suggestions
        before running them. AI output may contain mistakes. Test changes before
        using them elsewhere.
      </p>
      <h2>Saving your work</h2>
      <p>
        Keep separate copies of important files. Browser drafts can disappear
        when you close a tab. Imports are snapshots, so editing a playground
        does not update the original GitHub repository.
      </p>
      <h2>Availability</h2>
      <p>
        AI features have per-user limits and a shared budget. They may become
        unavailable even when you can still edit your projects.
      </p>
    </PolicyPage>
  );
}
