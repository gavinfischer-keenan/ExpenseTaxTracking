import { useState } from 'react';
import { API } from '../App';

export default function ImportCenter() {
  const [tab, setTab] = useState('csv');
  const [file, setFile] = useState(null);
  const [person, setPerson] = useState('');
  const [category, setCategory] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleUpload = async () => {
    if (!file || !person) {
      alert("File and Person are required.");
      return;
    }
    
    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('person', person);
    if (category) formData.append('category', category);

    try {
      const res = await fetch(`${API}/api/import/${tab}`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      setResults(data);
    } catch (err) {
      console.error(err);
      setResults({ error: 'Failed to import file.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="import-center">
      <h1>Import Center</h1>
      
      <div className="card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid var(--card-border)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
          <button className={`btn ${tab === 'csv' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('csv')}>CSV File</button>
          <button className={`btn ${tab === 'json' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('json')}>JSON File</button>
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
              <option value="House Improvement">House Improvement</option>
              <option value="Travel Reimbursable">Travel Reimbursable</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label>File</label>
          <div style={{ border: '2px dashed var(--card-border)', padding: '2rem', textAlign: 'center', borderRadius: '8px' }}>
            <input type="file" accept={tab === 'csv' ? '.csv' : '.json'} onChange={e => setFile(e.target.files[0])} />
          </div>
        </div>

        <button className="btn btn-primary" onClick={handleUpload} disabled={loading || !file || !person}>
          {loading ? 'Importing...' : 'Upload & Import'}
        </button>
      </div>

      {results && (
        <div className="card" style={{ background: results.error ? 'rgba(239, 83, 80, 0.1)' : 'rgba(129, 199, 132, 0.1)' }}>
          <h3>Import Results</h3>
          {results.error ? (
            <p className="text-danger">{results.error}</p>
          ) : (
            <div>
              <p>Successfully imported: <strong>{results.imported || 0}</strong></p>
              <p>Skipped/Errors: <strong>{results.skipped || 0}</strong></p>
              {results.errors && results.errors.length > 0 && (
                <ul style={{ marginTop: '1rem', color: 'var(--danger-red)', fontSize: '0.9rem', paddingLeft: '1.5rem' }}>
                  {results.errors.map((err, i) => <li key={i}>{err}</li>)}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      <p style={{ marginTop: '2rem', fontSize: '0.9rem', textAlign: 'center' }}>
        🔧 Additional automated import tools (Lowe's, Amazon, Credit Card statements) will be added as we develop them with example data.
      </p>
    </div>
  );
}
