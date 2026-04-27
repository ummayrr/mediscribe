import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { animate } from 'framer-motion';
import { Users, AlertCircle, CheckCircle, FileText, ArrowRight } from 'lucide-react';
import { usePrescriptions } from '../../hooks/usePrescriptions';
import { Card } from '../common/Card';
import { StatusBadge } from '../common/StatusBadge';
import { formatDateTime } from '../../utils/formatters';
import { containerVariants, itemVariants } from '../../utils/motion';
import styles from './CaretakerDashboard.module.css';

function AnimatedCounter({ to }) {
  const ref = useRef(null);
  useEffect(() => {
    const ctrl = animate(0, to, {
      duration: 1.2,
      ease: 'easeOut',
      onUpdate: (v) => { if (ref.current) ref.current.textContent = Math.round(v); },
    });
    return () => ctrl.stop();
  }, [to]);
  return <span ref={ref}>0</span>;
}

export function CaretakerDashboard() {
  const { prescriptions } = usePrescriptions();
  const navigate = useNavigate();

  const total     = prescriptions.length;
  const processed = prescriptions.filter((p) => p.status === 'processed').length;
  const pending   = prescriptions.filter((p) => p.status === 'pending').length;
  const errorCount = prescriptions.filter((p) => p.status === 'error').length;

  const alerts = prescriptions.filter((p) => p.status === 'error' || p.status === 'pending');

  const stats = [
    { label: 'Total Prescriptions', value: total,     icon: FileText,    color: 'purple'  },
    { label: 'Processed',           value: processed,  icon: CheckCircle, color: 'green'   },
    { label: 'Pending',             value: pending,    icon: FileText,    color: 'warning' },
    { label: 'Errors / Alerts',     value: errorCount, icon: AlertCircle, color: 'red'     },
  ];

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className={styles.page}>
      <motion.div variants={itemVariants} className={styles.welcome}>
        <h2 className={styles.greeting}>Caretaker Overview</h2>
        <p className={styles.subGreeting}>Monitor prescriptions and medication statuses</p>
      </motion.div>

      {/* Stats */}
      <motion.div variants={containerVariants} className={styles.statsGrid}>
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <motion.div key={s.label} variants={itemVariants}>
              <Card className={`${styles.statCard} ${styles[`statCard-${s.color}`]}`}>
                <div className={`${styles.statIcon} ${styles[`statIcon-${s.color}`]}`}><Icon size={20} /></div>
                <div className={styles.statNumber}><AnimatedCounter to={s.value} /></div>
                <div className={styles.statLabel}>{s.label}</div>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <motion.div variants={itemVariants} className={styles.section}>
          <h3 className={styles.sectionTitle}><AlertCircle size={16} style={{ display: 'inline', marginRight: 6 }} />Prescriptions Needing Attention</h3>
          <div className={styles.alertList}>
            {alerts.map((rx) => (
              <Card key={rx.id} hover className={styles.alertCard} onClick={() => navigate(`/doctor/prescription/${rx.unique_id}`)}>
                <div className={styles.alertLeft}>
                  <StatusBadge status={rx.status} />
                  <span className={styles.alertId}>Prescription #{rx.id}</span>
                  <span className={styles.alertDate}>{formatDateTime(rx.created_at)}</span>
                </div>
                <ArrowRight size={16} className={styles.alertArrow} />
              </Card>
            ))}
          </div>
        </motion.div>
      )}

      <motion.div variants={itemVariants} className={styles.navCards}>
        <Card hover className={styles.navCard} onClick={() => navigate('/caretaker/patients')}>
          <Users size={22} className={styles.navIcon} />
          <span>Patient Overview</span>
          <ArrowRight size={16} />
        </Card>
        <Card hover className={styles.navCard} onClick={() => navigate('/caretaker/medications')}>
          <FileText size={22} className={styles.navIcon} />
          <span>Medication Tracker</span>
          <ArrowRight size={16} />
        </Card>
      </motion.div>
    </motion.div>
  );
}
