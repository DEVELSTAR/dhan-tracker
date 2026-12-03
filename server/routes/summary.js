import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

// GET /api/summary?date=YYYY-MM-DD&month=YYYY-MM
router.get('/', async (req, res, next) => {
  try {
    const today = req.query.date || new Date().toISOString().slice(0, 10);
    const month = req.query.month || String(today).slice(0, 7);

    const [[todayRow]] = await pool.query(
      'SELECT COALESCE(SUM(price), 0) AS total, COUNT(*) AS count FROM expenses WHERE date = ?',
      [today]
    );

    const [[monthExpenseRow]] = await pool.query(
      "SELECT COALESCE(SUM(price), 0) AS total, COUNT(*) AS count FROM expenses WHERE DATE_FORMAT(date, '%Y-%m') = ?",
      [month]
    );

    const [monthIncomeRows] = await pool.query(
      "SELECT type, COALESCE(SUM(amount), 0) AS total FROM incomes WHERE DATE_FORMAT(date, '%Y-%m') = ? GROUP BY type",
      [month]
    );

    let salaryIncome = 0;
    let otherIncome = 0;
    for (const r of monthIncomeRows) {
      if (r.type === 'salary') salaryIncome += Number(r.total);
      else otherIncome += Number(r.total);
    }

    const totalIncome = salaryIncome + otherIncome;
    const totalMonthExpense = Number(monthExpenseRow?.total || 0);

    const [categoryBreakdownRows] = await pool.query(
      `SELECT category, COALESCE(SUM(price), 0) AS total, COUNT(*) AS count
       FROM expenses
       WHERE DATE_FORMAT(date, '%Y-%m') = ?
       GROUP BY category
       ORDER BY total DESC`,
      [month]
    );

    const [availableMonthRows] = await pool.query(
      `SELECT DISTINCT DATE_FORMAT(date, '%Y-%m') AS month
       FROM expenses
       ORDER BY month DESC`
    );

    res.json({
      today,
      month,
      todayExpense: Number(todayRow?.total || 0),
      todayCount: Number(todayRow?.count || 0),
      monthExpense: totalMonthExpense,
      monthCount: Number(monthExpenseRow?.count || 0),
      salaryIncome,
      otherIncome,
      totalIncome,
      netBalance: totalIncome - totalMonthExpense,
      categoryBreakdown: categoryBreakdownRows.map((r) => ({
        category: r.category,
        total: Number(r.total),
        count: Number(r.count),
      })),
      availableMonths: availableMonthRows.map((r) => r.month),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/summary/charts?year=2026&month=2026-12
router.get('/charts', async (req, res, next) => {
  try {
    const now = new Date();
    const defaultYear = String(now.getFullYear());
    const defaultMonth = now.toISOString().slice(0, 7);

    const year = String(req.query.year || defaultYear).slice(0, 4);
    const month = String(req.query.month || defaultMonth).slice(0, 7);

    const [yearRows] = await pool.query(
      "SELECT DISTINCT DATE_FORMAT(date, '%Y') AS year FROM expenses ORDER BY year DESC"
    );
    const years = yearRows.map((r) => r.year);

    const [expByMonthRows] = await pool.query(
      `SELECT DATE_FORMAT(date, '%m') AS m, COALESCE(SUM(price), 0) AS total
       FROM expenses
       WHERE DATE_FORMAT(date, '%Y') = ?
       GROUP BY m`,
      [year]
    );
    const expMonthMap = Object.fromEntries(expByMonthRows.map((r) => [r.m, Number(r.total)]));

    const [incByMonthRows] = await pool.query(
      `SELECT DATE_FORMAT(date, '%m') AS m, COALESCE(SUM(amount), 0) AS total
       FROM incomes
       WHERE DATE_FORMAT(date, '%Y') = ?
       GROUP BY m`,
      [year]
    );
    const incMonthMap = Object.fromEntries(incByMonthRows.map((r) => [r.m, Number(r.total)]));

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlySpikes = monthNames.map((label, idx) => {
      const mKey = String(idx + 1).padStart(2, '0');
      return {
        month: `${year}-${mKey}`,
        label,
        expense: expMonthMap[mKey] || 0,
        income: incMonthMap[mKey] || 0,
      };
    });

    const [mYear, mNum] = month.split('-').map(Number);
    const daysInMonth = mYear && mNum ? new Date(mYear, mNum, 0).getDate() : 30;
    const [expByDayRows] = await pool.query(
      `SELECT DATE_FORMAT(date, '%d') AS d, COALESCE(SUM(price), 0) AS total, COUNT(*) AS count
       FROM expenses
       WHERE DATE_FORMAT(date, '%Y-%m') = ?
       GROUP BY d`,
      [month]
    );
    const expDayMap = Object.fromEntries(
      expByDayRows.map((r) => [r.d, { total: Number(r.total), count: Number(r.count) }])
    );

    const dailySpikes = Array.from({ length: daysInMonth }, (_, i) => {
      const dKey = String(i + 1).padStart(2, '0');
      const info = expDayMap[dKey];
      return {
        day: i + 1,
        date: `${month}-${dKey}`,
        expense: info?.total || 0,
        count: info?.count || 0,
      };
    });

    res.json({
      year,
      month,
      years: years.length > 0 ? years : [defaultYear],
      monthlySpikes,
      dailySpikes,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
