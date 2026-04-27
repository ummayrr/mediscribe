import React, { createContext, useState, useCallback, useContext } from 'react';
import { api } from '../utils/api';

export const PrescriptionContext = createContext(null);

export function PrescriptionProvider({ children }) {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadPrescriptions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getPrescriptions();
      setPrescriptions(data);
    } catch (err) {
      console.error('Failed to load prescriptions:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const removePrescription = useCallback((uniqueId) => {
    setPrescriptions((prev) => prev.filter((p) => p.unique_id !== uniqueId));
  }, []);

  const addPrescription = useCallback((prescription) => {
    setPrescriptions((prev) => [prescription, ...prev]);
  }, []);

  return (
    <PrescriptionContext.Provider
      value={{ prescriptions, loading, loadPrescriptions, removePrescription, addPrescription }}
    >
      {children}
    </PrescriptionContext.Provider>
  );
}

export function usePrescriptionContext() {
  return useContext(PrescriptionContext);
}
