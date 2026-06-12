import fs from 'fs';
import path from 'path';

const palettePath = path.join(process.cwd(), 'palette.json');

export default function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('X-Palette-Mode', 'hosted');

  if (req.method === 'GET') {
    try {
      const data = fs.readFileSync(palettePath, 'utf-8');
      res.status(200).send(data);
    } catch {
      res.status(404).json({ error: 'palette.json not found' });
    }
    return;
  }

  if (req.method === 'PUT') {
    res.status(403).json({ error: 'Overwrite not available on hosted deployment. Use download instead.' });
    return;
  }

  res.status(405).json({ error: 'Method not allowed' });
}
