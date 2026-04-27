import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { PrescriptionProvider } from './context/PrescriptionContext';
import { ToastProvider } from './components/common/Toast';
import { AppLayout } from './components/layout/AppLayout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import LandingPage from './pages/LandingPage';
import DoctorPage from './pages/DoctorPage';
import PatientPage from './pages/PatientPage';
import { useAuth } from './hooks/useAuth';

function ProtectedRoute({ role, children }) {
  const { user, isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={`/${user.role}`} replace />;
  return children;
}

function AppRoutes() {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) return null;

  return (
    <Routes>
      <Route path="/" element={
        isAuthenticated ? <Navigate to={`/${user.role}`} replace /> : <LandingPage />
      } />

      <Route path="/login" element={
        isAuthenticated ? <Navigate to={`/${user.role}`} replace /> : <LoginPage />
      } />

      <Route path="/register" element={
        isAuthenticated ? <Navigate to={`/${user.role}`} replace /> : <RegisterPage />
      } />

      <Route element={
        <ProtectedRoute role="doctor">
          <AppLayout />
        </ProtectedRoute>
      }>
        <Route path="/doctor/*" element={<DoctorPage />} />
      </Route>

      <Route element={
        <ProtectedRoute role="patient">
          <AppLayout />
        </ProtectedRoute>
      }>
        <Route path="/patient/*" element={<PatientPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <PrescriptionProvider>
          <ToastProvider>
            <AppRoutes />
          </ToastProvider>
        </PrescriptionProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
