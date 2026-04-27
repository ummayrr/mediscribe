import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { CaretakerDashboard } from '../components/caretaker/CaretakerDashboard';
import { PatientOverview }    from '../components/caretaker/PatientOverview';
import { MedicationTracker }  from '../components/caretaker/MedicationTracker';

export default function CaretakerPage() {
  return (
    <Routes>
      <Route index                element={<CaretakerDashboard />} />
      <Route path="patients"      element={<PatientOverview />} />
      <Route path="medications"   element={<MedicationTracker />} />
      <Route path="*"             element={<Navigate to="/caretaker" replace />} />
    </Routes>
  );
}
