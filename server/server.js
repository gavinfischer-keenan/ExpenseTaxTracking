import express from 'express';
import cors from 'cors';
import pg from 'pg';
import multer from 'multer';
import { parse } from 'csv-parse/sync';
import { readFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;
const PERSONS = ['Gavin', 'Trish', 'Jamie', 'Chris'];
const CATEGORIES = ['house_improvement', 'travel_reimbursable'];

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Serve uploaded receipts
const uploadsDir = join(__dirname, 'uploads');
if (!existsSync(uploadsDir)) mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));

// Serve client build
const clientDist = join(__dirname, '..', 'client', 'dist');
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
}

// File upload config
const upload = multer({ dest: join(uploadsDir, 'receipts'), limits: { fileSize: 20 * 1024 * 1024 } });

// ── Database ─────────────────────────────────────────────────────────────────
const pool = new pg.Pool({
  host: process.env.DB_HOST || '192.168.1.104',
  port: 5432,
  user: process.env.DB_USER || 'tracker',
  password: process.env.DB_PASS || 'pukalani',
  database: process.env.DB_NAME || 'expense_db',
  max: 10,
});

pool.on('error', (err) => console.error('DB pool error:', err.message));

// ── Health ───────────────────────────────────────────────────────────────────
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', timestamp: new Date().toISOString(), database: true });
  } catch (e) {
    res.status(500).json({ status: 'error', database: false, error: e.message });
  }
});

// ── Expenses CRUD ────────────────────────────────────────────────────────────

// GET /api/expenses — list with filters
app.get('/api/expenses', async (req, res) => {
  try {
    const { category, person, is_reimbursed, vendor_name, date_from, date_to, limit, offset } = req.query;
    const conditions = [];
    const params = [];
    let idx = 1;

    if (category) { conditions.push(`category = $${idx++}`); params.push(category); }
    if (person) { conditions.push(`person = $${idx++}`); params.push(person); }
    if (is_reimbursed !== undefined) { conditions.push(`is_reimbursed = $${idx++}`); params.push(is_reimbursed === 'true'); }
    if (vendor_name) { conditions.push(`vendor_name ILIKE $${idx++}`); params.push(`%${vendor_name}%`); }
    if (date_from) { conditions.push(`date >= $${idx++}`); params.push(date_from); }
    if (date_to) { conditions.push(`date <= $${idx++}`); params.push(date_to); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const lim = Math.min(parseInt(limit) || 500, 2000);
    const off = parseInt(offset) || 0;

    const { rows } = await pool.query(
      `SELECT * FROM expenses ${where} ORDER BY date DESC, id DESC LIMIT $${idx++} OFFSET $${idx++}`,
      [...params, lim, off]
    );
    // Also get total count for pagination
    const countResult = await pool.query(`SELECT COUNT(*) as total FROM expenses ${where}`, params);
    res.json({ expenses: rows, total: parseInt(countResult.rows[0].total) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/expenses — create one
app.post('/api/expenses', async (req, res) => {
  try {
    const { date, amount, vendor_name, description, part_number, sku, tax_amount,
            total_with_tax, num_items, payment_type, location, person, category,
            notes, import_source } = req.body;

    if (!date || amount == null || !person) {
      return res.status(400).json({ error: 'date, amount, and person are required' });
    }
    if (!PERSONS.includes(person)) {
      return res.status(400).json({ error: `person must be one of: ${PERSONS.join(', ')}` });
    }
    if (category && !CATEGORIES.includes(category)) {
      return res.status(400).json({ error: `category must be one of: ${CATEGORIES.join(', ')}` });
    }

    const { rows } = await pool.query(`
      INSERT INTO expenses (date, amount, vendor_name, description, part_number, sku,
        tax_amount, total_with_tax, num_items, payment_type, location, person, category,
        notes, import_source)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
      RETURNING *`,
      [date, amount, vendor_name || null, description || null, part_number || null,
       sku || null, tax_amount || null, total_with_tax || null, num_items || null,
       payment_type || null, location || null, person, category || null,
       notes || null, import_source || 'manual']
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// PUT /api/expenses/:id — update
app.put('/api/expenses/:id', async (req, res) => {
  try {
    const fields = ['date', 'amount', 'vendor_name', 'description', 'part_number', 'sku',
      'tax_amount', 'total_with_tax', 'num_items', 'payment_type', 'location',
      'person', 'category', 'is_reimbursed', 'notes'];
    const sets = [];
    const params = [];
    let idx = 1;

    for (const f of fields) {
      if (req.body[f] !== undefined) {
        sets.push(`${f} = $${idx++}`);
        params.push(req.body[f]);
      }
    }
    if (!sets.length) return res.status(400).json({ error: 'No fields to update' });
    sets.push(`updated_at = NOW()`);
    params.push(req.params.id);

    const { rows } = await pool.query(
      `UPDATE expenses SET ${sets.join(', ')} WHERE id = $${idx} RETURNING *`,
      params
    );
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// DELETE /api/expenses/:id
app.delete('/api/expenses/:id', async (req, res) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM expenses WHERE id = $1', [req.params.id]);
    if (!rowCount) return res.status(404).json({ error: 'Not found' });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── Bulk Import ──────────────────────────────────────────────────────────────

// Helper: normalize CSV column names to our schema
function normalizeRow(row) {
  return {
    date: row.date || row.Date || row.DATE || row.transaction_date || row['Transaction Date'] || row['Post Date'] || null,
    amount: parseFloat(row.amount || row.Amount || row.AMOUNT || row.total || row.Total || row.Debit || row.debit || 0),
    vendor_name: row.vendor_name || row.vendor || row.Vendor || row.merchant || row.Merchant || row.Description || row.description || null,
    description: row.description || row.Description || row.memo || row.Memo || row.Notes || row.notes || null,
    tax_amount: parseFloat(row.tax_amount || row.tax || row.Tax || 0) || null,
    total_with_tax: parseFloat(row.total_with_tax || row.total || row.Total || 0) || null,
    payment_type: row.payment_type || row['Payment Type'] || row.Card || row.card || null,
    location: row.location || row.Location || null,
    part_number: row.part_number || null,
    sku: row.sku || row.SKU || null,
    num_items: parseInt(row.num_items || row.quantity || row.Quantity) || null,
  };
}

// POST /api/import/csv/preview — parse CSV, return rows for user selection
app.post('/api/import/csv/preview', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const content = readFileSync(req.file.path, 'utf-8');
    const records = parse(content, { columns: true, skip_empty_lines: true, trim: true });

    const columns = records.length > 0 ? Object.keys(records[0]) : [];
    const rows = records.map((row, idx) => ({
      _idx: idx,
      _raw: row,
      ...normalizeRow(row),
    }));

    res.json({ columns, rows, total: rows.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/import/csv/selected — import only user-selected rows (JSON body)
app.post('/api/import/csv/selected', express.json({ limit: '10mb' }), async (req, res) => {
  try {
    const { rows, person, category } = req.body;
    if (!rows || !Array.isArray(rows)) return res.status(400).json({ error: 'rows array required' });
    if (!person || !PERSONS.includes(person)) return res.status(400).json({ error: 'Valid person required' });

    let imported = 0, skipped = 0;
    const errors = [];

    for (const row of rows) {
      try {
        if (!row.date || isNaN(parseFloat(row.amount))) {
          skipped++;
          errors.push(`Skipped: missing date or amount`);
          continue;
        }
        await pool.query(`
          INSERT INTO expenses (date, amount, vendor_name, description, tax_amount,
            total_with_tax, num_items, payment_type, location, part_number, sku,
            person, category, import_source)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'csv')`,
          [row.date, parseFloat(row.amount), row.vendor_name || null, row.description || null,
           row.tax_amount || null, row.total_with_tax || null, row.num_items || null,
           row.payment_type || null, row.location || null, row.part_number || null,
           row.sku || null, person, category || null]
        );
        imported++;
      } catch (err) {
        skipped++;
        errors.push(err.message);
      }
    }

    await pool.query(
      `INSERT INTO import_logs (source, filename, rows_imported, rows_skipped, errors) VALUES ('csv_selected', $1, $2, $3, $4)`,
      ['selected_import', imported, skipped, JSON.stringify(errors.slice(0, 20))]
    );

    res.json({ imported, skipped, errors: errors.slice(0, 10) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/import/csv — upload CSV file (legacy: imports all rows)
app.post('/api/import/csv', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const content = readFileSync(req.file.path, 'utf-8');
    const records = parse(content, { columns: true, skip_empty_lines: true, trim: true });

    const person = req.body.person;
    const category = req.body.category || null;
    if (!person || !PERSONS.includes(person)) {
      return res.status(400).json({ error: 'Valid person required for import' });
    }

    let imported = 0, skipped = 0;
    const errors = [];

    for (const row of records) {
      try {
        const date = row.date || row.Date || row.DATE || row.transaction_date;
        const amount = parseFloat(row.amount || row.Amount || row.AMOUNT || row.total || 0);
        if (!date || isNaN(amount)) { skipped++; errors.push(`Skipped row: missing date or amount`); continue; }

        await pool.query(`
          INSERT INTO expenses (date, amount, vendor_name, description, person, category, import_source)
          VALUES ($1, $2, $3, $4, $5, $6, 'csv')`,
          [date, amount,
           row.vendor_name || row.vendor || row.Vendor || row.merchant || row.Merchant || row.Description || null,
           row.description || row.Description || row.memo || row.Memo || null,
           person, category]
        );
        imported++;
      } catch (err) {
        skipped++;
        errors.push(err.message);
      }
    }

    await pool.query(
      `INSERT INTO import_logs (source, filename, rows_imported, rows_skipped, errors) VALUES ('csv', $1, $2, $3, $4)`,
      [req.file.originalname, imported, skipped, JSON.stringify(errors.slice(0, 20))]
    );

    res.json({ imported, skipped, errors: errors.slice(0, 10) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/import/json — upload JSON file
app.post('/api/import/json', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const content = readFileSync(req.file.path, 'utf-8');
    const records = JSON.parse(content);
    if (!Array.isArray(records)) return res.status(400).json({ error: 'JSON must be an array' });

    const person = req.body.person;
    const category = req.body.category || null;
    if (!person || !PERSONS.includes(person)) {
      return res.status(400).json({ error: 'Valid person required for import' });
    }

    let imported = 0, skipped = 0;
    const errors = [];

    for (const row of records) {
      try {
        if (!row.date || row.amount == null) { skipped++; continue; }
        await pool.query(`
          INSERT INTO expenses (date, amount, vendor_name, description, part_number, sku,
            tax_amount, total_with_tax, num_items, payment_type, location, person, category, import_source)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'json')`,
          [row.date, row.amount, row.vendor_name || null, row.description || null,
           row.part_number || null, row.sku || null, row.tax_amount || null,
           row.total_with_tax || null, row.num_items || null, row.payment_type || null,
           row.location || null, person, category]
        );
        imported++;
      } catch (err) {
        skipped++;
        errors.push(err.message);
      }
    }

    await pool.query(
      `INSERT INTO import_logs (source, filename, rows_imported, rows_skipped, errors) VALUES ('json', $1, $2, $3, $4)`,
      [req.file.originalname, imported, skipped, JSON.stringify(errors.slice(0, 20))]
    );

    res.json({ imported, skipped, errors: errors.slice(0, 10) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/import/receipt — upload receipt image for OCR (placeholder)
app.post('/api/import/receipt', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    // Placeholder — OCR parsers will be added per vendor with examples
    res.json({
      message: 'Receipt uploaded. Automated parsing coming soon — use manual entry for now.',
      file: req.file.filename,
      path: `/uploads/receipts/${req.file.filename}`
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── Reimbursements ───────────────────────────────────────────────────────────

app.get('/api/reimbursements', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM reimbursements ORDER BY created_at DESC');
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/reimbursements', async (req, res) => {
  try {
    const { entered_by, reimbursed_to, amount, notes } = req.body;
    if (!entered_by || !reimbursed_to || amount == null) {
      return res.status(400).json({ error: 'entered_by, reimbursed_to, and amount are required' });
    }
    if (!PERSONS.includes(entered_by) || !PERSONS.includes(reimbursed_to)) {
      return res.status(400).json({ error: `Persons must be one of: ${PERSONS.join(', ')}` });
    }
    const { rows } = await pool.query(
      `INSERT INTO reimbursements (entered_by, reimbursed_to, amount, notes) VALUES ($1,$2,$3,$4) RETURNING *`,
      [entered_by, reimbursed_to, amount, notes || null]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// DELETE /api/reimbursements/:id
app.delete('/api/reimbursements/:id', async (req, res) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM reimbursements WHERE id = $1', [req.params.id]);
    if (!rowCount) return res.status(404).json({ error: 'Not found' });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── Summary / Reports ────────────────────────────────────────────────────────

app.get('/api/expenses/summary', async (_req, res) => {
  try {
    // Only count COMPLETE entries (with category) in totals
    const byPerson = await pool.query(`
      SELECT person,
        COALESCE(SUM(CASE WHEN category IS NOT NULL THEN amount ELSE 0 END), 0) as total_spent,
        COALESCE(SUM(CASE WHEN category IS NOT NULL AND is_reimbursed THEN amount ELSE 0 END), 0) as total_reimbursed_expenses
      FROM expenses GROUP BY person ORDER BY person
    `);

    const byCategory = await pool.query(`
      SELECT category,
        COALESCE(SUM(amount), 0) as total,
        COALESCE(SUM(CASE WHEN is_reimbursed THEN amount ELSE 0 END), 0) as reimbursed
      FROM expenses WHERE category IS NOT NULL GROUP BY category
    `);

    const reimbursementsByPerson = await pool.query(`
      SELECT reimbursed_to as person, COALESCE(SUM(amount), 0) as total_reimbursed
      FROM reimbursements GROUP BY reimbursed_to
    `);

    const totals = await pool.query(`
      SELECT
        COALESCE(SUM(CASE WHEN category IS NOT NULL THEN amount ELSE 0 END), 0) as total_entered,
        COUNT(CASE WHEN category IS NULL THEN 1 END) as unflagged_count,
        COALESCE(SUM(CASE WHEN category IS NULL THEN amount ELSE 0 END), 0) as unflagged_amount
      FROM expenses
    `);

    const totalReimbursed = await pool.query(`SELECT COALESCE(SUM(amount), 0) as total FROM reimbursements`);

    res.json({
      by_person: byPerson.rows,
      by_category: byCategory.rows,
      reimbursements_by_person: reimbursementsByPerson.rows,
      total_entered: parseFloat(totals.rows[0].total_entered),
      total_reimbursed: parseFloat(totalReimbursed.rows[0].total),
      total_owed: parseFloat(totals.rows[0].total_entered) - parseFloat(totalReimbursed.rows[0].total),
      unflagged_count: parseInt(totals.rows[0].unflagged_count),
      unflagged_amount: parseFloat(totals.rows[0].unflagged_amount),
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── List report with live footer totals ──────────────────────────────────────
app.get('/api/expenses/list-report', async (req, res) => {
  try {
    const { category, person, is_reimbursed, vendor_name } = req.query;
    const conditions = [];
    const params = [];
    let idx = 1;

    if (category) { conditions.push(`category = $${idx++}`); params.push(category); }
    if (person) { conditions.push(`person = $${idx++}`); params.push(person); }
    if (is_reimbursed !== undefined) { conditions.push(`is_reimbursed = $${idx++}`); params.push(is_reimbursed === 'true'); }
    if (vendor_name) { conditions.push(`vendor_name ILIKE $${idx++}`); params.push(`%${vendor_name}%`); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await pool.query(
      `SELECT * FROM expenses ${where} ORDER BY date DESC, id DESC`, params
    );

    // Footer totals
    const footerResult = await pool.query(`
      SELECT
        COALESCE(SUM(amount), 0) as total_amount,
        COUNT(*) as total_rows,
        COUNT(CASE WHEN is_reimbursed THEN 1 END) as paid_count,
        COUNT(CASE WHEN NOT is_reimbursed THEN 1 END) as unpaid_count
      FROM expenses ${where}
    `, params);

    res.json({
      expenses: rows,
      footer: footerResult.rows[0],
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── SPA fallback ─────────────────────────────────────────────────────────────
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found' });
  const indexPath = join(clientDist, 'index.html');
  if (existsSync(indexPath)) return res.sendFile(indexPath);
  res.status(200).send('Expense Tracker API running. Client not built yet.');
});

// ── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Expense Tracker API listening on port ${PORT}`);
});

export default app;
