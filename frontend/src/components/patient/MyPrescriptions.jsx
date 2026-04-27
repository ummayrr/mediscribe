import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileText } from 'lucide-react';
import { usePrescriptions } from '../../hooks/usePrescriptions';
import { StatusBadge } from '../common/StatusBadge';
import { AudioPlayer } from '../common/AudioPlayer';
import { EmptyState } from '../common/EmptyState';
import { formatDate, formatDateTime } from '../../utils/formatters';
import { containerVariants, itemVariants } from '../../utils/motion';
import styles from './MyPrescriptions.module.css';

export function MyPrescriptions() {
  const { prescriptions, loading } = usePrescriptions();
  const navigate = useNavigate();

  return (
    <div className={styles.page}>
      {loading ? (
        <div className={styles.skeletons}>
          {[1,2,3].map((n) => <div key={n} className={`skeleton ${styles.skeletonItem}`} />)}
        </div>
      ) : prescriptions.length === 0 ? (
        <EmptyState icon={FileText} title="No prescriptions" description="Your prescriptions will appear here." />
      ) : (
        <motion.div variants={containerVariants} initial="hidden" animate="visible" className={styles.timeline}>
          {prescriptions.map((rx) => (
            <motion.div key={rx.id} variants={itemVariants} className={styles.timelineItem}>
              <div className={styles.timelineNode}>
                <div className={styles.nodeDot} />
                <div className={styles.nodeLine} />
              </div>
              <div className={styles.timelineContent}>
                <div className={styles.timelineDate}>{formatDate(rx.created_at)}</div>
                <div
                  className={styles.rxCard}
                  onClick={() => navigate(`/patient/prescription/${rx.unique_id}`)}
                >
                  <div className={styles.rxCardHeader}>
                    <h3 className={styles.rxCardTitle}>Prescription #{rx.id}</h3>
                    <StatusBadge status={rx.status} />
                  </div>
                  <p className={styles.rxTime}>{formatDateTime(rx.created_at)}</p>
                  {rx.urdu_text && (
                    <p className={`${styles.urduSnippet} urdu-text`}>
                      {rx.urdu_text.substring(0, 120)}…
                    </p>
                  )}
                  {rx.audio_path && (
                    <div onClick={(e) => e.stopPropagation()}>
                      <AudioPlayer audioPath={rx.audio_path} label={`Prescription #${rx.id}`} />
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}
