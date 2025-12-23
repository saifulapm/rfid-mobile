import React, { createContext, useContext, useState, ReactNode } from 'react';
import { CompleteScanResponse } from '@/services/scan.service';

interface ScanResultsContextType {
  currentResults: CompleteScanResponse | null;
  vehicleId: string | null;
  setResults: (results: CompleteScanResponse, vehicleId: string) => void;
  clearResults: () => void;
}

const ScanResultsContext = createContext<ScanResultsContextType | undefined>(undefined);

export function ScanResultsProvider({ children }: { children: ReactNode }) {
  const [currentResults, setCurrentResults] = useState<CompleteScanResponse | null>(null);
  const [vehicleId, setVehicleId] = useState<string | null>(null);

  const setResults = (results: CompleteScanResponse, vehicleId: string) => {
    setCurrentResults(results);
    setVehicleId(vehicleId);
  };

  const clearResults = () => {
    setCurrentResults(null);
    setVehicleId(null);
  };

  return (
    <ScanResultsContext.Provider
      value={{
        currentResults,
        vehicleId,
        setResults,
        clearResults,
      }}
    >
      {children}
    </ScanResultsContext.Provider>
  );
}

export function useScanResults() {
  const context = useContext(ScanResultsContext);
  if (context === undefined) {
    throw new Error('useScanResults must be used within a ScanResultsProvider');
  }
  return context;
}
