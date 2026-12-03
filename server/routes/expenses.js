import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

const normalizeExpense = (r) => ({ ...r, price: Number(r.price) });

// GET /api/expenses?date=YYYY-MM-DD&month=YYYY-MM&category=...&search=...&limit=...
router.get('/', async (req, res, next) => {
  try {
    const { date, month, category, search, limit } = req.query;
    const conditions = [];
    const params = [];

    if (date) {
      conditions.push('date = ?');
      params.push(date);
    } else if (month) {
      conditions.push("DATE_FORMAT(date, '%Y-%m') = ?");
      params.push(month);
    }

    if (category && category !== 'All') {
      conditions.push('category = ?');
      params.push(category);
    }

    if (search) {
      conditions.push('(LOWER(item) LIKE ? OR LOWER(notes) LIKE ?)');
      const q = `%${String(search).toLowerCase()}%`;
      params.push(q, q);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const limitClause = limit ? `LIMIT ${Math.min(Number(limit) || 100, 1000)}` : '';

    const [rows] = await pool.query(
      `SELECT * FROM expenses ${whereClause} ORDER BY date DESC, id DESC ${limitClause}`,
      params
    );

    res.json(rows.map(normalizeExpense));
  } catch (err) {
    next(err);
  }
});

// POST /api/expenses
router.post('/', async (req, res, next) => {
  try {
    const { item, price, date, quantity = '', category = 'Food', notes = '' } = req.body;
    if (!item || price === undefined || price === null || Number.isNaN(Number(price)) || !date) {
      return res.status(400).json({ error: 'item, price, and date are required' });
    }

    const [result] = await pool.query(
      `INSERT INTO expenses (item, price, date, quantity, category, notes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        String(item).trim(),
        Number(price),
        String(date).trim(),
        String(quantity || '').trim(),
        String(category || 'Food').trim(),
        String(notes || '').trim(),
      ]
    );

    const [rows] = await pool.query('SELECT * FROM expenses WHERE id = ?', [result.insertId]);
    res.status(201).json(normalizeExpense(rows[0]));
  } catch (err) {
    next(err);
  }
});

// PUT /api/expenses/:id
router.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [existingRows] = await pool.query('SELECT * FROM expenses WHERE id = ?', [id]);
    const existing = existingRows[0];
    if (!existing) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    const {
      item = existing.item,
      price = existing.price,
      date = existing.date,
      quantity = existing.quantity,
      category = existing.category,
      notes = existing.notes,
    } = req.body;

    await pool.query(
      `UPDATE expenses
       SET item = ?, price = ?, date = ?, quantity = ?, category = ?, notes = ?
       WHERE id = ?`,
      [
        String(item).trim(),
        Number(price),
        String(date).trim(),
        String(quantity || '').trim(),
        String(category || 'Food').trim(),
        String(notes || '').trim(),
        id,
      ]
    );

    const [updatedRows] = await pool.query('SELECT * FROM expenses WHERE id = ?', [id]);
    res.json(normalizeExpense(updatedRows[0]));
  } catch (err) {
    next(err);
  }
});

// DELETE /api/expenses/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [result] = await pool.query('DELETE FROM expenses WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    res.json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
});

export default router;
