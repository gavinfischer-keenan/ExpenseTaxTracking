import { useState, useEffect } from 'react';
import { API } from '../App';

export default function AddExpense() {
  const searchParams = new URLSearchParams(window.location.hash.split('?')[1] || '');
  const editId = searchParams.get('edit');

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    amount: '',
    person: '',
    category: '',
    vendor_name: '',
    description: '',
    part_number: '',
    sku: '',
    tax_amount: '',
    total_with_tax: '',
    num_items: '1',
    payment_type: '',
    location: '',
    notes: ''
  });

  const [message, setMessage] = useState('');

  useEffect(() => {
    if (editId) {
      fetch(`${API}/api/expenses/${editId}`)
        .then(res => res.json())
        .then(data => {
          if (data) {
            setFormData({
              ...data,
              date: data.date ? data.date.split('T')[0] : '',
              amount: data.amount || '',
              person: data.person || '',
              category: data.category || '',
              vendor_name: data.vendor_name || '',
              description: data.description || '',
              part_number: data.part_number || '',
              sku: data.sku || '',
              tax_amount: data.tax_amount || '',
              total_with_tax: data.total_with_tax || '',
              num_items: data.num_items || '1',
              payment_type: data.payment_type || '',
              location: data.location || '',
              notes: data.notes || ''
            });
          }
        })
        .catch(err => console.error('Error fetching edit expense:', err));
    }
  }, [editId]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    try {
      const url = editId ? `${API}/api/expenses/${editId}` : `${API}/api/expenses`;
      const method = editId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        setMessage(editId ? 'Expense updated successfully!' : 'Expense added successfully!');
        if (!editId) {
          setFormData({
            ...formData,
            amount: '',
            vendor_name: '',
            description: '',
            notes: ''
          });
        }
      } else {
        setMessage('Error saving expense.');
      }
    } catch (error) {
      console.error(error);
      setMessage('Error saving expense.');
    }
  };

  return (
    <div className="add-expense">
      <h1>{editId ? 'Edit Expense' : 'Add Expense'}</h1>
      
      {message && (
        <div className="card" style={{ marginBottom: '1rem', background: 'rgba(79, 195, 247, 0.1)', borderColor: 'var(--accent-blue)', color: 'var(--accent-blue)' }}>
          {message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="card">
        <div className="grid-2">
          <div className="form-group">
            <label>Date *</label>
            <input type="date" name="date" required value={formData.date} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Amount ($) *</label>
            <input type="number" step="0.01" name="amount" required value={formData.amount} onChange={handleChange} />
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label>Person *</label>
            <select name="person" required value={formData.person} onChange={handleChange}>
              <option value="">Select Person...</option>
              <option value="Gavin">Gavin</option>
              <option value="Trish">Trish</option>
              <option value="Jamie">Jamie</option>
              <option value="Chris">Chris</option>
            </select>
          </div>
          <div className="form-group">
            <label>Category (leave blank for unflagged)</label>
            <select name="category" value={formData.category} onChange={handleChange}>
              <option value="">-- Unflagged / Unknown --</option>
              <option value="house_improvement">House Improvement</option>
              <option value="travel_reimbursable">Travel Reimbursable</option>
            </select>
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label>Vendor Name</label>
            <input type="text" name="vendor_name" value={formData.vendor_name} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Description</label>
            <input type="text" name="description" value={formData.description} onChange={handleChange} />
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label>Part Number</label>
            <input type="text" name="part_number" value={formData.part_number} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>SKU</label>
            <input type="text" name="sku" value={formData.sku} onChange={handleChange} />
          </div>
        </div>

        <div className="grid-3">
          <div className="form-group">
            <label>Tax Amount</label>
            <input type="number" step="0.01" name="tax_amount" value={formData.tax_amount} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Total With Tax</label>
            <input type="number" step="0.01" name="total_with_tax" value={formData.total_with_tax} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Number of Items</label>
            <input type="number" name="num_items" value={formData.num_items} onChange={handleChange} />
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label>Payment Type</label>
            <select name="payment_type" value={formData.payment_type} onChange={handleChange}>
              <option value="">-- Select --</option>
              <option value="cash">Cash</option>
              <option value="credit_card">Credit Card</option>
              <option value="other">Other - Read Notes</option>
            </select>
          </div>
          <div className="form-group">
            <label>Location</label>
            <input type="text" name="location" value={formData.location} onChange={handleChange} />
          </div>
        </div>

        <div className="form-group">
          <label>Notes</label>
          <textarea name="notes" rows="3" value={formData.notes} onChange={handleChange}></textarea>
        </div>

        <div className="form-group">
          <label>Receipt Upload (Optional)</label>
          <input type="file" name="receipt" />
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }}>
          {editId ? 'Update Expense' : 'Save Expense'}
        </button>
      </form>
    </div>
  );
}
