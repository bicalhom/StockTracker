import { useNavigate } from 'react-router-dom';
import type { AssetData } from '../services/api';
import { Sparkline } from './Sparkline';
import { formatCurrency, formatPercentage } from '../utils/format';
import { TrendingUp, TrendingDown } from 'lucide-react';
import './AssetCard.css';

export const ASSET_COLORS: Record<string, string> = {
  AAPL: 'var(--color-aapl)',
  AMZN: 'var(--color-amzn)',
  NVDA: 'var(--color-nvda)',
  BTC: 'var(--color-btc)',
  TSLA: 'var(--color-tsla)',
  '^GSPC': 'var(--color-sp500)',
};

interface AssetCardProps {
  asset: AssetData;
}

export function AssetCard({ asset }: AssetCardProps) {
  const navigate = useNavigate();
  const themeColor = ASSET_COLORS[asset.symbol] || 'var(--text-primary)';
  const isPositive = asset.change24h >= 0;

  return (
    <div 
      className="card asset-card" 
      onClick={() => navigate(`/asset/${encodeURIComponent(asset.symbol)}`)}
      style={{ '--card-accent': themeColor } as React.CSSProperties}
    >
      <div className="card-header">
        <div>
          <h2 className="asset-symbol">{asset.symbol}</h2>
          <span className="asset-name">{asset.name}</span>
        </div>
        <div className="asset-price-col">
          <span className="asset-price">{formatCurrency(asset.price)}</span>
          <span className={`asset-change ${isPositive ? 'positive' : 'negative'}`}>
            {isPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            {formatPercentage(asset.change24h)}
          </span>
        </div>
      </div>
      
      <div className="card-chart">
        <Sparkline data={asset.history1M} color={themeColor} />
      </div>
    </div>
  );
}
