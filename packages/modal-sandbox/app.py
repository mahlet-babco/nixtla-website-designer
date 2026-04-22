"""
Nixtla Forecast Chat – Modal Sandbox

Deploy with:
    modal deploy packages/modal-sandbox/app.py

The deploy will print two URLs:
    - https://<username>--nixtla-sandbox-transform.modal.run
    - https://<username>--nixtla-sandbox-run.modal.run

Set in .env.local:
    MODAL_TRANSFORM_URL=<transform endpoint URL>
    MODAL_RUN_URL=<run endpoint URL>
    MODAL_SANDBOX_SECRET=<a shared secret you choose>
"""

import modal
import json
import subprocess
import tempfile
import os

app = modal.App("nixtla-sandbox")

# Node.js image
nodejs_image = (
    modal.Image.debian_slim()
    .apt_install("nodejs", "npm")
)

SANDBOX_SECRET = os.environ.get("MODAL_SANDBOX_SECRET", "")


def verify_secret(request_dict: dict) -> bool:
    """Simple shared-secret auth."""
    if not SANDBOX_SECRET:
        return True  # No secret configured = open (dev mode)
    return request_dict.get("secret") == SANDBOX_SECRET


@app.function(image=nodejs_image, timeout=30)
@modal.web_endpoint(method="POST")
def transform(request: dict) -> dict:
    """
    Run a user-provided transformData(content) JS function with raw file content.
    Returns { dates: string[], values: number[], freq?: string } or { error: string }.
    """
    code = request.get("code", "")
    raw_content = request.get("rawContent", "")

    if not code:
        return {"error": "No code provided"}

    js_script = f"""
const rawContent = {json.dumps(raw_content)};

{code}

try {{
    const result = transformData(rawContent);
    if (!result || !Array.isArray(result.dates) || !Array.isArray(result.values)) {{
        console.error(JSON.stringify({{ error: "transformData must return {{ dates: string[], values: number[] }}" }}));
        process.exit(1);
    }}
    console.log(JSON.stringify(result));
}} catch (err) {{
    console.error(JSON.stringify({{ error: err.message || String(err) }}));
    process.exit(1);
}}
"""

    with tempfile.NamedTemporaryFile(mode="w", suffix=".js", delete=False) as f:
        f.write(js_script)
        temp_path = f.name

    try:
        result = subprocess.run(
            ["node", temp_path],
            capture_output=True,
            text=True,
            timeout=20,
        )

        if result.returncode != 0:
            err_output = result.stderr.strip()
            try:
                return json.loads(err_output)
            except Exception:
                return {"error": err_output[:500] or "Transformation failed"}

        output = result.stdout.strip()
        try:
            return json.loads(output)
        except Exception:
            return {"error": f"Invalid output from transformData: {output[:200]}"}

    except subprocess.TimeoutExpired:
        return {"error": "Code execution timed out (20s limit)"}
    finally:
        os.unlink(temp_path)


@app.function(image=nodejs_image, timeout=30)
@modal.web_endpoint(method="POST")
def run(request: dict) -> dict:
    """
    Run arbitrary JavaScript code in a Node.js sandbox.
    Returns { stdout: string, stderr: string, exitCode: number }.
    """
    code = request.get("code", "")
    input_data = request.get("input", None)

    if not code:
        return {"stdout": "", "stderr": "No code provided", "exitCode": 1}

    input_line = f"const INPUT = {json.dumps(input_data)};\n" if input_data is not None else ""
    js_script = f"{input_line}{code}\n"

    with tempfile.NamedTemporaryFile(mode="w", suffix=".js", delete=False) as f:
        f.write(js_script)
        temp_path = f.name

    try:
        result = subprocess.run(
            ["node", temp_path],
            capture_output=True,
            text=True,
            timeout=20,
        )
        return {
            "stdout": result.stdout,
            "stderr": result.stderr,
            "exitCode": result.returncode,
        }
    except subprocess.TimeoutExpired:
        return {"stdout": "", "stderr": "Execution timed out (20s limit)", "exitCode": 124}
    finally:
        os.unlink(temp_path)
