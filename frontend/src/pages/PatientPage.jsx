import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { PatientDashboard }  from '../components/patient/PatientDashboard';
import { MyPrescriptions }   from '../components/patient/MyPrescriptions';
import { AudioLibrary }      from '../components/patient/AudioLibrary';
import { PrescriptionCard }  from '../components/patient/PrescriptionCard';
import { MyDoctorsPage }          from '../components/patient/MyDoctorsPage';
import { ReportsPage }             from '../components/patient/ReportsPage';
import { PrescriptionUpload }      from '../components/doctor/PrescriptionUpload';
import MessagesPage             from './MessagesPage';

export default function PatientPage() {
  return (
    <Routes>
      <Route index                         element={<PatientDashboard />} />
      <Route path="prescriptions"          element={<MyPrescriptions />} />
      <Route path="audio"                  element={<AudioLibrary />} />
      <Route path="prescription/:id"       element={<PrescriptionCard />} />
      <Route path="upload"                 element={<PrescriptionUpload basePath="/patient" />} />
      <Route path="doctors"                element={<MyDoctorsPage />} />
      <Route path="reports"                element={<ReportsPage />} />
      <Route path="messages"               element={<MessagesPage />} />
      <Route path="*"                      element={<Navigate to="/patient" replace />} />
    </Routes>
  );
}
