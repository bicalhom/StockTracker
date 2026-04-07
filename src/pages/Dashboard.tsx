import { useData } from '../context/DataContext';
import { AssetCard, ASSET_COLORS } from '../components/AssetCard';
import { Sparkline } from '../components/Sparkline';
import { formatPercentage } from '../utils/format';
import './Dashboard.css';

export default function Dashboard() {
  const { data, loading, error, refresh } = useData();

  if (loading) {
    return (
      <div className="loading-view">
        <div className="spinner"></div>
        <p>Fetching market data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-view">
        <h2>Connection Error</h2>
        <p>{error}</p>
        <button className="retry-button" onClick={refresh}>Retry</button>
      </div>
    );
  }

  const assets = ['AAPL', 'AMZN', 'NVDA', 'BTC', 'TSLA'].map(sym => data[sym]).filter(Boolean);
  const benchmark = data['^GSPC'];

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2>Market Overview</h2>
        {benchmark && (
          <div className="benchmark-pill">
            <span className="benchmark-label">S&P 500</span>
            <span className={`benchmark-val ${benchmark.change24h >= 0 ? 'positive' : 'negative'}`}>
              {formatPercentage(benchmark.change24h)}
            </span>
          </div>
        )}
      </div>

      <div className="asset-grid">
        {assets.map(asset => (
          <AssetCard key={asset.symbol} asset={asset} />
        ))}
      </div>
      
      {/* Benchmark summary trend preview */}
      {benchmark && (
        <div className="benchmark-overview card">
          <div className="benchmark-overview-header">
            <h3>S&P 500 Performance (1M)</h3>
          </div>
          <div className="benchmark-chart-container">
            <Sparkline data={benchmark.history1M} color={ASSET_COLORS['^GSPC']} />
          </div>
        </div>
      )}
    </div>
  );
}
