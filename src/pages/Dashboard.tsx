import { useData } from '../context/DataContext';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { AssetCard, ASSET_COLORS } from '../components/AssetCard';
import { formatCurrency, formatPercentage } from '../utils/format';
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
      
      {benchmark && (
        <div className="benchmark-overview card">
          <div className="benchmark-overview-header">
            <h3>S&P 500 Performance (1M)</h3>
            <div className="benchmark-latest">
              <span className="price">{formatCurrency(benchmark.price)}</span>
              <span className={`change ${benchmark.change24h >= 0 ? 'positive' : 'negative'}`}>
                {formatPercentage(benchmark.change24h)} (24h)
              </span>
            </div>
          </div>
          <div className="benchmark-chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={benchmark.history1M} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorBmk" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={ASSET_COLORS['^GSPC']} stopOpacity={0.3}/>
                    <stop offset="95%" stopColor={ASSET_COLORS['^GSPC']} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(val) => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(val))}
                  stroke="var(--text-tertiary)"
                  tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={30}
                />
                <YAxis 
                  domain={['auto', 'auto']}
                  tickFormatter={(val) => formatCurrency(val)}
                  stroke="var(--text-tertiary)"
                  tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  orientation="right"
                  width={80}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'var(--bg-main)', borderColor: 'var(--border-color)', borderRadius: '8px' }}
                  itemStyle={{ color: 'var(--text-primary)' }}
                  labelFormatter={(label) => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(label as number))}
                  formatter={(value: any) => [formatCurrency(value), 'S&P 500']}
                />
                <Area 
                  type="monotone" 
                  dataKey="price" 
                  stroke={ASSET_COLORS['^GSPC']} 
                  fillOpacity={1} 
                  fill="url(#colorBmk)" 
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
