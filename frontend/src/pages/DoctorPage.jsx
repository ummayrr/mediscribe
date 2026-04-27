import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { DoctorDashboard }    from '../components/doctor/DoctorDashboard';
import { PrescriptionUpload }  from '../components/doctor/PrescriptionUpload';
import { PrescriptionList }    from '../components/doctor/PrescriptionList';
import { PrescriptionDetail }  from '../components/doctor/PrescriptionDetail';
import { PatientsPage }           from '../components/doctor/PatientsPage';
import { PatientDetailPage }       from '../components/doctor/PatientDetailPage';
import MessagesPage             from './MessagesPage';

export default function DoctorPage() {
  return (
    <Routes>
      <Route index                           element={<DoctorDashboard />} />
      <Route path="upload"                   element={<PrescriptionUpload />} />
      <Route path="prescriptions"            element={<PrescriptionList />} />
      <Route path="prescription/:id"         element={<PrescriptionDetail />} />
      <Route path="patients"                 element={<PatientsPage />} />
      <Route path="patients/:patientId"      element={<PatientDetailPage />} />
      <Route path="messages"                 element={<MessagesPage />} />
      <Route path="*"                        element={<Navigate to="/doctor" replace />} />
    </Routes>
  );
}
