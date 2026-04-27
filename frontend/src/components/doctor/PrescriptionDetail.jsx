import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Copy, Pill, Trash2 } from 'lucide-react';
import { api } from '../../utils/api';
import { useToast } from '../common/Toast';
import { AudioPlayer } from '../common/AudioPlayer';
import { StatusBadge } from '../common/StatusBadge';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { formatDateTime } from '../../utils/formatters';
import { containerVariants, itemVariants } from '../../utils/motion';
import styles from './PrescriptionDetail.module.css';

export function PrescriptionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast    = useToast();
  const [rx, setRx]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await api.getPrescription(id);
        setRx(data.prescription || data);
      } catch (_err) {
        toast('Failed to load prescription', 'error');
        navigate('/doctor/prescriptions');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, navigate, toast]);

  const copy = (text) => {
    navigator.clipboard.writeText(text);
    toast('Copied to clipboard!', 'success');
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this prescription? This cannot be undone.')) return;
    try {
      await api.deletePrescription(rx.unique_id);
      toast('Prescription deleted', 'success');
      navigate('/doctor/prescriptions');
    } catch (_err) {
      toast('Failed to delete prescription', 'error');
    }
  };

  if (loading) return (
    <div className={styles.loadingWrap}>
      {[1,2,3].map((n) => <div key={n} className={`skeleton ${styles.skeletonBlock}`} />)}
    </div>
  );

  if (!rx) return null;

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className={styles.page}>
      {/* Header */}
      <motion.div variants={itemVariants} className={styles.header}>
        <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => navigate(-1)}>Back</Button>
        <div className={styles.headerRight}>
          <span className={styles.rxId}>Prescription #{rx.id}</span>
          <StatusBadge status={rx.status} />
          <span className={styles.date}>{formatDateTime(rx.created_at)}</span>
          <Button variant="ghost" size="sm" icon={Trash2} onClick={handleDelete}>Delete</Button>
        </div>
      </motion.div>

      {/* Two Column Layout */}
      <div className={styles.layout}>
        {/* Left: Image */}
        <motion.div variants={itemVariants} className={styles.imageCol}>
          {rx.image_path ? (
            <img src={api.imageUrl(rx.image_path)} alt="Prescription" className={styles.prescriptionImg} />
          ) : (
            <div className={styles.noImage}>No image available</div>
          )}
        </motion.div>

        {/* Right: Content */}
        <motion.div variants={containerVariants} className={styles.contentCol}>
          {/* Audio */}
          {rx.audio_path && (
            <motion.div variants={itemVariants}>
              <Card className={styles.section}>
                <h3 className={styles.sectionTitle}>Audio Instructions</h3>
                <AudioPlayer audioPath={rx.audio_path} label={`Prescription #${rx.id}`} />
              </Card>
            </motion.div>
          )}

          {/* Extracted Text */}
          {rx.raw_text && (
            <motion.div variants={itemVariants}>
              <Card className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h3 className={styles.sectionTitle}>Extracted Text</h3>
                  <Button variant="ghost" size="sm" icon={Copy} onClick={() => copy(rx.raw_text)}>Copy</Button>
                </div>
                <p className={styles.rawText}>{rx.raw_text}</p>
              </Card>
            </motion.div>
          )}

          {/* Urdu Instructions */}
          {rx.urdu_text && (
            <motion.div variants={itemVariants}>
              <Card className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h3 className={styles.sectionTitle}>Urdu Instructions</h3>
                  <Button variant="ghost" size="sm" icon={Copy} onClick={() => copy(rx.urdu_text)}>Copy</Button>
                </div>
                <div className={`${styles.urduText} urdu-text`}>{rx.urdu_text}</div>
              </Card>
            </motion.div>
          )}

          {/* Medications */}
          {rx.medications && rx.medications.length > 0 && (
            <motion.div variants={itemVariants}>
              <Card className={styles.section}>
                <h3 className={styles.sectionTitle}><Pill size={16} style={{ display: 'inline', marginRight: 6 }} />Medications</h3>
                <div className={styles.medTable}>
                  <div className={styles.medHeader}>
                    <span>Name</span><span>Dose</span><span>Schedule</span><span>Confidence</span>
                  </div>
                  {rx.medications.map((m, i) => (
                    <div key={i} className={styles.medRow}>
                      <span className={styles.medName}>{m.name}</span>
                      <span>{m.dose || '—'}</span>
                      <span>{m.schedule || '—'}</span>
                      <Badge variant={m.confidence === 'High' ? 'success' : m.confidence === 'Med' ? 'warning' : 'error'} size="sm">
                        {m.confidence || '?'}
                      </Badge>
                    </div>
                  ))}
                </div>
              </Card>
            </motion.div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
