import { useState, useEffect } from 'react';
import { API } from '../App';

export default function Reimbursements() {
  const [reimbursements, setReimbursements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  
  const [formData, setFormData] = useState({
    entered_by: '',
    reimbursed_to: '',
    amount: '',
    notes: ''
  });

  const fetchReimbursements = () => {
    fetch(`${API}/api/reimbursements`)
      .then(res => res.json())
      .then(data => {
        setReimbursements(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchReimbursements();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    
    try {
      const res = await fetch(`${API}/api/reimbursements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      if (res.ok) {
        setMessage('Reimbursement recorded successfully!');
        setFormData({ entered_by: '', reimbursed_to: '', amount: '', notes: '' });
        fetchReimbursements();
      } else {
        setMessage('Failed to record reimbursement.');
      }
    } catch (err) {
      console.error(err);
      setMessage('Failed to record reimbursement.');
    }
  };

  return (
    <div className="reimbursements">
      <h1>Reimbursements</h1>
      
      {message && (
        <div className="card" style={{ marginBottom: '1rem', background: 'rgba(129, 199, 132, 0.1)', borderColor: 'var(--secondary-green)', color: 'var(--secondary-green)' }}>
          {message}
        </div>
      )}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h2>Record New Reimbursement</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Entered By (Payer) *</label>
              <select name="entered_by" required value={formData.entered_by} onChange={handleChange}>
                <option value="">Select...</option>
                <option value="Gavin">Gavin</option>
                <option value="Trish">Trish</option>
                <option value="Jamie">Jamie</option>
                <option value="Chris">Chris</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>Reimbursed To (Payee) *</label>
              <select name="reimbursed_to" required value={formData.reimbursed_to} onChange={handleChange}>
                <option value="">Select...</option>
                <option value="Gavin">Gavin</option>
                <option value="Trish">Trish</option>
                <option value="Jamie">Jamie</option>
                <option value="Chris">Chris</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>Amount ($) *</label>
              <input type="number" step="0.01" name="amount" required value={formData.amount} onChange={handleChange} />
            </div>
            
            <div className="form-group">
              <label>Notes</label>
              <input type="text" name="notes" value={formData.notes} onChange={handleChange} />
            </div>
            
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Record Reimbursement</button>
          </form>
        </div>

        <div className="card">
          <h2>Reimbursement History</h2>
          <div className="table-container">
            {loading ? <p>Loading...</p> : (
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>From</th>
                    <th>To</th>
                    <th>Amount</th>
                    <th>Notes</th>
                    <th style={{width:'50px'}}></th>
                  </tr>
                </thead>
                <tbody>
                  {reimbursements.length === 0 ? (
                    <tr><td colSpan="6" style={{ textAlign: 'center' }}>No reimbursements recorded.</td></tr>
                  ) : (
                    reimbursements.map(r => (
                      <tr key={r.id}>
                        <td>{r.created_at ? r.created_at.split('T')[0] : ''}</td>
                        <td>{r.entered_by}</td>
                        <td>{r.reimbursed_to}</td>
                        <td style={{ color: '#81c784' }}>${Number(r.amount).toFixed(2)}</td>
                        <td style={{ color: '#888', fontSize: '0.85rem' }}>{r.notes || ''}</td>
                        <td>
                          <button
                            className="btn btn-danger"
                            style={{ padding: '0.15rem 0.5rem', fontSize: '0.75rem', minWidth: 'auto' }}
                            onClick={async () => {
                              if (!confirm(`Delete reimbursement of $${Number(r.amount).toFixed(2)} from ${r.entered_by} to ${r.reimbursed_to}?`)) return;
                              try {
                                const res = await fetch(`${API}/api/reimbursements/${r.id}`, { method: 'DELETE' });
                                if (res.ok) fetchReimbursements();
                              } catch (err) { console.error(err); }
                            }}
                          >✕</button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
