import { useState, useEffect } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Pie } from 'react-chartjs-2';
import { API } from '../App';

ChartJS.register(ArcElement, Tooltip, Legend);

export default function Reports() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/api/expenses/summary`)
      .then(res => res.json())
      .then(data => {
        setReport(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  if (loading) return <div style={{ padding: '2rem' }}>Loading reports...</div>;
  if (!report) return <div style={{ padding: '2rem' }}>Error loading data.</div>;

  const chartData = {
    labels: report.personTotals ? report.personTotals.map(p => p.person) : [],
    datasets: [
      {
        data: report.personTotals ? report.personTotals.map(p => p.total) : [],
        backgroundColor: ['#4fc3f7', '#81c784', '#ffa726', '#ef5350', '#ab47bc'],
        borderWidth: 0,
      },
    ],
  };

  return (
    <div className="reports">
      <h1>Reports</h1>
      
      <div className="grid-2">
        <div className="card" style={{ gridColumn: '1 / -1' }}>
          <h2>Per-Person Summary</h2>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Person</th>
                  <th>Total Entered</th>
                  <th>Total Reimbursed</th>
                  <th>Balance Owed</th>
                </tr>
              </thead>
              <tbody>
                {report.personTotals && report.personTotals.length > 0 ? (
                  report.personTotals.map(p => (
                    <tr key={p.person}>
                      <td><strong>{p.person}</strong></td>
                      <td>${p.total.toFixed(2)}</td>
                      <td style={{ color: 'var(--secondary-green)' }}>${p.reimbursed.toFixed(2)}</td>
                      <td style={{ color: p.owed > 0 ? 'var(--warning-orange)' : 'var(--text-main)' }}>
                        ${p.owed.toFixed(2)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan="4">No data</td></tr>
                )}
              </tbody>
              <tfoot>
                <tr className="tfoot-row">
                  <td>Grand Totals</td>
                  <td>${report.totalSpent?.toFixed(2) || '0.00'}</td>
                  <td>${report.totalReimbursed?.toFixed(2) || '0.00'}</td>
                  <td>${report.totalOwed?.toFixed(2) || '0.00'}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: '2rem' }}>
        <div className="card">
          <h2>Category Summary</h2>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Total</th>
                  <th>Reimbursed</th>
                  <th>Outstanding</th>
                </tr>
              </thead>
              <tbody>
                {report.categoryTotals && report.categoryTotals.length > 0 ? (
                  report.categoryTotals.map(c => (
                    <tr key={c.category || 'Uncategorized'}>
                      <td>{c.category || <span className="badge badge-warning">Unflagged</span>}</td>
                      <td>${c.total.toFixed(2)}</td>
                      <td style={{ color: 'var(--secondary-green)' }}>${c.reimbursed.toFixed(2)}</td>
                      <td>${c.owed.toFixed(2)}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan="4">No data</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card flex-center" style={{ flexDirection: 'column' }}>
          <h2>Share by Person</h2>
          <div style={{ width: '350px', height: '350px', marginTop: '1rem' }}>
            {report.personTotals && report.personTotals.length > 0 ? <Pie data={chartData} options={{ color: '#e0e0e0' }} /> : <p>No data</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
