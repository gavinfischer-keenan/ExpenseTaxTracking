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
      .then(data => { setReport(data); setLoading(false); })
      .catch(err => { console.error(err); setLoading(false); });
  }, []);

  if (loading) return <div className="card" style={{ margin: '2rem' }}>Loading reports...</div>;
  if (!report) return <div className="card" style={{ margin: '2rem' }}>Error loading data.</div>;

  const personData = report.by_person || [];
  const reimbByPerson = report.reimbursements_by_person || [];
  const categoryData = report.by_category || [];

  // Build reimbursement lookup
  const reimbMap = {};
  reimbByPerson.forEach(r => { reimbMap[r.person] = parseFloat(r.total_reimbursed); });

  const chartData = {
    labels: personData.map(p => p.person),
    datasets: [{
      data: personData.map(p => parseFloat(p.total_spent)),
      backgroundColor: ['#4fc3f7', '#81c784', '#ffa726', '#ef5350'],
      borderWidth: 0,
    }],
  };

  const catLabel = (c) => c === 'house_improvement' ? '🏠 House Improvement' : '✈️ Travel / Reimbursable';

  return (
    <div className="reports">
      <h1>Reports</h1>

      <div className="card" style={{ marginBottom: '2rem' }}>
        <h2>Per-Person Summary</h2>
        <div className="table-container">
          <table>
            <thead>
              <tr><th>Person</th><th>Total Entered</th><th>Total Reimbursed</th><th>Balance Owed</th></tr>
            </thead>
            <tbody>
              {personData.length > 0 ? personData.map(p => {
                const spent = parseFloat(p.total_spent);
                const reimb = reimbMap[p.person] || 0;
                const owed = spent - reimb;
                return (
                  <tr key={p.person}>
                    <td><strong>{p.person}</strong></td>
                    <td>${spent.toFixed(2)}</td>
                    <td style={{ color: '#81c784' }}>${reimb.toFixed(2)}</td>
                    <td style={{ color: owed > 0 ? '#ffa726' : '#e0e0e0' }}>${owed.toFixed(2)}</td>
                  </tr>
                );
              }) : <tr><td colSpan="4">No data</td></tr>}
            </tbody>
            <tfoot>
              <tr className="tfoot-row">
                <td>Grand Totals</td>
                <td>${(report.total_entered || 0).toFixed(2)}</td>
                <td>${(report.total_reimbursed || 0).toFixed(2)}</td>
                <td>${(report.total_owed || 0).toFixed(2)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Category Summary</h2>
          <div className="table-container">
            <table>
              <thead>
                <tr><th>Category</th><th>Total</th><th>Reimbursed</th><th>Outstanding</th></tr>
              </thead>
              <tbody>
                {categoryData.length > 0 ? categoryData.map(c => {
                  const total = parseFloat(c.total);
                  const reimb = parseFloat(c.reimbursed);
                  return (
                    <tr key={c.category}>
                      <td>{catLabel(c.category)}</td>
                      <td>${total.toFixed(2)}</td>
                      <td style={{ color: '#81c784' }}>${reimb.toFixed(2)}</td>
                      <td>${(total - reimb).toFixed(2)}</td>
                    </tr>
                  );
                }) : <tr><td colSpan="4">No data</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <h2>Share by Person</h2>
          <div style={{ width: '300px', height: '300px', marginTop: '1rem' }}>
            {personData.length > 0
              ? <Pie data={chartData} options={{ plugins: { legend: { labels: { color: '#e0e0e0' } } } }} />
              : <p style={{color:'#888',textAlign:'center',marginTop:'3rem'}}>No data yet</p>
            }
          </div>
        </div>
      </div>
    </div>
  );
}
