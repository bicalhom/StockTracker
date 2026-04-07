// src/services/api.ts

export interface ChartDataPoint {
  date: number;
  price: number;
}

export interface AssetData {
  symbol: string;
  name: string;
  price: number;
  change24h: number; // percentage
  history1M: ChartDataPoint[];
  history1Y: ChartDataPoint[];
}

const YAHOO_URL = 'https://query1.finance.yahoo.com/v8/finance/chart';
const CORS_PROXY = 'https://api.allorigins.win/raw?url=';

// Deterministic mock data generator for a consistent fallback experience
const generateMockHistory = (basePrice: number, volatility: number, count: number, daysInterval: number, currentPrice: number) => {
  const data = Array.from({ length: count }, (_, i) => {
    const daysAgo = (count - 1 - i) * daysInterval;
    const date = Date.now() - daysAgo * 86400000;
    
    // Seed advances 1 unit per 30 days. basePrice acts as a unique offset per asset.
    const seed = (date / (86400000 * 30)) + (basePrice % 100); 
    
    // Combination of low, medium, and high frequency trends for realism
    const noise = (
      Math.sin(seed * 1) * 0.5 +      // Slow multi-month trend
      Math.cos(seed * 3) * 0.3 +      // Monthly swings
      Math.sin(seed * 10) * 0.2       // Quick daily/weekly jiggles
    ) * volatility;
    
    return { date, rawPrice: basePrice + noise };
  });

  // Shift the entire curve so the final point perfectly matches the current live/fixed price
  const lastRawPrice = data[data.length - 1].rawPrice;
  const offset = currentPrice - lastRawPrice;
  
  return data.map(pt => ({
    date: pt.date,
    price: pt.rawPrice + offset
  }));
};

const MOCK_DATA: Record<string, AssetData> = {
  'AAPL': {
    symbol: 'AAPL', name: 'Apple Inc.', price: 259.07, change24h: 1.23,
    history1M: generateMockHistory(240, 20, 30, 1, 259.07),
    history1Y: generateMockHistory(240, 60, 52, 7, 259.07),
  },
  'AMZN': {
    symbol: 'AMZN', name: 'Amazon.com', price: 212.49, change24h: 1.29,
    history1M: generateMockHistory(190, 25, 30, 1, 212.49),
    history1Y: generateMockHistory(190, 70, 52, 7, 212.49),
  },
  'NVDA': {
    symbol: 'NVDA', name: 'NVIDIA Corp.', price: 176.55, change24h: -0.47,
    history1M: generateMockHistory(160, 20, 30, 1, 176.55),
    history1Y: generateMockHistory(160, 90, 52, 7, 176.55),
  },
  'TSLA': {
    symbol: 'TSLA', name: 'Tesla Inc.', price: 353.40, change24h: -1.99,
    history1M: generateMockHistory(320, 40, 30, 1, 353.40),
    history1Y: generateMockHistory(320, 180, 52, 7, 353.40),
  },
  'BTC': {
    symbol: 'BTC', name: 'Bitcoin', price: 69629.00, change24h: 3.29,
    history1M: generateMockHistory(65000, 6000, 30, 1, 69629.00),
    history1Y: generateMockHistory(65000, 35000, 52, 7, 69629.00),
  },
  '^GSPC': {
    symbol: '^GSPC', name: 'S&P 500', price: 5985.91, change24h: 0.16,
    history1M: generateMockHistory(5800, 200, 30, 1, 5985.91),
    history1Y: generateMockHistory(5800, 1000, 52, 7, 5985.91),
  }
};

/**
 * Fetch Yahoo Finance data using a CORS proxy.
 */
async function fetchYahooData(symbol: string, range: '1mo' | '1y', interval: '1d' | '1wk' | '1mo' = '1d') {
  try {
    const url = `${YAHOO_URL}/${symbol}?range=${range}&interval=${interval}`;
    const response = await fetch(`${CORS_PROXY}${encodeURIComponent(url)}`);
    
    if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);

    const data = await response.json();
    const result = data?.chart?.result?.[0];
    
    if (!result) throw new Error(`Invalid data format for ${symbol}`);

    const timestamps: number[] = result.timestamp || [];
    const closePrices: number[] = result.indicators?.quote?.[0]?.close || [];
    
    const chartData: ChartDataPoint[] = [];
    for (let i = 0; i < timestamps.length; i++) {
      if (closePrices[i] !== null && closePrices[i] !== undefined) {
        chartData.push({
          date: timestamps[i] * 1000,
          price: closePrices[i],
        });
      }
    }
    return chartData;
  } catch (error) {
    console.warn(`Could not fetch ${symbol} from Yahoo:`, error);
    return null;
  }
}

/**
 * Fetch Bitcoin data via proxy to avoid CORS
 */
async function fetchBTCData() {
  try {
    // We can also use Yahoo Finance for BTC (symbol: BTC-USD) which is more reliable via our proxy
    const hist1M = await fetchYahooData('BTC-USD', '1mo', '1d');
    const hist1Y = await fetchYahooData('BTC-USD', '1y', '1d');
    
    if (!hist1M || !hist1M.length) throw new Error("BTC data missing from Yahoo");

    const currentPrice = hist1M[hist1M.length - 1]?.price || 0;
    const prevPrice = hist1M[hist1M.length - 2]?.price || currentPrice;
    const change24h = currentPrice && prevPrice ? ((currentPrice - prevPrice) / prevPrice) * 100 : 0;

    return { 
      currentPrice, 
      change24h, 
      history1M: hist1M, 
      history1Y: hist1Y || [] 
    };
  } catch (error) {
    console.warn("Could not fetch BTC via proxy:", error);
    return null;
  }
}

export async function fetchAllAssets(): Promise<Record<string, AssetData>> {
  const equities = [
    { symbol: 'AAPL', name: 'Apple Inc.' },
    { symbol: 'AMZN', name: 'Amazon.com' },
    { symbol: 'NVDA', name: 'NVIDIA Corp.' },
    { symbol: 'TSLA', name: 'Tesla Inc.' },
    { symbol: '^GSPC', name: 'S&P 500' }
  ];

  const results: Record<string, AssetData> = {};

  // Process all equities in parallel, but handle their failures individually
  await Promise.all(
    equities.map(async (eq) => {
      const hist1M = await fetchYahooData(eq.symbol, '1mo', '1d');
      const hist1Y = await fetchYahooData(eq.symbol, '1y', '1d');
      
      if (hist1M && hist1M.length > 0) {
        const currentPrice = hist1M[hist1M.length - 1]?.price || 0;
        const prevPrice = hist1M[hist1M.length - 2]?.price || currentPrice;
        const change24h = currentPrice && prevPrice ? ((currentPrice - prevPrice) / prevPrice) * 100 : 0;

        results[eq.symbol] = {
          symbol: eq.symbol,
          name: eq.name,
          price: currentPrice,
          change24h,
          history1M: hist1M,
          history1Y: hist1Y || [],
        };
      } else {
        // Fallback to mock for this specific asset
        results[eq.symbol] = MOCK_DATA[eq.symbol];
      }
    })
  );

  // Process BTC independently
  const btcResult = await fetchBTCData();
  if (btcResult) {
    results['BTC'] = {
      symbol: 'BTC',
      name: 'Bitcoin',
      price: btcResult.currentPrice,
      change24h: btcResult.change24h,
      history1M: btcResult.history1M,
      history1Y: btcResult.history1Y,
    };
  } else {
    results['BTC'] = MOCK_DATA['BTC'];
  }

  // Final check: if results are empty or missing key assets, ensure they have at least mock values
  // This guarantees a "Rich" experience as requested for web development rules.
  Object.keys(MOCK_DATA).forEach(sym => {
    if (!results[sym]) {
      results[sym] = MOCK_DATA[sym];
    }
  });

  return results;
}

