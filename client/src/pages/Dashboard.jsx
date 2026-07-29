import { useState, useEffect } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Pie } from 'react-chartjs-2';
import { API } from '../App';

ChartJS.register(ArcElement, Tooltip, Legend);

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/api/expenses/summary`)
      .then(res => res.json())
      .then(data => {
        setSummary(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch summary:', err);
        setLoading(false);
      });
  }, []);

  if (loading) return <div>Loading dashboard...</div>;
  if (!summary) return <div>Error loading data.</div>;

  const chartData = {
    labels: summary.personTotals ? summary.personTotals.map(p => p.person) : [],
    datasets: [
      {
        data: summary.personTotals ? summary.personTotals.map(p => p.total) : [],
        backgroundColor: [
          '#4fc3f7',
          '#81c784',
          '#ffa726',
          '#ef5350',
          '#ab47bc'
        ],
        borderWidth: 0,
      },
    ],
  };

  return (
    <div className="dashboard">
      <h1>Dashboard</h1>
      
      {summary.unflaggedCount > 0 && (
        <div className="alert-danger">
          <strong>⚠️ Action Required:</strong> {summary.unflaggedCount} entries need categorization — they will NOT count in totals until categorized.
        </div>
      )}

      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        <div className="card">
          <h3>Total Spent</h3>
          <p style={{ fontSize: '2rem', color: 'var(--text-main)' }}>${summary.totalSpent?.toFixed(2) || '0.00'}</p>
        </div>
        <div className="card">
          <h3>Total Reimbursed</h3>
          <p style={{ fontSize: '2rem', color: 'var(--secondary-green)' }}>${summary.totalReimbursed?.toFixed(2) || '0.00'}</p>
        </div>
        <div className="card">
          <h3>Total Owed</h3>
          <p style={{ fontSize: '2rem', color: 'var(--warning-orange)' }}>${summary.totalOwed?.toFixed(2) || '0.00'}</p>
        </div>
        <div className="card">
          <h3>Unflagged Entries</h3>
          <p style={{ fontSize: '2rem', color: summary.unflaggedCount > 0 ? 'var(--danger-red)' : 'var(--text-main)' }}>{summary.unflaggedCount || 0}</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card flex-center" style={{ flexDirection: 'column' }}>
          <h3>Expenditures by Person</h3>
          <div style={{ width: '300px', height: '300px' }}>
             {summary.personTotals && summary.personTotals.length > 0 ? <Pie data={chartData} options={{ color: '#e0e0e0' }} /> : <p>No data</p>}
          </div>
        </div>
        
        <div className="card">
          <h3>Category Breakdown</h3>
          {summary.categoryTotals && summary.categoryTotals.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
              {summary.categoryTotals.map(cat => (
                <div key={cat.category} className="flex-between">
                  <span>{cat.category || 'Uncategorized'}</span>
                  <strong>${cat.total.toFixed(2)}</strong>
                </div>
              ))}
            </div>
          ) : (
            <p>No category data</p>
          )}
          
          <a href="#add" className="btn btn-primary" style={{ marginTop: '2rem', width: '100%', textDecoration: 'none' }}>
            ➕ Quick Add Expense
          </a>
        </div>
      </div>
    </div>
  );
}
