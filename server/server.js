import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { testConnection } from './config/db.js';
import expensesRouter from './routes/expenses.js';
import commonItemsRouter from './routes/commonItems.js';
import incomesRouter from './routes/incomes.js';
import summaryRouter from './routes/summary.js';
import categoriesRouter from './routes/categories.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

app.use('/api/expenses', expensesRouter);
app.use('/api/common-items', commonItemsRouter);
app.use('/api/incomes', incomesRouter);
app.use('/api/summary', summaryRouter);
app.use('/api/categories', categoriesRouter);

app.get('/api/health', async (_req, res) => {
  const dbOk = await testConnection();
  res.json({ status: 'ok', app: 'dhan-tracker', mysql: dbOk });
});

// Serve built frontend in production
const distDir = path.resolve(__dirname, '..', 'dist');
app.use(express.static(distDir));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(distDir, 'index.html'), (err) => {
    if (err) next();
  });
});

app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

app.listen(PORT, async () => {
  console.log(`Dhan Tracker API running on http://localhost:${PORT}`);
  await testConnection();
});
