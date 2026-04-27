import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { api } from '../../utils/api';
import { AudioPlayer } from '../common/AudioPlayer';
import { StatusBadge } from '../common/StatusBadge';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { useToast } from '../common/Toast';
import { formatDateTime } from '../../utils/formatters';
import { containerVariants, itemVariants } from '../../utils/motion';
import styles from './PrescriptionCard.module.css';

export function PrescriptionCard() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast    = useToast();
  const [rx, setRx]         = useState(null);
  const [loading, setLoading] = useState(true);
  const [showRaw, setShowRaw] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const data = await api.getPrescription(id);
        setRx(data.prescription || data);
      } catch (_err) {
        toast('Failed to load prescription', 'error');
        navigate('/patient/prescriptions');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, navigate, toast]);

  const handleDelete = async () => {
    if (!window.confirm('Delete this prescription? This cannot be undone.')) return;
    try {
      await api.deletePrescription(rx.unique_id);
      toast('Prescription deleted', 'success');
      navigate('/patient/prescriptions');
    } catch (_err) {
      toast('Failed to delete prescription', 'error');
    }
  };

  if (loading) return (
    <div className={styles.loadingWrap}>
      {[1,2,3].map((n) => <div key={n} className={`skeleton ${styles.skeleton}`} />)}
    </div>
  );
  if (!rx) return null;

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className={styles.page}>
      <motion.div variants={itemVariants}>
        <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => navigate(-1)}>Back</Button>
      </motion.div>

      <motion.div variants={itemVariants} className={styles.header}>
        <h2 className={styles.title}>Prescription #{rx.id}</h2>
        <div className={styles.meta}>
          <StatusBadge status={rx.status} />
          <span className={styles.date}>{formatDateTime(rx.created_at)}</span>
          <Button variant="ghost" size="sm" icon={Trash2} onClick={handleDelete}>Delete</Button>
        </div>
      </motion.div>

      {/* Prescription image */}
      {rx.image_path && (
        <motion.div variants={itemVariants}>
          <Card className={styles.imageSection}>
            <h3 className={styles.sectionTitle}>Prescription Image</h3>
            <img src={api.imageUrl(rx.image_path)} alt="Prescription" className={styles.prescriptionImg} />
          </Card>
        </motion.div>
      )}

      {/* Audio — prominent */}
      {rx.audio_path && (
        <motion.div variants={itemVariants}>
          <Card className={styles.audioSection}>
            <h3 className={styles.sectionTitle}>🎵 Audio Instructions</h3>
            <AudioPlayer audioPath={rx.audio_path} label={`Prescription #${rx.id}`} />
          </Card>
        </motion.div>
      )}

      {/* Urdu instructions — large */}
      {rx.urdu_text && (
        <motion.div variants={itemVariants}>
          <Card className={styles.urduSection}>
            <h3 className={styles.sectionTitle}>ہدایات</h3>
            <div className={`${styles.urduText} urdu-text`}>{rx.urdu_text}</div>
          </Card>
        </motion.div>
      )}

      {/* English text — collapsible */}
      {rx.raw_text && (
        <motion.div variants={itemVariants}>
          <Card className={styles.rawSection}>
            <button className={styles.collapseTrigger} onClick={() => setShowRaw(!showRaw)}>
              <span>Original Prescription Text</span>
              {showRaw ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            {showRaw && <p className={styles.rawText}>{rx.raw_text}</p>}
          </Card>
        </motion.div>
      )}
    </motion.div>
  );
}
