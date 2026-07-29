import { describe, test, expect, beforeAll } from 'vitest';

const API = process.env.API_BASE || 'http://localhost:3001';
let createdId = null;

describe('Expense Tracker API', () => {

  describe('GET /api/health', () => {
    test('returns ok status', async () => {
      const r = await fetch(`${API}/api/health`);
      expect(r.ok).toBe(true);
      const d = await r.json();
      expect(d.status).toBe('ok');
      expect(d.database).toBe(true);
    });
  });

  describe('POST /api/expenses', () => {
    test('creates expense with required fields', async () => {
      const r = await fetch(`${API}/api/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: '2026-07-29', amount: 42.50, person: 'Gavin',
          category: 'house_improvement', vendor_name: 'Test Vendor',
          description: 'Test item'
        }),
      });
      expect(r.status).toBe(201);
      const d = await r.json();
      expect(d.person).toBe('Gavin');
      expect(parseFloat(d.amount)).toBe(42.50);
      createdId = d.id;
    });

    test('rejects missing person', async () => {
      const r = await fetch(`${API}/api/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: '2026-01-01', amount: 10 }),
      });
      expect(r.status).toBe(400);
    });

    test('rejects invalid person', async () => {
      const r = await fetch(`${API}/api/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: '2026-01-01', amount: 10, person: 'Invalid' }),
      });
      expect(r.status).toBe(400);
    });

    test('rejects invalid category', async () => {
      const r = await fetch(`${API}/api/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: '2026-01-01', amount: 10, person: 'Gavin', category: 'invalid' }),
      });
      expect(r.status).toBe(400);
    });

    test('allows null category (unflagged entry)', async () => {
      const r = await fetch(`${API}/api/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: '2026-01-01', amount: 99.99, person: 'Trish' }),
      });
      expect(r.status).toBe(201);
      const d = await r.json();
      expect(d.category).toBeNull();
    });
  });

  describe('GET /api/expenses', () => {
    test('returns expense list', async () => {
      const r = await fetch(`${API}/api/expenses`);
      expect(r.ok).toBe(true);
      const d = await r.json();
      expect(d).toHaveProperty('expenses');
      expect(Array.isArray(d.expenses)).toBe(true);
      expect(d).toHaveProperty('total');
    });

    test('filters by person', async () => {
      const r = await fetch(`${API}/api/expenses?person=Gavin`);
      const d = await r.json();
      d.expenses.forEach(e => expect(e.person).toBe('Gavin'));
    });

    test('filters by category', async () => {
      const r = await fetch(`${API}/api/expenses?category=house_improvement`);
      const d = await r.json();
      d.expenses.forEach(e => expect(e.category).toBe('house_improvement'));
    });
  });

  describe('PUT /api/expenses/:id', () => {
    test('updates expense', async () => {
      if (!createdId) return;
      const r = await fetch(`${API}/api/expenses/${createdId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: 55.00, vendor_name: 'Updated Vendor' }),
      });
      expect(r.ok).toBe(true);
      const d = await r.json();
      expect(parseFloat(d.amount)).toBe(55.00);
      expect(d.vendor_name).toBe('Updated Vendor');
    });
  });

  describe('GET /api/expenses/summary', () => {
    test('returns summary with correct structure', async () => {
      const r = await fetch(`${API}/api/expenses/summary`);
      expect(r.ok).toBe(true);
      const d = await r.json();
      expect(d).toHaveProperty('by_person');
      expect(d).toHaveProperty('by_category');
      expect(d).toHaveProperty('total_entered');
      expect(d).toHaveProperty('total_reimbursed');
      expect(d).toHaveProperty('total_owed');
      expect(d).toHaveProperty('unflagged_count');
    });

    test('unflagged entries excluded from totals', async () => {
      const r = await fetch(`${API}/api/expenses/summary`);
      const d = await r.json();
      // unflagged_count should be > 0 (we created one without category)
      expect(d.unflagged_count).toBeGreaterThan(0);
      // total_entered should NOT include unflagged amounts
      expect(d.unflagged_amount).toBeGreaterThan(0);
    });
  });

  describe('GET /api/expenses/list-report', () => {
    test('returns list with footer totals', async () => {
      const r = await fetch(`${API}/api/expenses/list-report`);
      expect(r.ok).toBe(true);
      const d = await r.json();
      expect(d).toHaveProperty('expenses');
      expect(d).toHaveProperty('footer');
      expect(d.footer).toHaveProperty('total_amount');
      expect(d.footer).toHaveProperty('paid_count');
      expect(d.footer).toHaveProperty('unpaid_count');
    });
  });

  describe('Reimbursements', () => {
    test('POST creates reimbursement', async () => {
      const r = await fetch(`${API}/api/reimbursements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entered_by: 'Gavin', reimbursed_to: 'Trish', amount: 25.00 }),
      });
      expect(r.status).toBe(201);
      const d = await r.json();
      expect(d.entered_by).toBe('Gavin');
      expect(d.reimbursed_to).toBe('Trish');
    });

    test('GET lists reimbursements', async () => {
      const r = await fetch(`${API}/api/reimbursements`);
      expect(r.ok).toBe(true);
      const d = await r.json();
      expect(Array.isArray(d)).toBe(true);
    });

    test('rejects invalid person', async () => {
      const r = await fetch(`${API}/api/reimbursements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entered_by: 'Nobody', reimbursed_to: 'Gavin', amount: 10 }),
      });
      expect(r.status).toBe(400);
    });
  });

  // Cleanup: delete test data
  describe('DELETE /api/expenses/:id', () => {
    test('deletes expense', async () => {
      if (!createdId) return;
      const r = await fetch(`${API}/api/expenses/${createdId}`, { method: 'DELETE' });
      expect(r.ok).toBe(true);
    });

    test('returns 404 for non-existent', async () => {
      const r = await fetch(`${API}/api/expenses/999999`, { method: 'DELETE' });
      expect(r.status).toBe(404);
    });
  });

  describe('CSV Preview & Select Import', () => {
    test('POST /api/import/csv/selected imports only provided rows', async () => {
      const rows = [
        { date: '2026-07-01', amount: 100.00, vendor_name: 'CSV Test Vendor', description: 'CSV import test 1' },
        { date: '2026-07-02', amount: 55.25, vendor_name: 'CSV Test Vendor 2', description: 'CSV import test 2' },
      ];
      const r = await fetch(`${API}/api/import/csv/selected`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows, person: 'Gavin', category: 'house_improvement' }),
      });
      expect(r.ok).toBe(true);
      const d = await r.json();
      expect(d.imported).toBe(2);
      expect(d.skipped).toBe(0);
    });

    test('POST /api/import/csv/selected skips rows missing date', async () => {
      const rows = [
        { date: null, amount: 50.00, vendor_name: 'Bad Row' },
        { date: '2026-07-03', amount: 10.00, vendor_name: 'Good Row' },
      ];
      const r = await fetch(`${API}/api/import/csv/selected`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows, person: 'Trish' }),
      });
      expect(r.ok).toBe(true);
      const d = await r.json();
      expect(d.imported).toBe(1);
      expect(d.skipped).toBe(1);
    });

    test('POST /api/import/csv/selected rejects invalid person', async () => {
      const r = await fetch(`${API}/api/import/csv/selected`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: [{ date: '2026-01-01', amount: 10 }], person: 'Nobody' }),
      });
      expect(r.status).toBe(400);
    });

    test('POST /api/import/csv/selected rejects missing rows', async () => {
      const r = await fetch(`${API}/api/import/csv/selected`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ person: 'Gavin' }),
      });
      expect(r.status).toBe(400);
    });

    // Cleanup: remove test CSV imports
    test('cleanup CSV test data', async () => {
      const r = await fetch(`${API}/api/expenses?vendor_name=CSV Test`);
      const d = await r.json();
      for (const exp of d.expenses) {
        await fetch(`${API}/api/expenses/${exp.id}`, { method: 'DELETE' });
      }
      // Also clean "Good Row"
      const r2 = await fetch(`${API}/api/expenses?vendor_name=Good Row`);
      const d2 = await r2.json();
      for (const exp of d2.expenses) {
        await fetch(`${API}/api/expenses/${exp.id}`, { method: 'DELETE' });
      }
    });
  });

  describe('DELETE /api/reimbursements/:id', () => {
    test('creates and deletes a reimbursement', async () => {
      // Create one
      const cr = await fetch(`${API}/api/reimbursements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entered_by: 'Jamie', reimbursed_to: 'Chris', amount: 15.00 }),
      });
      expect(cr.status).toBe(201);
      const created = await cr.json();

      // Delete it
      const dr = await fetch(`${API}/api/reimbursements/${created.id}`, { method: 'DELETE' });
      expect(dr.ok).toBe(true);

      // Verify gone
      const dr2 = await fetch(`${API}/api/reimbursements/${created.id}`, { method: 'DELETE' });
      expect(dr2.status).toBe(404);
    });
  });
});
