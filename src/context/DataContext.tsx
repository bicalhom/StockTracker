import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { fetchAllAssets } from '../services/api';
import type { AssetData } from '../services/api';

interface DataContextType {
  data: Record<string, AssetData>;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Record<string, AssetData>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    if (Object.keys(data).length === 0) {
      setLoading(true);
    }
    setError(null);
    try {
      const result = await fetchAllAssets();
      setData(result);
    } catch (err: any) {
      console.error("Data load failed:", err);
      // Only show error if we have no data at all
      if (Object.keys(data).length === 0) {
        setError(err.message || 'Failed to load data');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    
    // Optional: Refresh data every 5 minutes
    const intervalId = setInterval(loadData, 5 * 60 * 1000);
    return () => clearInterval(intervalId);
  }, []);

  return (
    <DataContext.Provider value={{ data, loading, error, refresh: loadData }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}
