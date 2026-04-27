import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { FolderOpen, Upload, Trash2, Download, X } from 'lucide-react';
import { reportsApi, patientApi } from '../../utils/api';
import { containerVariants, itemVariants } from '../../utils/motion';
import styles from './ReportsPage.module.css';

const MAX_MB = 20;
const ALLOWED = '.pdf,.doc,.docx,.png,.jpg,.jpeg,.webp';

export function ReportsPage() {
  const [reports, setReports] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);
  const [form, setForm] = useState({ title: '', doctorId: '', notes: '' });
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef();

  const loadReports = () => {
    setLoading(true);
    reportsApi.list().then((d) => setReports(d.reports || [])).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => {
    loadReports();
    patientApi.listDoctors().then((d) => setDoctors(d.doctors || [])).catch(() => {});
  }, []);

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > MAX_MB * 1024 * 1024) { setError(`File exceeds ${MAX_MB} MB limit`); return; }
    setFile(f);
    setError('');
    if (!form.title) setForm((p) => ({ ...p, title: f.name.replace(/\.[^.]+$/, '') }));
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) { setError('Please select a file'); return; }
    setUploading(true); setError('');
    try {
      const data = await reportsApi.upload(file, form.title || file.name, form.doctorId || null, form.notes);
      setReports((prev) => [data.report, ...prev]);
      setShowUpload(false);
      setFile(null);
      setForm({ title: '', doctorId: '', notes: '' });
    } catch (e) {
      setError(e.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this report?')) return;
    try {
      await reportsApi.delete(id);
      setReports((prev) => prev.filter((r) => r.id !== id));
    } catch (_) {}
  };

  const fileTypeColor = (t) => {
    if (t === 'pdf') return styles.typePdf;
    if (['doc', 'docx'].includes(t)) return styles.typeDoc;
    return styles.typeImg;
  };

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className={styles.page}>
      <motion.div variants={itemVariants} className={styles.header}>
        <div>
          <div className={styles.tag}><FolderOpen size={11} /> Reports</div>
          <h2 className={styles.title}>My Reports</h2>
          <p className={styles.subtitle}>Upload test results and medical documents for your doctors</p>
        </div>
        <button className={styles.primaryBtn} onClick={() => setShowUpload((v) => !v)}>
          <Upload size={14} /> Upload Report
        </button>
      </motion.div>

      {/* Upload form (inline collapsible) */}
      {showUpload && (
        <motion.div variants={itemVariants} className={styles.uploadCard}
          initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <div className={styles.uploadHeader}>
            <h3 className={styles.uploadTitle}>Upload New Report</h3>
            <button className={styles.closeBtn} onClick={() => setShowUpload(false)}><X size={16} /></button>
          </div>
          <form className={styles.uploadForm} onSubmit={handleUpload}>
            <div
              className={`${styles.dropzone} ${file ? styles.dropzoneHasFile : ''}`}
              onClick={() => fileRef.current?.click()}
            >
              <input ref={fileRef} type="file" accept={ALLOWED} onChange={handleFile} hidden />
              {file ? (
                <div className={styles.fileChosen}>
                  <FolderOpen size={18} className={styles.fileIcon} />
                  <span>{file.name}</span>
                  <span className={styles.fileSize}>({(file.size / 1024).toFixed(0)} KB)</span>
                </div>
              ) : (
                <>
                  <Upload size={24} className={styles.dropIcon} />
                  <p>Click to select file</p>
                  <span>PDF, DOC, DOCX, PNG, JPG · Max {MAX_MB} MB</span>
                </>
              )}
            </div>

            {/* Doctor selector — first so patient knows who will see this report */}
            <div className={styles.field}>
              <label className={styles.label}>
                Share with doctor
                {doctors.length === 0 && <span className={styles.noDoctorHint}> — you have no linked doctors yet</span>}
              </label>
              <select
                className={styles.input}
                value={form.doctorId}
                onChange={(e) => setForm((f) => ({ ...f, doctorId: e.target.value }))}
                disabled={doctors.length === 0}
              >
                <option value="">— Select a doctor (optional) —</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>Dr. {d.full_name}{d.specialty ? ` · ${d.specialty}` : ''}</option>
                ))}
              </select>
            </div>

            <div className={styles.formRow}>
              <div className={styles.field}>
                <label className={styles.label}>Title</label>
                <input className={styles.input} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Blood Test — July 2025" maxLength={255} />
              </div>
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Notes (optional)</label>
              <textarea className={styles.textarea} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="Any notes for the doctor…" rows={3} maxLength={1000} />
            </div>
            {error && <div className={styles.errorMsg}>{error}</div>}
            <div className={styles.formActions}>
              <button type="button" className={styles.ghostBtn} onClick={() => setShowUpload(false)}>Cancel</button>
              <button type="submit" className={styles.primaryBtn} disabled={uploading || !file}>
                <Upload size={14} /> {uploading ? 'Uploading…' : 'Upload Report'}
              </button>
            </div>
          </form>
        </motion.div>
      )}

      {/* Reports list */}
      {loading ? (
        <div className={styles.list}>{[1,2,3].map((n) => <div key={n} className={styles.skeletonRow} />)}</div>
      ) : reports.length === 0 ? (
        <motion.div variants={itemVariants} className={styles.empty}>
          <FolderOpen size={40} className={styles.emptyIcon} />
          <p>No reports yet. Upload your first report to share with your doctor.</p>
        </motion.div>
      ) : (
        <motion.div variants={containerVariants} className={styles.list}>
          {reports.map((r) => (
            <motion.div key={r.id} variants={itemVariants} className={styles.reportRow}>
              <div className={`${styles.typeTag} ${fileTypeColor(r.file_type)}`}>{r.file_type?.toUpperCase()}</div>
              <div className={styles.reportInfo}>
                <span className={styles.reportTitle}>{r.title}</span>
                {r.doctor_name && <span className={styles.reportMeta}>For Dr. {r.doctor_name}</span>}
                {r.notes && <span className={styles.reportNotes}>{r.notes}</span>}
                <span className={styles.reportDate}>
                  {r.file_size ? `${(r.file_size / 1024).toFixed(0)} KB · ` : ''}
                  {new Date(r.created_at).toLocaleDateString()}
                </span>
              </div>
              <div className={styles.rowActions}>
                <a href={reportsApi.fileUrl(r.id)} target="_blank" rel="noreferrer" className={styles.iconBtn}>
                  <Download size={15} />
                </a>
                <button className={`${styles.iconBtn} ${styles.deleteBtn}`} onClick={() => handleDelete(r.id)}>
                  <Trash2 size={15} />
                </button>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}
    </motion.div>
  );
}
