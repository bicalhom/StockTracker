import { ResponsiveContainer, LineChart, Line, YAxis } from 'recharts';
import type { ChartDataPoint } from '../services/api';

interface SparklineProps {
  data: ChartDataPoint[];
  color: string;
}

export function Sparkline({ data, color }: SparklineProps) {
  if (!data || data.length === 0) return null;

  const minPrice = Math.min(...data.map(d => d.price));
  const maxPrice = Math.max(...data.map(d => d.price));
  
  // Provide a tiny buffer to avoid clipping the line at top/bottom
  const buffer = (maxPrice - minPrice) * 0.1;

  return (
    <div style={{ width: '100%', height: '60px' }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <YAxis 
            domain={[minPrice - buffer, maxPrice + buffer]} 
            hide 
          />
          <Line 
            type="monotone" 
            dataKey="price" 
            stroke={color} 
            strokeWidth={2} 
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
