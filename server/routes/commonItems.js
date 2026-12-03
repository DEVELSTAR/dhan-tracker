import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

const normalizeItem = (r) => ({ ...r, default_price: Number(r.default_price) });

// GET /api/common-items
router.get('/', async (_req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM common_items ORDER BY sort_order ASC, id ASC');
    res.json(rows.map(normalizeItem));
  } catch (err) {
    next(err);
  }
});

// PUT /api/common-items/reorder
router.put('/reorder', async (req, res, next) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'ids array is required' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (let i = 0; i < ids.length; i++) {
      await conn.query('UPDATE common_items SET sort_order = ? WHERE id = ?', [i + 1, Number(ids[i])]);
    }
    await conn.commit();
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// POST /api/common-items
router.post('/', async (req, res, next) => {
  try {
    const { name, default_price, quantity = '', category = 'Food', emoji = '🛒' } = req.body;
    if (!name || default_price === undefined || Number.isNaN(Number(default_price))) {
      return res.status(400).json({ error: 'name and default_price are required' });
    }

    const [maxRows] = await pool.query('SELECT COALESCE(MAX(sort_order), 0) AS m FROM common_items');
    const nextOrder = Number(maxRows[0]?.m || 0) + 1;

    const [result] = await pool.query(
      `INSERT INTO common_items (name, default_price, quantity, category, emoji, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        String(name).trim(),
        Number(default_price),
        String(quantity || '').trim(),
        String(category || 'Food').trim(),
        String(emoji || '🛒').trim(),
        nextOrder,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM common_items WHERE id = ?', [result.insertId]);
    res.status(201).json(normalizeItem(rows[0]));
  } catch (err) {
    next(err);
  }
});

// PUT /api/common-items/:id
router.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [existingRows] = await pool.query('SELECT * FROM common_items WHERE id = ?', [id]);
    const existing = existingRows[0];
    if (!existing) {
      return res.status(404).json({ error: 'Common item not found' });
    }

    const {
      name = existing.name,
      default_price = existing.default_price,
      quantity = existing.quantity,
      category = existing.category,
      emoji = existing.emoji,
    } = req.body;

    await pool.query(
      `UPDATE common_items
       SET name = ?, default_price = ?, quantity = ?, category = ?, emoji = ?
       WHERE id = ?`,
      [
        String(name).trim(),
        Number(default_price),
        String(quantity || '').trim(),
        String(category || 'Food').trim(),
        String(emoji || '🛒').trim(),
        id,
      ]
    );

    const [updatedRows] = await pool.query('SELECT * FROM common_items WHERE id = ?', [id]);
    res.json(normalizeItem(updatedRows[0]));
  } catch (err) {
    next(err);
  }
});

// DELETE /api/common-items/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [result] = await pool.query('DELETE FROM common_items WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Common item not found' });
    }
    res.json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
});

export default router;
