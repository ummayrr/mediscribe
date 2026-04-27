import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, FileText, Upload, User } from 'lucide-react';
import { usePrescriptions } from '../../hooks/usePrescriptions';
import { Card } from '../common/Card';
import { StatusBadge } from '../common/StatusBadge';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import { Modal } from '../common/Modal';
import { useToast } from '../common/Toast';
import { formatDateTime } from '../../utils/formatters';
import { containerVariants, itemVariants } from '../../utils/motion';
import { api } from '../../utils/api';
import styles from './PrescriptionList.module.css';

const filters = ['all', 'processed', 'pending', 'error'];

export function PrescriptionList() {
  const { prescriptions, loading, deletePrescription } = usePrescriptions();
  const [search,    setSearch]    = useState('');
  const [filter,    setFilter]    = useState('all');
  const [deleteId,  setDeleteId]  = useState(null);
  const navigate = useNavigate();
  const toast    = useToast();

  const filtered = prescriptions.filter((p) => {
    const matchFilter = filter === 'all' || p.status === filter;
    const matchSearch = !search
      || String(p.id).includes(search)
      || (p.raw_text || '').toLowerCase().includes(search.toLowerCase())
      || (p.patient_name || '').toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const confirmDelete = async () => {
    try {
      await deletePrescription(deleteId);
      toast('Prescription deleted', 'success');
    } catch {
      toast('Failed to delete', 'error');
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <div className={styles.page}>
      {/* Toolbar */}
      <div className={styles.toolbar}>
        <div className={styles.searchWrap}>
          <Search size={16} className={styles.searchIcon} />
          <input
            className={styles.searchInput}
            type="text"
            placeholder="Search prescriptions…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className={styles.filterChips}>
          {filters.map((f) => (
            <button
              key={f}
              className={`${styles.chip} ${filter === f ? styles.chipActive : ''}`}
              onClick={() => setFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className={styles.grid}>
          {[1,2,3,4,5,6].map((n) => <div key={n} className={`skeleton ${styles.skeletonCard}`} />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No prescriptions found"
          description={search ? 'Try a different search term' : 'Upload your first prescription'}
          action={<Button icon={Upload} onClick={() => navigate('/doctor/upload')}>Upload Now</Button>}
        />
      ) : (
        <motion.div
          className={styles.grid}
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {filtered.map((rx) => (
            <motion.div key={rx.id} variants={itemVariants}>
              <Card hover className={styles.card} onClick={() => navigate(`/doctor/prescription/${rx.unique_id}`)}>
                {rx.image_path ? (
                  <img src={api.imageUrl(rx.image_path)} alt="" className={styles.cardImage} />
                ) : (
                  <div className={styles.cardImagePlaceholder}><FileText size={28} /></div>
                )}
                <div className={styles.cardBody}>
                  <div className={styles.cardHeader}>
                    <span className={styles.cardId}>#{rx.id}</span>
                    <StatusBadge status={rx.status} />
                  </div>
                  {rx.patient_name && (
                    <div className={styles.cardPatient}>
                      <User size={11} />
                      {rx.patient_name}
                    </div>
                  )}
                  <p className={styles.cardDate}>{formatDateTime(rx.created_at)}</p>
                  {rx.raw_text && <p className={styles.cardSnippet}>{rx.raw_text.substring(0, 80)}…</p>}
                </div>
                <button
                  className={styles.deleteBtn}
                  onClick={(e) => { e.stopPropagation(); setDeleteId(rx.unique_id); }}
                  title="Delete"
                >
                  ×
                </button>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      )}

      <Modal open={!!deleteId} onClose={() => setDeleteId(null)} title="Delete Prescription">
        <p>Are you sure you want to delete this prescription? This action cannot be undone.</p>
        <div className={styles.modalActions}>
          <Button variant="ghost" onClick={() => setDeleteId(null)}>Cancel</Button>
          <Button variant="danger" onClick={confirmDelete}>Delete</Button>
        </div>
      </Modal>
    </div>
  );
}
