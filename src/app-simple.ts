import express from 'express';
import cors from 'cors';

const app = express();

// Middlewares
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Test API
app.get('/api/test', (req, res) => {
  res.status(200).json({ message: 'API funcionando correctamente', ip: req.ip });
});

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint no encontrado', path: req.path });
});

export default app;
