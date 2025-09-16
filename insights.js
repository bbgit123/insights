// Vercel Serverless Function: First-party proxy to Algolia Insights
export default async function handler(req, res) {
  // Allow only POST + preflight
  if (req.method === 'OPTIONS') {
    return res.status(204).setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGIN || '*')
      .setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
      .setHeader('Access-Control-Allow-Headers', 'Content-Type')
      .end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  // Basic origin check (optional but safer)
  const origin = req.headers.origin || '';
  const allowed = process.env.ALLOWED_ORIGIN || '';
  if (allowed && origin && origin !== allowed) {
    return res.status(403).json({ error: 'Forbidden origin' });
  }

  try {
    const eventsBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);

    const upstream = await fetch('https://insights.algolia.io/1/events', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Algolia-Application-Id': process.env.ALGOLIA_APP_ID,
        'X-Algolia-API-Key': process.env.ALGOLIA_API_KEY, // search-only key OK for Insights
      },
      body: eventsBody,
    });

    const text = await upstream.text();
    res.status(upstream.status)
      .setHeader('Content-Type', 'application/json')
      .setHeader('Access-Control-Allow-Origin', allowed || '*')
      .setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
      .setHeader('Access-Control-Allow-Headers', 'Content-Type')
      .send(text);
  } catch (e) {
    res.status(500)
      .setHeader('Access-Control-Allow-Origin', allowed || '*')
      .json({ error: 'Proxy error', detail: String(e) });
  }
}