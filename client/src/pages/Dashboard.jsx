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

  if (loading) return <div className="card" style={{margin:'2rem'}}>Loading dashboard...</div>;
  if (!summary) return <div className="card" style={{margin:'2rem'}}>Error loading data.</div>;

  const personData = summary.by_person || [];
  const chartData = {
    labels: personData.map(p => p.person),
    datasets: [
      {
        data: personData.map(p => parseFloat(p.total_spent)),
        backgroundColor: ['#4fc3f7', '#81c784', '#ffa726', '#ef5350'],
        borderWidth: 0,
      },
    ],
  };

  const categoryData = summary.by_category || [];

  return (
    <div className="dashboard">
      <h1>Dashboard</h1>

      {summary.unflagged_count > 0 && (
        <div className="alert-danger">
          <strong>⚠️ Action Required:</strong> {summary.unflagged_count} entries need categorization — they will NOT count in totals until categorized.
        </div>
      )}

      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        <div className="card">
          <h3>Total Spent</h3>
          <p style={{ fontSize: '2rem', color: '#e0e0e0' }}>${(summary.total_entered || 0).toFixed(2)}</p>
        </div>
        <div className="card">
          <h3>Total Reimbursed</h3>
          <p style={{ fontSize: '2rem', color: '#81c784' }}>${(summary.total_reimbursed || 0).toFixed(2)}</p>
        </div>
        <div className="card">
          <h3>Total Owed</h3>
          <p style={{ fontSize: '2rem', color: '#ffa726' }}>${(summary.total_owed || 0).toFixed(2)}</p>
        </div>
        <div className="card">
          <h3>Unflagged Entries</h3>
          <p style={{ fontSize: '2rem', color: summary.unflagged_count > 0 ? '#ef5350' : '#e0e0e0' }}>{summary.unflagged_count || 0}</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <h3>Expenditures by Person</h3>
          <div style={{ width: '280px', height: '280px' }}>
            {personData.length > 0
              ? <Pie data={chartData} options={{ plugins: { legend: { labels: { color: '#e0e0e0' } } } }} />
              : <p style={{color:'#888',textAlign:'center',marginTop:'4rem'}}>No expense data yet</p>
            }
          </div>
        </div>

        <div className="card">
          <h3>Category Breakdown</h3>
          {categoryData.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
              {categoryData.map(cat => (
                <div key={cat.category} style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>{cat.category === 'house_improvement' ? '🏠 House Improvement' : '✈️ Travel / Reimbursable'}</span>
                  <strong>${parseFloat(cat.total).toFixed(2)}</strong>
                </div>
              ))}
            </div>
          ) : (
            <p style={{color:'#888'}}>No category data yet</p>
          )}

          <a href="#add" className="btn btn-primary" style={{ marginTop: '2rem', width: '100%', textDecoration: 'none', display: 'block', textAlign: 'center' }}>
            ➕ Quick Add Expense
          </a>
        </div>
      </div>
    </div>
  );
}
