import { Routes, Route, HashRouter } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import DetailView from './pages/DetailView';
import { DataProvider } from './context/DataContext';
import './App.css';

function App() {
  return (
    <DataProvider>
      <HashRouter>
        <div className="app-layout">
          {/* Header */}
          <header className="app-header">
            <div className="branding">
              <h1>Trader<span className="accent">+</span></h1>
            </div>
          </header>

          {/* Main Content */}
          <main className="main-content">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/asset/:symbol" element={<DetailView />} />
            </Routes>
          </main>
        </div>
      </HashRouter>
    </DataProvider>
  );
}

export default App;
