import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const workflow = await readFile(new URL("../.github/workflows/deploy-preview.yml", import.meta.url), "utf8");

test("hardening branch is included in CI push validation", () => {
  assert.match(workflow, /push:\s*\n\s*branches:\s*\[main, hardening\/cloud-id-type-validation\]/);
});

test("pull requests run validation without deploying Pages", () => {
  assert.match(workflow, /pull_request:\s*\n\s*branches:\s*\[main\]/);
  assert.match(workflow, /if: github\.event_name != 'pull_request' && github\.ref == 'refs\/heads\/main'/);
});

test("preview branch and pull requests cannot enter the deploy job", () => {
  const deployJob = workflow.slice(workflow.indexOf("\n  deploy:"));
  assert.match(deployJob, /needs: test/);
  assert.match(deployJob, /if: github\.event_name != 'pull_request' && github\.ref == 'refs\/heads\/main'/);
  assert.doesNotMatch(deployJob, /if: github\.event_name != 'pull_request'\s*\n/);
});

test("workflow concurrency groups keep branch runs isolated", () => {
  assert.match(workflow, /group: gamer-place-preview-pages-\$\{\{ github\.event_name == 'pull_request' && github\.event\.pull_request\.number \|\| github\.ref \}\}/);
});
