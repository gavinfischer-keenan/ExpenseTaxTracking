import { useState, useEffect } from 'react';
import { API } from '../App';

export default function ExpenseList() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [filters, setFilters] = useState({
    category: '',
    person: '',
    is_reimbursed: 'All',
    vendor_name: ''
  });

  const fetchExpenses = () => {
    setLoading(true);
    const query = new URLSearchParams();
    if (filters.category) query.append('category', filters.category);
    if (filters.person) query.append('person', filters.person);
    if (filters.is_reimbursed !== 'All') query.append('is_reimbursed', filters.is_reimbursed === 'true' ? 'true' : 'false');
    if (filters.vendor_name) query.append('vendor_name', filters.vendor_name);

    fetch(`${API}/api/expenses/list-report?${query.toString()}`)
      .then(res => res.json())
      .then(data => {
        setExpenses(data.expenses || []);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setExpenses([]);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchExpenses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  // Calculations for footer
  const totalAmount = expenses.reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0);
  const paidCount = expenses.filter(exp => exp.is_reimbursed).length;
  const unpaidCount = expenses.length - paidCount;

  return (
    <div className="expense-list">
      <h1>Expense List</h1>
      
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1rem 1.5rem' }}>
        <div className="grid-4">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Category</label>
            <select name="category" value={filters.category} onChange={handleFilterChange}>
              <option value="">All Categories</option>
              <option value="house_improvement">House Improvement</option>
              <option value="travel_reimbursable">Travel Reimbursable</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Person</label>
            <select name="person" value={filters.person} onChange={handleFilterChange}>
              <option value="">All People</option>
              <option value="Gavin">Gavin</option>
              <option value="Trish">Trish</option>
              <option value="Jamie">Jamie</option>
              <option value="Chris">Chris</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Paid Status</label>
            <select name="is_reimbursed" value={filters.is_reimbursed} onChange={handleFilterChange}>
              <option value="All">All</option>
              <option value="true">Paid</option>
              <option value="false">Unpaid</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Vendor Search</label>
            <input type="text" name="vendor_name" placeholder="Search vendors..." value={filters.vendor_name} onChange={handleFilterChange} />
          </div>
        </div>
      </div>

      <div className="table-container">
        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>Loading expenses...</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Vendor</th>
                <th>Description</th>
                <th>Amount</th>
                <th>Category</th>
                <th>Person</th>
                <th>Paid</th>
                <th style={{width:'50px'}}></th>
              </tr>
            </thead>
            <tbody>
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center' }}>No expenses found matching filters.</td>
                </tr>
              ) : (
                expenses.map(exp => (
                  <tr 
                    key={exp.id} 
                    className={!exp.category ? 'row-unflagged' : ''} 
                    style={{ cursor: 'pointer' }}
                    onClick={() => window.location.hash = `#add?edit=${exp.id}`}
                  >
                    <td>{exp.date ? exp.date.split('T')[0] : ''}</td>
                    <td>{exp.vendor_name}</td>
                    <td>{exp.description}</td>
                    <td>${Number(exp.amount).toFixed(2)}</td>
                    <td>
                      {!exp.category ? (
                        <span className="badge badge-warning">Unflagged</span>
                      ) : (
                        exp.category === 'house_improvement' ? '🏠 House' : '✈️ Travel'
                      )}
                    </td>
                    <td>{exp.person}</td>
                    <td>
                      <input type="checkbox" checked={!!exp.is_reimbursed} readOnly onClick={e => e.stopPropagation()} />
                    </td>
                    <td onClick={e => e.stopPropagation()}>
                      <button
                        className="btn btn-danger"
                        style={{ padding: '0.15rem 0.5rem', fontSize: '0.75rem', minWidth: 'auto' }}
                        onClick={async () => {
                          if (!confirm(`Delete "${exp.vendor_name || exp.description || 'this expense'}" ($${Number(exp.amount).toFixed(2)})?`)) return;
                          try {
                            const r = await fetch(`${API}/api/expenses/${exp.id}`, { method: 'DELETE' });
                            if (r.ok) fetchExpenses();
                          } catch (err) { console.error(err); }
                        }}
                      >✕</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {expenses.length > 0 && (
              <tfoot>
                <tr className="tfoot-row">
                  <td colSpan="3" style={{ textAlign: 'right' }}>Totals:</td>
                  <td>${totalAmount.toFixed(2)}</td>
                  <td></td>
                  <td></td>
                  <td>
                    {paidCount} Paid <br/>
                    {unpaidCount} Unpaid
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            )}
          </table>
        )}
      </div>
    </div>
  );
}
