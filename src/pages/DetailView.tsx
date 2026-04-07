import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { formatCurrency, formatPercentage } from '../utils/format';
import { ArrowLeft } from 'lucide-react';
import { ASSET_COLORS } from '../components/AssetCard';
import './DetailView.css';

export default function DetailView() {
  const { symbol } = useParams<{ symbol: string }>();
  const navigate = useNavigate();
  const { data, loading, error } = useData();

  const [timeframe, setTimeframe] = useState<'1M' | '1Y'>('1M');
  const [showBenchmark, setShowBenchmark] = useState(false);

  if (loading || error || !symbol || !data[symbol]) {
    // Relying on Dashboard to handle major loading state, but handle edge cases here
    return (
      <div className="detail-loading">
        <button className="back-button" onClick={() => navigate('/')}>
          <ArrowLeft size={20} /> Back to Dashboard
        </button>
        {loading && <div className="spinner" style={{marginTop: '2rem'}}></div>}
      </div>
    );
  }

  const asset = data[symbol];
  const benchmark = data['^GSPC'];
  const themeColor = ASSET_COLORS[symbol] || 'var(--color-accent)';
  const benchmarkColor = ASSET_COLORS['^GSPC'];

  // Combine data if benchmark is checked, normalize price for benchmark if we want percentage compare,
  // or simply show price if we just want overlapping trends. 
  // For relative performance, percentage change from start of period is best.
  const chartData = useMemo(() => {
    const assetHistory = timeframe === '1M' ? asset.history1M : asset.history1Y;
    const benchHistory = benchmark ? (timeframe === '1M' ? benchmark.history1M : benchmark.history1Y) : [];
    
    if (assetHistory.length === 0) return [];
    
    const assetStartPrice = assetHistory[0].price;
    const benchStartPrice = benchHistory.length > 0 ? benchHistory[0].price : 1;

    return assetHistory.map((point) => {
      const assetPerf = ((point.price - assetStartPrice) / assetStartPrice) * 100;
      
      // Attempt to map benchmark point
      // Yahoo finance points might not align 1:1 perfectly with Crypto, but for UI sake we map by index or closest date.
      // Here we assume roughly parallel arrays for simplicity, or we find closest date.
      let benchPerf = 0;
      if (benchHistory.length > 0) {
        // Find closest bench history point
        const closestBench = benchHistory.reduce((a, b) => {
            return Math.abs(b.date - point.date) < Math.abs(a.date - point.date) ? b : a;
        });
        benchPerf = ((closestBench.price - benchStartPrice) / benchStartPrice) * 100;
      }

      return {
        date: point.date,
        price: point.price, // standard absolute price
        assetPerf,          // relative %
        benchPerf           // relative benchmark %
      };
    });
  }, [asset, benchmark, timeframe]);

  const formatDate = (tickItem: number) => {
    const d = new Date(tickItem);
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: timeframe === '1Y' ? '2-digit' : undefined }).format(d);
  };

  const currentPrice = asset.price;
  const isPositive = asset.change24h >= 0;

  return (
    <div className="detail-view animate-fade-in">
      <button className="back-button" onClick={() => navigate('/')}>
        <ArrowLeft size={20} /> Back
      </button>

      <div className="detail-header">
        <div className="detail-title">
          <h1 style={{ color: themeColor }}>{asset.symbol}</h1>
          <span className="detail-name">{asset.name}</span>
        </div>
        <div className="detail-price-col">
          <span className="detail-price">{formatCurrency(currentPrice)}</span>
          <span className={`detail-change ${isPositive ? 'positive' : 'negative'}`}>
            {formatPercentage(asset.change24h)} (24h)
          </span>
        </div>
      </div>

      <div className="card detail-chart-card" style={{ '--card-accent': themeColor } as React.CSSProperties}>
        <div className="chart-controls">
          <div className="timeframe-toggles">
            <button 
              className={`toggle-btn ${timeframe === '1M' ? 'active' : ''}`}
              onClick={() => setTimeframe('1M')}
            >
              1M
            </button>
            <button 
              className={`toggle-btn ${timeframe === '1Y' ? 'active' : ''}`}
              onClick={() => setTimeframe('1Y')}
            >
              1Y
            </button>
          </div>
          
          {benchmark && (
            <label className="benchmark-toggle">
              <input 
                type="checkbox" 
                checked={showBenchmark} 
                onChange={(e) => setShowBenchmark(e.target.checked)}
              />
              <span className="slider"></span>
              Compare S&P 500
            </label>
          )}
        </div>

        <div className="chart-wrapper">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 20, right: 0, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
              <XAxis 
                dataKey="date" 
                tickFormatter={formatDate} 
                stroke="var(--text-tertiary)"
                tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                minTickGap={30}
              />
              <YAxis 
                yAxisId="right"
                orientation="right"
                tickFormatter={(val) => showBenchmark ? `${val.toFixed(1)}%` : formatCurrency(val)}
                stroke="var(--text-tertiary)"
                tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                domain={['auto', 'auto']}
              />
              
              <Tooltip 
                contentStyle={{ backgroundColor: 'var(--bg-main)', borderColor: 'var(--border-color)', borderRadius: '8px' }}
                itemStyle={{ color: 'var(--text-primary)' }}
                labelFormatter={(label) => formatDate(label as number)}
                formatter={(value: any, name: any) => {
                  if (name === 'assetPerf' || name === 'benchPerf') {
                    return [`${value.toFixed(2)}%`, name === 'assetPerf' ? asset.symbol : 'S&P 500'];
                  }
                  return [formatCurrency(value), 'Price'];
                }}
              />
              
              <Line 
                yAxisId="right"
                type="monotone" 
                dataKey={showBenchmark ? "assetPerf" : "price"} 
                stroke={themeColor} 
                strokeWidth={3} 
                dot={false}
                activeDot={{ r: 6, fill: themeColor, stroke: 'var(--bg-main)', strokeWidth: 2 }}
                isAnimationActive={true}
                animationDuration={500}
              />

              {showBenchmark && (
                <Line 
                  yAxisId="right"
                  type="monotone" 
                  dataKey="benchPerf" 
                  stroke={benchmarkColor} 
                  strokeWidth={2} 
                  strokeDasharray="5 5"
                  dot={false}
                  activeDot={{ r: 4, fill: benchmarkColor, stroke: 'var(--bg-main)', strokeWidth: 2 }}
                  isAnimationActive={true}
                  animationDuration={500}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
