import { catalogAsset } from "@/catalog/catalog-asset";
import { CodeBlock } from "./CodeBlock";
import { RamsName } from "../brand/RamsName";

const installationPrompt = `Use RAMS for the interface goal from this conversation. Find my React application's instructions, existing RAMS imports, style entry and any src/rams/installation.json.

Use the installed rams-implement skill if available. Find the RAMS source package containing rams.json and tools/discover.mjs. In the public GitHub checkout it lives in public/rams-source. If you need the source, use the RAMS checkout at https://github.com/heypablozarate/rams.

Read the source package's llms.txt, AGENTS.md and docs/foundations.md. Run node tools/discover.mjs --query from the source package root and compare any returned decisions. Use --item to resolve each chosen ID. Read its guide and actual source before using its imports, props and callbacks.

Reuse installed items. For missing items, run node tools/install.mjs from the source package with --target set to the app's absolute path, --items set to the confirmed comma-separated IDs and --dry-run. Inspect the plan, preserve local edits, then install the items and dependencies. Keep one shared style entry and follow the app's explicit profile when present.

Verify the changed view's real imports and behavior. Build the app and check action hierarchy, relevant states, keyboard, focus and reflow. Report the exact RAMS IDs, any local fallback, checks performed and open gaps. Preserve existing app behavior and keep the changes local.`;

export default function InstallationGuide() {
  return (
    <>
      <h1 className="docs-page-title text-3xl font-semibold tracking-tight">
        Install <RamsName />
      </h1>
      <div className="docs-prose mt-6 space-y-7">
        <section>
          <h2 className="docs-section-title">Get the source from GitHub</h2>
          <p className="mt-3 text-muted-foreground">Browse components and usage here. Clone the GitHub repository to install the components you need, with their shared styles and licensed Geist fonts.</p>
          <div className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-2">
            <a className="docs-underlined-link" href="https://github.com/heypablozarate/rams">View source on GitHub</a>
            <a className="docs-underlined-link text-sm" href={catalogAsset("/rams-source/skills/README.md")}>Browse RAMS skills</a>
          </div>
          <div className="mt-4">
            <CodeBlock
              label="Terminal · clone the repository"
              code={'git clone https://github.com/heypablozarate/rams.git\ncd rams'}
            />
          </div>
        </section>
        <section>
          <h2 className="docs-section-title">Choose components</h2>
          <p className="mt-3 text-muted-foreground">
            Use the public <RamsName /> source checkout with an existing React application,
            TypeScript and a build tool that supports CSS imports. Check the
            manifest for Node and React requirements and component IDs.
          </p>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-3 text-sm">
            <a className="underline" href={catalogAsset("/rams-source/rams.json")}>Source manifest</a>
            <a className="underline" href={catalogAsset("/rams-source/README.md")}>Source README</a>
            <a className="underline" href={catalogAsset("/components.json")}>Component catalog</a>
          </div>
        </section>
        <section>
          <h2 className="docs-section-title">Install from source</h2>
          <p className="mt-3 text-muted-foreground">
            From the cloned repository root, inspect the installation plan:
          </p>
          <div className="mt-4">
            <CodeBlock
              label="Terminal · dry run"
              code="node public/rams-source/tools/install.mjs --target /path/to/app --items button,input,label --dry-run"
            />
          </div>
          <p className="mt-3 text-muted-foreground">
            The plan lists files and exact package versions. Conflicting files
            stop installation; keep your changes and resolve them before continuing.
            Then copy the selected source into <code>src/rams</code>:
          </p>
          <div className="mt-4">
            <CodeBlock
              label="Terminal · install"
              code="node public/rams-source/tools/install.mjs --target /path/to/app --items button,input,label"
            />
          </div>
          <p className="mt-3 text-muted-foreground">
            Install the package versions reported by the installer with your
            application's package manager.
          </p>
        </section>
        <section>
          <h2 className="docs-section-title">Import styles and exports</h2>
          <p className="mt-3 text-muted-foreground">
            Import the shared stylesheet once. Read each component's TypeScript
            exports and caller-owned callbacks before composing it.
          </p>
          <div className="mt-4">
            <CodeBlock
              label="TypeScript"
              code={'import "./rams/styles.css";\nimport { Button } from "./rams/components/button";\nimport { Input } from "./rams/components/input";\nimport { Label } from "./rams/components/label";'}
            />
          </div>
        </section>
        <section>
          <h2 className="docs-section-title">Use the public foundations</h2>
          <p className="mt-3 text-muted-foreground">
            The public core starts neutral. Customize semantic color, text and
            surface roles in your application while preserving fluid type, visible
            focus and reduced-motion behavior.
          </p>
          <p className="mt-3 text-muted-foreground">
            Geist Sans supplies UI and body type; Geist Serif Regular 400 is for
            editorial headings. Preserve the included SIL OFL 1.1 notices and use
            the supplied font styles.
          </p>
          <p className="mt-3 text-muted-foreground">
            Default density needs no attribute. The public stylesheet supports{" "}
            <code>data-density="compact"</code> and{" "}
            <code>data-density="wide"</code> on <code>html</code>.
          </p>
        </section>
        <section>
          <h2 className="docs-section-title">Add RAMS skills</h2>
          <p className="mt-3 text-muted-foreground">
            From the RAMS checkout, install the skills into <code>.agents/skills/</code> in your project.
            The installer keeps identical copies and reports any local edits before copying.
          </p>
          <div className="mt-4">
            <CodeBlock
              label="Terminal · install RAMS skills"
              code={'node public/rams-source/skills/install.mjs --target "/path/to/app"'}
            />
          </div>
          <p className="mt-3 text-muted-foreground">
            Open a new chat in your application and ask to use RAMS. The installer
            adds the workflow to the project instructions. Use <code>--activate-only</code>
            to add those instructions to an existing installation.
          </p>
        </section>
        <section>
          <h2 className="docs-section-title">Use with an agent</h2>
          <p className="mt-3 text-muted-foreground">
            Paste this into a coding agent in your React project. Tell it which
            components you want, or describe what you are building. No paths to fill in.
          </p>
          <div className="mt-4">
            <CodeBlock label="Agent installation prompt" code={installationPrompt} />
          </div>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-3 text-sm">
            <a className="underline" href={catalogAsset("/rams-source/AGENTS.md")}>Agent instructions</a>
            <a className="underline" href={catalogAsset("/rams-source/docs/interface-quality.md")}>Interface quality requirements</a>
            <a className="underline" href={catalogAsset("/rams-source/skills/rams-ui-research/SKILL.md")}>UI Research</a>
            <a className="underline" href={catalogAsset("/rams-source/docs/install-prompt.md")}>Installation prompt</a>
            <a className="underline" href={catalogAsset("/llms.txt")}>Agent reference</a>
          </div>
        </section>
      </div>
    </>
  );
}
