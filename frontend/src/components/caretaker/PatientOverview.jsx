import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileText } from 'lucide-react';
import { usePrescriptions } from '../../hooks/usePrescriptions';
import { Card } from '../common/Card';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { formatDateTime } from '../../utils/formatters';
import { containerVariants, itemVariants } from '../../utils/motion';
import { api } from '../../utils/api';
import styles from './PatientOverview.module.css';

export function PatientOverview() {
  const { prescriptions, loading } = usePrescriptions();
  const navigate = useNavigate();

  return (
    <div className={styles.page}>
      <p className={styles.count}>{prescriptions.length} prescription(s) in system</p>
      {loading ? (
        <div className={styles.grid}>
          {[1,2,3,4].map((n) => <div key={n} className={`skeleton ${styles.skeletonCard}`} />)}
        </div>
      ) : prescriptions.length === 0 ? (
        <EmptyState icon={FileText} title="No prescriptions" description="No prescriptions have been uploaded yet." />
      ) : (
        <motion.div variants={containerVariants} initial="hidden" animate="visible" className={styles.grid}>
          {prescriptions.map((rx) => (
            <motion.div key={rx.id} variants={itemVariants}>
              <Card hover className={styles.card} onClick={() => navigate(`/doctor/prescription/${rx.unique_id}`)}>
                {rx.image_path ? (
                  <img src={api.imageUrl(rx.image_path)} alt="" className={styles.cardImg} />
                ) : (
                  <div className={styles.cardImgPlaceholder}><FileText size={24} /></div>
                )}
                <div className={styles.cardBody}>
                  <div className={styles.cardHeader}>
                    <span className={styles.cardId}>#{rx.id}</span>
                    <StatusBadge status={rx.status} />
                  </div>
                  <p className={styles.cardDate}>{formatDateTime(rx.created_at)}</p>
                  {rx.medications && rx.medications.length > 0 && (
                    <p className={styles.medCount}>{rx.medications.length} medication(s)</p>
                  )}
                </div>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}
