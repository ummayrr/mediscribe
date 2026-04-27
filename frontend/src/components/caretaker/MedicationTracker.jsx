import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Activity } from 'lucide-react';
import { usePrescriptions } from '../../hooks/usePrescriptions';
import { Badge } from '../common/Badge';
import { EmptyState } from '../common/EmptyState';
import { formatDate } from '../../utils/formatters';
import { containerVariants, itemVariants } from '../../utils/motion';
import styles from './MedicationTracker.module.css';

export function MedicationTracker() {
  const { prescriptions, loading } = usePrescriptions();
  const [sort, setSort] = useState('date');

  const allMeds = useMemo(() => {
    const rows = [];
    for (const rx of prescriptions) {
      if (!rx.medications) continue;
      for (const med of rx.medications) {
        rows.push({ ...med, rxId: rx.id, rxDate: rx.created_at });
      }
    }
    if (sort === 'name') rows.sort((a, b) => a.name.localeCompare(b.name));
    else rows.sort((a, b) => new Date(b.rxDate) - new Date(a.rxDate));
    return rows;
  }, [prescriptions, sort]);

  return (
    <div className={styles.page}>
      <div className={styles.toolbar}>
        <p className={styles.count}>{allMeds.length} medication entry(ies)</p>
        <div className={styles.sortBtns}>
          <button className={`${styles.sortBtn} ${sort==='date'?styles.active:''}`} onClick={() => setSort('date')}>By Date</button>
          <button className={`${styles.sortBtn} ${sort==='name'?styles.active:''}`} onClick={() => setSort('name')}>By Name</button>
        </div>
      </div>

      {loading ? (
        <div className={styles.skeletons}>
          {[1,2,3,4,5].map((n) => <div key={n} className={`skeleton ${styles.skeletonRow}`} />)}
        </div>
      ) : allMeds.length === 0 ? (
        <EmptyState icon={Activity} title="No medications" description="Medications from prescriptions will appear here." />
      ) : (
        <div className={styles.tableWrap}>
          <div className={styles.tableHeader}>
            <span>Medication</span>
            <span>Dose</span>
            <span>Schedule</span>
            <span>Confidence</span>
            <span>Prescription</span>
            <span>Date</span>
          </div>
          <motion.div variants={containerVariants} initial="hidden" animate="visible">
            {allMeds.map((m, i) => (
              <motion.div key={i} variants={itemVariants} className={styles.tableRow}>
                <span className={styles.medName}>{m.name}</span>
                <span>{m.dose || '—'}</span>
                <span>{m.schedule || '—'}</span>
                <Badge variant={m.confidence === 'High' ? 'success' : m.confidence === 'Med' ? 'warning' : 'error'} size="sm">{m.confidence || '?'}</Badge>
                <span className={styles.rxRef}>#{m.rxId}</span>
                <span className={styles.dateCol}>{formatDate(m.rxDate)}</span>
              </motion.div>
            ))}
          </motion.div>
        </div>
      )}
    </div>
  );
}
