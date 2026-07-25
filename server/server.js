import cors from 'cors';
import express from 'express';
import { generateAssistantReply } from './assistantService.js';

const app = express();
const port = Number(process.env.PORT || 3001);

app.use(cors({ origin: true }));
app.use(express.json({ limit: '256kb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/assistant', async (req, res) => {
  try {
    const message = await generateAssistantReply(req.body || {});
    res.json({ message });
  } catch (error) {
    const status = error.name === 'ValidationError' ? 400 : 500;
    res.status(status).json({
      error: error.message || 'Unable to generate a response right now.',
    });
  }
});

app.listen(port, '0.0.0.0', () => {
  console.log(`CalmPath AI server listening on http://localhost:${port}`);
});
