import { generateAssistantReply } from '../server/assistantService.js';

export default async function handler(req, res) {
  // Set CORS headers for Vercel serverless environment
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const message = await generateAssistantReply(body);
    return res.status(200).json({ message });
  } catch (error) {
    const status = error.name === 'ValidationError' ? 400 : 500;
    return res.status(status).json({
      error: error.message || 'Unable to generate a response right now.',
    });
  }
}
