import { useEffect, useCallback } from 'react';
import { usePrescriptionContext } from '../context/PrescriptionContext';
import { api } from '../utils/api';

export function usePrescriptions() {
  const ctx = usePrescriptionContext();

  useEffect(() => {
    if (ctx.prescriptions.length === 0) {
      ctx.loadPrescriptions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const deletePrescription = useCallback(
    async (uniqueId) => {
      await api.deletePrescription(uniqueId);
      ctx.removePrescription(uniqueId);
    },
    [ctx]
  );

  const refresh = ctx.loadPrescriptions;

  return {
    prescriptions: ctx.prescriptions,
    loading: ctx.loading,
    deletePrescription,
    refresh,
    addPrescription: ctx.addPrescription,
  };
}
