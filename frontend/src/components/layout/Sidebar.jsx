import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Upload, FileText, Users,
  MessageCircle, FolderOpen, LogOut, ChevronLeft, ChevronRight, Stethoscope,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { sidebarVariants } from '../../utils/motion';
import styles from './Sidebar.module.css';

const navItems = {
  doctor: [
    { to: '/doctor',               icon: LayoutDashboard, label: 'Dashboard'     },
    { to: '/doctor/patients',      icon: Users,           label: 'Patients'      },
    { to: '/doctor/prescriptions', icon: FileText,        label: 'Prescriptions' },
    { to: '/doctor/upload',        icon: Upload,          label: 'Upload Rx'     },
    { to: '/doctor/messages',      icon: MessageCircle,   label: 'Messages'      },
  ],
  patient: [
    { to: '/patient',               icon: LayoutDashboard, label: 'Dashboard'       },
    { to: '/patient/doctors',       icon: Stethoscope,     label: 'My Doctors'      },
    { to: '/patient/prescriptions', icon: FileText,        label: 'Prescriptions'   },
    { to: '/patient/upload',        icon: Upload,          label: 'Upload Rx'       },
    { to: '/patient/reports',       icon: FolderOpen,      label: 'Reports'         },
    { to: '/patient/messages',      icon: MessageCircle,   label: 'Messages'        },
  ],
};

export function Sidebar({ collapsed, onToggle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = navItems[user?.role] || [];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const initials = user?.full_name
    ? user.full_name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()
    : (user?.username?.[0] || 'U').toUpperCase();

  return (
    <motion.aside
      className={styles.sidebar}
      variants={sidebarVariants}
      animate={collapsed ? 'closed' : 'open'}
      initial={false}
    >
      {/* Brand */}
      <div className={styles.brand}>
        <div className={styles.brandMark}><Stethoscope size={16} strokeWidth={2.2} /></div>
        {!collapsed && (
          <motion.span className={styles.brandName}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
            MediScribe
          </motion.span>
        )}
        <button className={styles.collapseBtn} onClick={onToggle} title={collapsed ? 'Expand' : 'Collapse'}>
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* User chip */}
      {!collapsed && (
        <motion.div className={styles.userChip}
          initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <div className={styles.avatar}>{initials}</div>
          <div>
            <div className={styles.userName}>{user?.full_name || user?.username}</div>
            <div className={styles.userRole}>{user?.role === 'doctor' ? (user?.specialty || 'Doctor') : 'Patient'}</div>
          </div>
        </motion.div>
      )}
      {collapsed && (
        <div className={styles.avatarCollapsed}>{initials}</div>
      )}

      {/* Nav */}
      <nav className={styles.nav}>
        {items.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === `/${user?.role}`}
            className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
            title={collapsed ? label : undefined}
          >
            <Icon size={18} className={styles.navIcon} />
            {!collapsed && <span className={styles.navLabel}>{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className={styles.footer}>
        <button className={styles.logoutBtn} onClick={handleLogout} title="Logout">
          <LogOut size={16} />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </motion.aside>
  );
}

