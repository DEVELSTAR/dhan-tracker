import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

const normalizeIncome = (r) => ({ ...r, amount: Number(r.amount) });

// GET /api/incomes?month=YYYY-MM
router.get('/', async (req, res, next) => {
  try {
    const { month } = req.query;
    const [rows] = month
      ? await pool.query(
          "SELECT * FROM incomes WHERE DATE_FORMAT(date, '%Y-%m') = ? ORDER BY date DESC, id DESC",
          [month]
        )
      : await pool.query('SELECT * FROM incomes ORDER BY date DESC, id DESC');
    res.json(rows.map(normalizeIncome));
  } catch (err) {
    next(err);
  }
});

// POST /api/incomes
router.post('/', async (req, res, next) => {
  try {
    const { source, type = 'salary', amount, date, notes = '' } = req.body;
    if (!source || amount === undefined || Number.isNaN(Number(amount)) || !date) {
      return res.status(400).json({ error: 'source, amount, and date are required' });
    }

    const [result] = await pool.query(
      `INSERT INTO incomes (source, type, amount, date, notes)
       VALUES (?, ?, ?, ?, ?)`,
      [
        String(source).trim(),
        type === 'other' ? 'other' : 'salary',
        Number(amount),
        String(date).trim(),
        String(notes || '').trim(),
      ]
    );

    const [rows] = await pool.query('SELECT * FROM incomes WHERE id = ?', [result.insertId]);
    res.status(201).json(normalizeIncome(rows[0]));
  } catch (err) {
    next(err);
  }
});

// PUT /api/incomes/:id
router.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [existingRows] = await pool.query('SELECT * FROM incomes WHERE id = ?', [id]);
    const existing = existingRows[0];
    if (!existing) {
      return res.status(404).json({ error: 'Income entry not found' });
    }

    const {
      source = existing.source,
      type = existing.type,
      amount = existing.amount,
      date = existing.date,
      notes = existing.notes,
    } = req.body;

    await pool.query(
      `UPDATE incomes
       SET source = ?, type = ?, amount = ?, date = ?, notes = ?
       WHERE id = ?`,
      [
        String(source).trim(),
        type === 'other' ? 'other' : 'salary',
        Number(amount),
        String(date).trim(),
        String(notes || '').trim(),
        id,
      ]
    );

    const [updatedRows] = await pool.query('SELECT * FROM incomes WHERE id = ?', [id]);
    res.json(normalizeIncome(updatedRows[0]));
  } catch (err) {
    next(err);
  }
});

// DELETE /api/incomes/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [result] = await pool.query('DELETE FROM incomes WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Income entry not found' });
    }
    res.json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
});

export default router;
