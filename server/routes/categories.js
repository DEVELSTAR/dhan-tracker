import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

// GET /api/categories
router.get('/', async (_req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM categories ORDER BY sort_order ASC, id ASC');
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/categories
router.post('/', async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    if (!name) {
      return res.status(400).json({ error: 'Category name is required' });
    }

    const [existing] = await pool.query('SELECT id FROM categories WHERE LOWER(name) = LOWER(?)', [name]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Category already exists' });
    }

    const [maxRows] = await pool.query('SELECT COALESCE(MAX(sort_order), 0) AS m FROM categories');
    const nextOrder = Number(maxRows[0]?.m || 0) + 1;
    const [result] = await pool.query('INSERT INTO categories (name, sort_order) VALUES (?, ?)', [
      name,
      nextOrder,
    ]);

    const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// PUT /api/categories/:id
router.put('/:id', async (req, res, next) => {
  const id = Number(req.params.id);
  const newName = String(req.body?.name || '').trim();
  if (!newName) {
    return res.status(400).json({ error: 'Category name is required' });
  }

  const conn = await pool.getConnection();
  try {
    const [existingRows] = await conn.query('SELECT * FROM categories WHERE id = ?', [id]);
    const existing = existingRows[0];
    if (!existing) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const [dup] = await conn.query(
      'SELECT id FROM categories WHERE LOWER(name) = LOWER(?) AND id != ?',
      [newName, id]
    );
    if (dup.length > 0) {
      return res.status(409).json({ error: 'Category name already exists' });
    }

    await conn.beginTransaction();
    await conn.query('UPDATE categories SET name = ? WHERE id = ?', [newName, id]);
    await conn.query('UPDATE expenses SET category = ? WHERE category = ?', [newName, existing.name]);
    await conn.query('UPDATE common_items SET category = ? WHERE category = ?', [newName, existing.name]);
    await conn.commit();

    const [updatedRows] = await conn.query('SELECT * FROM categories WHERE id = ?', [id]);
    res.json(updatedRows[0]);
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// DELETE /api/categories/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [result] = await pool.query('DELETE FROM categories WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }
    res.json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
});

export default router;
