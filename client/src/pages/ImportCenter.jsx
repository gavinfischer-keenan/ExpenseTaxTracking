import { useState } from 'react';
import { API } from '../App';

export default function ImportCenter() {
  const [tab, setTab] = useState('csv');
  const [file, setFile] = useState(null);
  const [person, setPerson] = useState('');
  const [category, setCategory] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  // CSV Preview state
  const [previewRows, setPreviewRows] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [previewing, setPreviewing] = useState(false);

  // Step 1 for CSV: Preview the file
  const handlePreviewCSV = async () => {
    if (!file) { alert('Select a file first.'); return; }
    setPreviewing(true);
    setResults(null);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch(`${API}/api/import/csv/preview`, { method: 'POST', body: formData });
      const data = await res.json();
      if (data.error) { alert(data.error); setPreviewing(false); return; }
      setPreviewRows(data.rows || []);
      // Select all by default
      setSelected(new Set((data.rows || []).map((_, i) => i)));
    } catch (err) {
      console.error(err);
      alert('Failed to parse CSV.');
    } finally {
      setPreviewing(false);
    }
  };

  // Step 2 for CSV: Import selected rows
  const handleImportSelected = async () => {
    if (!person) { alert('Person is required.'); return; }
    if (selected.size === 0) { alert('No rows selected.'); return; }

    setLoading(true);
    const selectedRows = previewRows.filter((_, i) => selected.has(i));

    try {
      const res = await fetch(`${API}/api/import/csv/selected`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rows: selectedRows,
          person,
          category: category || null,
        }),
      });
      const data = await res.json();
      setResults(data);
      setPreviewRows(null); // Clear preview after import
    } catch (err) {
      console.error(err);
      setResults({ error: 'Failed to import.' });
    } finally {
      setLoading(false);
    }
  };

  // JSON direct import (no picker)
  const handleUploadJSON = async () => {
    if (!file || !person) { alert('File and Person are required.'); return; }
    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('person', person);
    if (category) formData.append('category', category);
    try {
      const res = await fetch(`${API}/api/import/json`, { method: 'POST', body: formData });
      const data = await res.json();
      setResults(data);
    } catch (err) {
      console.error(err);
      setResults({ error: 'Failed to import file.' });
    } finally {
      setLoading(false);
    }
  };

  const toggleRow = (idx) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(idx) ? next.delete(idx) : next.add(idx);
      return next;
    });
  };

  const toggleAll = () => {
    if (!previewRows) return;
    if (selected.size === previewRows.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(previewRows.map((_, i) => i)));
    }
  };

  const resetPreview = () => {
    setPreviewRows(null);
    setSelected(new Set());
    setFile(null);
    setResults(null);
  };

  // Format amount for display
  const fmt = (v) => {
    const n = parseFloat(v);
    return isNaN(n) ? '—' : `$${n.toFixed(2)}`;
  };

  return (
    <div className="import-center">
      <h1>Import Center</h1>

      <div className="card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
          <button className={`btn ${tab === 'csv' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => { setTab('csv'); resetPreview(); }}>CSV File</button>
          <button className={`btn ${tab === 'json' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => { setTab('json'); resetPreview(); }}>JSON File</button>
          <button className="btn btn-secondary" disabled style={{ opacity: 0.5, cursor: 'not-allowed' }}>More coming soon...</button>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label>Person (Required) *</label>
            <select value={person} onChange={e => setPerson(e.target.value)} required>
              <option value="">Select Person...</option>
              <option value="Gavin">Gavin</option>
              <option value="Trish">Trish</option>
              <option value="Jamie">Jamie</option>
              <option value="Chris">Chris</option>
            </select>
          </div>
          <div className="form-group">
            <label>Batch Category (Optional)</label>
            <select value={category} onChange={e => setCategory(e.target.value)}>
              <option value="">-- No Category (Unflagged) --</option>
              <option value="house_improvement">House Improvement</option>
              <option value="travel_reimbursable">Travel Reimbursable</option>
            </select>
          </div>
        </div>

        {!previewRows && (
          <>
            <div className="form-group">
              <label>File</label>
              <div style={{ border: '2px dashed rgba(255,255,255,0.15)', padding: '2rem', textAlign: 'center', borderRadius: '8px' }}>
                <input type="file" accept={tab === 'csv' ? '.csv' : '.json'} onChange={e => { setFile(e.target.files[0]); setResults(null); }} />
              </div>
            </div>

            {tab === 'csv' ? (
              <button className="btn btn-primary" onClick={handlePreviewCSV} disabled={previewing || !file}>
                {previewing ? 'Parsing...' : '📋 Preview CSV Rows'}
              </button>
            ) : (
              <button className="btn btn-primary" onClick={handleUploadJSON} disabled={loading || !file || !person}>
                {loading ? 'Importing...' : 'Upload & Import JSON'}
              </button>
            )}
          </>
        )}
      </div>

      {/* CSV Preview Picker Table */}
      {previewRows && (
        <div className="card" style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ margin: 0 }}>
              Select Rows to Import
              <span style={{ fontSize: '0.85rem', fontWeight: 400, marginLeft: '1rem', color: '#888' }}>
                {selected.size} of {previewRows.length} selected
              </span>
            </h2>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button className="btn btn-secondary" onClick={resetPreview}>← Back</button>
              <button className="btn btn-primary" onClick={handleImportSelected} disabled={loading || !person || selected.size === 0}>
                {loading ? 'Importing...' : `✅ Import ${selected.size} Selected`}
              </button>
            </div>
          </div>

          <div className="table-container" style={{ maxHeight: '500px', overflowY: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th style={{ width: '40px' }}>
                    <input type="checkbox" checked={selected.size === previewRows.length} onChange={toggleAll} />
                  </th>
                  <th>#</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Vendor</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                {previewRows.map((row, idx) => {
                  const isSelected = selected.has(idx);
                  const hasDate = !!row.date;
                  const hasAmount = !isNaN(parseFloat(row.amount)) && parseFloat(row.amount) !== 0;
                  const isValid = hasDate && hasAmount;

                  return (
                    <tr
                      key={idx}
                      style={{
                        opacity: isSelected ? 1 : 0.4,
                        background: !isValid ? 'rgba(239,83,80,0.08)' : isSelected ? 'rgba(79,195,247,0.05)' : 'transparent',
                        cursor: 'pointer',
                      }}
                      onClick={() => toggleRow(idx)}
                    >
                      <td onClick={e => e.stopPropagation()}>
                        <input type="checkbox" checked={isSelected} onChange={() => toggleRow(idx)} />
                      </td>
                      <td style={{ color: '#666', fontSize: '0.8rem' }}>{idx + 1}</td>
                      <td>{row.date || <span style={{ color: '#ef5350' }}>missing</span>}</td>
                      <td>{hasAmount ? fmt(row.amount) : <span style={{ color: '#ef5350' }}>missing</span>}</td>
                      <td>{row.vendor_name || '—'}</td>
                      <td style={{ maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.description || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="tfoot-row">
                  <td colSpan="3" style={{ textAlign: 'right' }}>Selected Total:</td>
                  <td>
                    {fmt(previewRows.filter((_, i) => selected.has(i)).reduce((s, r) => s + (parseFloat(r.amount) || 0), 0))}
                  </td>
                  <td colSpan="2"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Import Results */}
      {results && (
        <div className="card" style={{ background: results.error ? 'rgba(239, 83, 80, 0.1)' : 'rgba(129, 199, 132, 0.1)' }}>
          <h3>Import Results</h3>
          {results.error ? (
            <p style={{ color: '#ef5350' }}>{results.error}</p>
          ) : (
            <div>
              <p>Successfully imported: <strong style={{ color: '#81c784' }}>{results.imported || 0}</strong></p>
              <p>Skipped/Errors: <strong>{results.skipped || 0}</strong></p>
              {results.errors && results.errors.length > 0 && (
                <ul style={{ marginTop: '1rem', color: '#ef5350', fontSize: '0.9rem', paddingLeft: '1.5rem' }}>
                  {results.errors.map((err, i) => <li key={i}>{err}</li>)}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      <p style={{ marginTop: '2rem', fontSize: '0.9rem', textAlign: 'center', color: '#666' }}>
        🔧 Additional automated import tools (Lowe's, Amazon, Credit Card statements) will be added as we develop them with example data.
      </p>
    </div>
  );
}
