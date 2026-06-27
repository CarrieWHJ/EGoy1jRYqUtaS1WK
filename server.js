// Simple Express proxy to securely forward client requests to the private n8n webhook.
// Usage: set environment variables N8N_URL (your n8n webhook URL), API_KEY (shared secret for client), HMAC_SECRET (optional, used to sign payload to n8n)

import express from 'express';
import rateLimit from 'express-rate-limit';
import fetch from 'node-fetch';
import crypto from 'crypto';

const app = express();
app.use(express.json());

// Rate limiter to slow down repeated requests from the same IP
const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute window
  max: 10, // limit each IP to 10 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(limiter);

const N8N_URL = process.env.N8N_URL; // e.g. https://cw2026.app.n8n.cloud/workflow/KNVUnFVDCCQ539TF
const API_KEY = process.env.API_KEY; // short secret that clients include in x-api-key header
const HMAC_SECRET = process.env.HMAC_SECRET; // optional: used to sign payload forwarded to n8n

if (!N8N_URL) {
  console.warn('Warning: N8N_URL is not set. The proxy will return 500 for requests.');
}

function signPayload(payload) {
  if (!HMAC_SECRET) return undefined;
  const hmac = crypto.createHmac('sha256', HMAC_SECRET);
  hmac.update(JSON.stringify(payload));
  return `sha256=${hmac.digest('hex')}`;
}

app.post('/api/trigger-agent', async (req, res) => {
  try {
    // Basic API key check to prevent public abuse. In production, prefer user auth or captcha.
    const clientKey = req.header('x-api-key');
    if (!API_KEY || clientKey !== API_KEY) {
      return res.status(401).json({ ok: false, message: 'Unauthorized' });
    }

    if (!N8N_URL) return res.status(500).json({ ok: false, message: 'Server misconfigured' });

    const payload = req.body || {};

    // Add server-side metadata to the payload
    const forwardPayload = {
      ...payload,
      proxied_at: new Date().toISOString(),
      proxied_by: 'digital_business_card_proxy'
    };

    const headers = { 'Content-Type': 'application/json' };
    const signature = signPayload(forwardPayload);
    if (signature) headers['X-Signature'] = signature;

    const response = await fetch(N8N_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify(forwardPayload),
    });

    const text = await response.text();

    if (!response.ok) {
      console.error('n8n webhook error', response.status, text);
      return res.status(502).json({ ok: false, message: 'Upstream error', status: response.status, body: text });
    }

    return res.status(200).json({ ok: true, message: 'Triggered', upstream: text });

  } catch (err) {
    console.error('Proxy error', err);
    return res.status(500).json({ ok: false, message: 'Internal server error' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Proxy server listening on port ${PORT}`));
