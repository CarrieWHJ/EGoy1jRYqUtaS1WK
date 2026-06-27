# Digital Business Card + AI Assistant Proxy

This repository contains a small static digital business card (index.html) and a minimal Express proxy (server.js) to securely forward client requests to an n8n webhook.

Why the proxy?
- Exposing the n8n webhook URL in client-side code risks abuse and unwanted triggers. The proxy adds an authorization layer and optional HMAC signing before forwarding.

Files added
- `index.html` — the digital business card front-end. It calls `/api/trigger-agent` (a server endpoint) instead of exposing the n8n URL.
- `server.js` — a minimal Express app that validates an `x-api-key` header, rate-limits requests, and forwards them to the n8n webhook. It can also sign the forwarded payload with an HMAC secret.

Environment variables
Create a `.env` (or set env vars in your hosting provider) with:

```
N8N_URL=https://cw2026.app.n8n.cloud/workflow/KNVUnFVDCCQ539TF
API_KEY=replace_with_a_strong_random_value
HMAC_SECRET=optional_hmac_secret
PORT=3000
```

Quick start (local)

1. Install dependencies (Node.js 18+ recommended):

```bash
npm init -y
npm install express express-rate-limit node-fetch@2
# If using Node >= 18 you can remove node-fetch and use global fetch
```

2. Run with environment variables:

```bash
API_KEY=your_api_key HMAC_SECRET=your_hmac N8N_URL=https://... node server.js
```

3. Open `index.html` in a static host (or serve it from the same Express server) and ensure the browser can POST to `/api/trigger-agent`.

Security notes
- The proxy uses a simple `x-api-key` header check. For production, use stronger auth (signed JWT, session auth, CAPTCHA, or OAuth) and more robust rate-limiting.
- Keep `API_KEY` and `HMAC_SECRET` out of source control. Use your hosting provider's environment variable features.

Next steps I can help with
- Deploy the proxy to a serverless platform (Vercel/Netlify/Cloud Run) and show exact configs.
- Wire up the n8n webhook to verify the `X-Signature` HMAC.
- Replace the simple API key auth with a short-lived token flow or CAPTCHA.
