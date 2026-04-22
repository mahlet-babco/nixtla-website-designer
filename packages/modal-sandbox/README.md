# Modal Sandbox

Runs JavaScript code securely for the Nixtla Forecast Chat.

## Setup

1. Install Modal: `pip install modal`
2. Authenticate: `modal setup`
3. Deploy: `modal deploy app.py`

After deploy, Modal prints endpoint URLs like:
```
Created web endpoint for nixtla-sandbox-transform => https://username--nixtla-sandbox-transform.modal.run
Created web endpoint for nixtla-sandbox-run => https://username--nixtla-sandbox-run.modal.run
```

4. Add to `.env.local`:
```
MODAL_TRANSFORM_URL=https://username--nixtla-sandbox-transform.modal.run
MODAL_RUN_URL=https://username--nixtla-sandbox-run.modal.run
MODAL_SANDBOX_SECRET=your-shared-secret
```

5. Also add to Vercel environment variables.

## Endpoints

- `POST /transform` – Runs `transformData(rawContent)` JS function, returns `{ dates, values, freq? }`
- `POST /run` – Runs arbitrary JS, returns `{ stdout, stderr, exitCode }`
