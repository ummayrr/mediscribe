import React from 'react';
import { motion } from 'framer-motion';
import { Volume2 } from 'lucide-react';
import { usePrescriptions } from '../../hooks/usePrescriptions';
import { AudioPlayer } from '../common/AudioPlayer';
import { EmptyState } from '../common/EmptyState';
import { formatDateTime } from '../../utils/formatters';
import { containerVariants, itemVariants } from '../../utils/motion';
import styles from './AudioLibrary.module.css';

export function AudioLibrary() {
  const { prescriptions, loading } = usePrescriptions();
  const withAudio = prescriptions.filter((p) => p.audio_path);

  return (
    <div className={styles.page}>
      {loading ? (
        <div className={styles.skeletons}>
          {[1,2,3].map((n) => <div key={n} className={`skeleton ${styles.skeletonItem}`} />)}
        </div>
      ) : withAudio.length === 0 ? (
        <EmptyState icon={Volume2} title="No audio available" description="Audio instructions will appear here after prescriptions are processed." />
      ) : (
        <motion.div variants={containerVariants} initial="hidden" animate="visible" className={styles.list}>
          {withAudio.map((rx) => (
            <motion.div key={rx.id} variants={itemVariants} className={styles.audioCard}>
              <div className={styles.cardTop}>
                <div>
                  <h3 className={styles.cardTitle}>Prescription #{rx.id}</h3>
                  <p className={styles.cardDate}>{formatDateTime(rx.created_at)}</p>
                </div>
                <Volume2 size={18} className={styles.volIcon} />
              </div>
              {rx.urdu_text && (
                <p className={`${styles.urduPreview} urdu-text`}>
                  {rx.urdu_text.substring(0, 160)}…
                </p>
              )}
              <AudioPlayer audioPath={rx.audio_path} label={`Prescription #${rx.id}`} />
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}
