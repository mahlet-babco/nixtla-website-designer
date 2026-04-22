import { Sandbox } from "@vercel/sandbox";

/**
 * Run arbitrary JavaScript code in an ephemeral Vercel Sandbox (Firecracker microVM).
 *
 * Authentication is automatic on Vercel (OIDC token injected at runtime).
 * For local development, run `vercel link && vercel env pull` once to obtain
 * VERCEL_OIDC_TOKEN in .env.local.
 *
 * @param code   JavaScript source to execute. Use console.log() to emit output.
 * @param input  Optional data made available as the `INPUT` constant inside the script.
 */
export async function sandboxRunCode(
  code: string,
  input?: Record<string, unknown>
): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  const sandbox = await Sandbox.create({ runtime: "node24" });
  try {
    const inputLine =
      input != null ? `const INPUT = ${JSON.stringify(input)};\n` : "";
    const script = `${inputLine}${code}`;

    await sandbox.writeFiles([
      { path: "script.js", content: Buffer.from(script) },
    ]);

    const result = await sandbox.runCommand("node", ["script.js"]);
    return {
      stdout: await result.stdout(),
      stderr: await result.stderr(),
      exitCode: result.exitCode,
    };
  } finally {
    await sandbox.stop();
  }
}

/**
 * Run a user-provided `transformData(content)` JavaScript function against raw
 * file content and return the structured result `{ dates, values, freq? }`.
 *
 * @param code        JavaScript source that defines `function transformData(content) {...}`.
 * @param rawContent  Raw file content string passed as the function argument.
 */
export async function sandboxTransformData(
  code: string,
  rawContent: string
): Promise<{ dates?: string[]; values?: number[]; freq?: string; error?: string }> {
  const sandbox = await Sandbox.create({ runtime: "node24" });
  try {
    const script = `
${code}
const _result = transformData(${JSON.stringify(rawContent)});
console.log(JSON.stringify(_result));
`.trimStart();

    await sandbox.writeFiles([
      { path: "transform.js", content: Buffer.from(script) },
    ]);

    const result = await sandbox.runCommand("node", ["transform.js"]);
    const exitCode = result.exitCode;
    const stderr = await result.stderr();

    if (exitCode !== 0) {
      return { error: stderr || "Transform script exited with non-zero code" };
    }

    const stdout = (await result.stdout()).trim();
    try {
      return JSON.parse(stdout);
    } catch {
      return { error: `Failed to parse transform output: ${stdout}` };
    }
  } finally {
    await sandbox.stop();
  }
}
