import { useState, useEffect } from 'react';
import Dashboard from './pages/Dashboard';
import AddExpense from './pages/AddExpense';
import ImportCenter from './pages/ImportCenter';
import ExpenseList from './pages/ExpenseList';
import Reimbursements from './pages/Reimbursements';
import Reports from './pages/Reports';

export const API = window.location.port === '5173' ? 'http://localhost:3001' : '';

function App() {
  const [currentHash, setCurrentHash] = useState(window.location.hash || '#dashboard');

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentHash(window.location.hash || '#dashboard');
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const renderPage = () => {
    const [path] = currentHash.split('?');
    switch (path) {
      case '#dashboard': return <Dashboard />;
      case '#add': return <AddExpense />;
      case '#import': return <ImportCenter />;
      case '#expenses': return <ExpenseList />;
      case '#reimbursements': return <Reimbursements />;
      case '#reports': return <Reports />;
      default: return <Dashboard />;
    }
  };

  const navItem = (hash, icon, text) => {
    const [path] = currentHash.split('?');
    const isActive = path === hash || (path === '' && hash === '#dashboard');
    return (
      <a href={hash} className={`nav-link ${isActive ? 'active' : ''}`}>
        <span>{icon}</span> {text}
      </a>
    );
  };

  return (
    <div className="app-container">
      <nav className="sidebar">
        <h2>ExpenseTracker</h2>
        {navItem('#dashboard', '📊', 'Dashboard')}
        {navItem('#add', '➕', 'Add Expense')}
        {navItem('#import', '📥', 'Import')}
        {navItem('#expenses', '📋', 'Expense List')}
        {navItem('#reimbursements', '💰', 'Reimbursements')}
        {navItem('#reports', '📈', 'Reports')}
      </nav>
      <main className="main-content">
        {renderPage()}
      </main>
    </div>
  );
}

export default App;
