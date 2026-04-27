import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { ForceChangePassword } from '../common/ForceChangePassword';
import { useAuth } from '../../hooks/useAuth';
import styles from './AppLayout.module.css';

const pageTitles = {
  '/doctor':               'Dashboard',
  '/doctor/patients':      'Patients',
  '/doctor/upload':        'Upload Prescription',
  '/doctor/prescriptions': 'Prescription Library',
  '/doctor/messages':      'Messages',
  '/patient':              'My Dashboard',
  '/patient/doctors':      'My Doctors',
  '/patient/prescriptions':'My Prescriptions',
  '/patient/reports':      'My Reports',
  '/patient/messages':     'Messages',
};

function getTitle(pathname) {
  if (pageTitles[pathname]) return pageTitles[pathname];
  if (pathname.startsWith('/doctor/patients/')) return 'Patient Detail';
  if (pathname.includes('/prescription/')) return 'Prescription Detail';
  return 'MediScribe';
}

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const { user } = useAuth();

  return (
    <div className={styles.shell}>
      {user?.force_password_change && <ForceChangePassword />}
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <div className={styles.content}>
        <TopBar title={getTitle(location.pathname)} />
        <main className={styles.main}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

