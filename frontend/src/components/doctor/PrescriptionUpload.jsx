import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Image as ImageIcon, CheckCircle, Loader, Clock, Pill, AlertCircle, User } from 'lucide-react';
import { api, doctorApi, prescriptionApi } from '../../utils/api';
import { usePrescriptions } from '../../hooks/usePrescriptions';
import { useToast } from '../common/Toast';
import { Button } from '../common/Button';
import { GlassCard } from '../common/GlassCard';
import styles from './PrescriptionUpload.module.css';

// progress_step from backend: 0=pending, 1=ocr, 2=meds_saved, 3=urdu_saved, 4=tts_running, 5=done
const STAGES = [
  { step: 1, label: 'Reading prescription',      detail: 'OCR scanning the image for textâ€¦'                             },
  { step: 2, label: 'Identifying medicines',      detail: 'Standardising drug names, doses, and schedulesâ€¦'             },
  { step: 3, label: 'Generating Urdu text',       detail: 'Composing patient-friendly Urdu instructions via Geminiâ€¦'    },
  { step: 4, label: 'ElevenLabs voice synthesis', detail: 'Sending Urdu text to ElevenLabs TTS for audio generationâ€¦'   },
];

function useElapsedTimer(running) {
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef(null);
  useEffect(() => {
    if (!running) { setElapsed(0); startRef.current = null; return; }
    startRef.current = Date.now();
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - startRef.current) / 1000)), 1000);
    return () => clearInterval(id);
  }, [running]);
  return elapsed;
}

/** stage status relative to current progress_step */
function stageStatus(stageStep, progressStep) {
  if (progressStep > stageStep)            return 'done';
  if (progressStep === stageStep)          return 'active';
  // step 3 stays active while urdu is being generated (step saved after generation)
  if (stageStep === 3 && progressStep === 3) return 'active';
  return 'pending';
}

export function PrescriptionUpload({ basePath = '/doctor' }) {
  const isPatient = basePath === '/patient';

  const [file,            setFile]           = useState(null);
  const [preview,         setPreview]        = useState(null);
  const [loading,         setLoading]        = useState(false);
  const [interim,         setInterim]        = useState(null);   // partial prescription from polls
  const [dragging,        setDragging]       = useState(false);
  const [patients,        setPatients]       = useState([]);
  const [patientId,       setPatientId]      = useState('');
  const [patientsLoading, setPatientsLoading] = useState(!isPatient);

  const { addPrescription } = usePrescriptions();
  const toast    = useToast();
  const navigate = useNavigate();
  const elapsed  = useElapsedTimer(loading);

  useEffect(() => {
    if (isPatient) return;
    doctorApi.listPatients()
      .then((d) => setPatients(d.patients || []))
      .catch(() => {})
      .finally(() => setPatientsLoading(false));
  }, [isPatient]);

  // Derive current stage index (1-4) from progress_step
  const progressStep = interim?.progress_step ?? 0;
  // clamp to 1-4 while processing
  const activeStage  = Math.min(Math.max(progressStep, 1), 4);
  // number of completed stages for the progress bar
  const doneCount    = Math.max(0, progressStep - 1);

  const onFile = (f) => {
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    onFile(e.dataTransfer.files[0]);
  }, []);

  const handleSubmit = async () => {
    if (!file || (!isPatient && !patientId)) return;
    setLoading(true);
    setInterim(null);
    try {
      const result = await prescriptionApi.upload(file, isPatient ? null : Number(patientId), (partial) => {
        setInterim(partial);
      });
      addPrescription(result);
      toast('Prescription processed successfully!', 'success');
      navigate(`${basePath}/prescription/${result.unique_id}`);
    } catch (err) {
      toast(err.message || 'Upload failed', 'error');
    } finally {
      setLoading(false);
      setInterim(null);
    }
  };

  const reset = () => { setFile(null); setPreview(null); };

  /* â”€â”€ Medicines discovered during stage 2 â”€â”€ */
  const medicines = interim?.medications ?? [];
  /* â”€â”€ Urdu text available after stage 3 â”€â”€ */
  const urduText  = interim?.urdu_text ?? '';
  /* â”€â”€ TTS status â”€â”€ */
  const ttsActive = progressStep === 4;
  const ttsDone   = progressStep >= 5 || interim?.status === 'processed';

  return (
    <div className={styles.page}>
      {!loading ? (
        <div className={styles.layout}>
          {/* Upload Zone */}
          <div className={styles.uploadSide}>
            <div
              className={`${styles.dropZone} ${dragging ? styles.dragging : ''} ${file ? styles.hasFile : ''}`}
              onClick={() => !file && document.getElementById('rxFileInput').click()}
              onDrop={handleDrop}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
            >
              {!file ? (
                <>
                  <div className={styles.uploadIcon}><Upload size={32} /></div>
                  <h3 className={styles.dropTitle}>Upload Prescription</h3>
                  <p className={styles.dropHint}>Click or drag &amp; drop</p>
                  <p className={styles.dropFormats}>PNG, JPG, JPEG, WEBP, GIF â€¢ Max 16 MB</p>
                </>
              ) : (
                <div className={styles.previewWrap}>
                  <img src={preview} alt="Preview" className={styles.previewImg} />
                  <div className={styles.previewOverlay}>
                    <ImageIcon size={20} />
                    <span>{file.name}</span>
                  </div>
                </div>
              )}
            </div>
            <input id="rxFileInput" type="file" accept="image/*" onChange={(e) => onFile(e.target.files[0])} style={{ display: 'none' }} />
          </div>

          {/* Actions */}
          <div className={styles.actionSide}>
            <GlassCard className={styles.actionCard}>
              <h3 className={styles.actionTitle}>Ready to Analyze</h3>
              <p className={styles.actionDesc}>Upload a prescription image and our AI will extract medications, translate to Urdu, and generate audio instructions.</p>

              {/* Patient selector — doctors only */}
              {!isPatient && (
                <div className={styles.patientField}>
                  <label className={styles.patientLabel}>
                    <User size={13} />
                    Patient
                  </label>
                  {patientsLoading ? (
                    <div className={styles.patientLoading}>Loading patients…</div>
                  ) : patients.length === 0 ? (
                    <div className={styles.patientEmpty}>No patients linked yet. Register a patient first.</div>
                  ) : (
                    <select
                      className={styles.patientDropdown}
                      value={patientId}
                      onChange={(e) => setPatientId(e.target.value)}
                    >
                      <option value="">Select patient…</option>
                      {patients.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.full_name}{p.username ? ` (@${p.username})` : ''}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <div className={styles.stepList}>
                {STAGES.map((s) => (
                  <div key={s.step} className={styles.step}>
                    <div className={styles.stepNum}>{s.step}</div>
                    <span>{s.label}</span>
                  </div>
                ))}
              </div>
              <div className={styles.actionBtns}>
                {file ? (
                  <>
                    <Button variant="ghost" size="sm" onClick={reset}>Clear</Button>
                    <Button onClick={handleSubmit} disabled={!isPatient && !patientId}>Analyze Prescription</Button>
                  </>
                ) : (
                  <Button icon={Upload} onClick={() => document.getElementById('rxFileInput').click()}>
                    Choose File
                  </Button>
                )}
              </div>
            </GlassCard>
          </div>
        </div>
      ) : (
        /* â”€â”€ AI Processing Screen â”€â”€ */
        <div className={styles.processingScreen}>
          {/* Header */}
          <div className={styles.processingHeader}>
            <div className={styles.pulseWrap}>
              <div className={styles.pulseRing} />
              <div className={styles.pulseRing2} />
              <div className={styles.pulseDot}><Loader size={28} className={styles.spinIcon} /></div>
            </div>
            <div className={styles.processingMeta}>
              <h3 className={styles.processingTitle}>Analyzing Prescription</h3>
              <p className={styles.processingSubtitle}>AI analysis typically takes 2â€“3 minutes. Please keep this page open.</p>
              <div className={styles.timerRow}>
                <Clock size={13} />
                <span>{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')} elapsed</span>
              </div>
            </div>
          </div>

          {/* Progress bar */}
          <div className={styles.progressBarWrap}>
            <motion.div
              className={styles.progressBar}
              animate={{ width: `${(doneCount / STAGES.length) * 100}%` }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
          <div className={styles.progressLabel}>{doneCount} / {STAGES.length} steps complete</div>

          {/* Stage checklist */}
          <div className={styles.stageList}>
            {STAGES.map((s) => {
              const status = stageStatus(s.step, progressStep);
              return (
                <motion.div
                  key={s.step}
                  className={`${styles.stageItem} ${styles[`stage_${status}`]}`}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: s.step * 0.04 }}
                >
                  <div className={styles.stageDot}>
                    {status === 'done'    && <CheckCircle size={14} />}
                    {status === 'active'  && <Loader size={14} className={styles.spinIcon} />}
                    {status === 'pending' && <span>{s.step}</span>}
                  </div>
                  <div className={styles.stageText}>
                    <span className={styles.stageLabel}>{s.label}</span>
                    {status === 'active' && (
                      <motion.span className={styles.stageDetail} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        {s.detail}
                      </motion.span>
                    )}
                  </div>
                  {status === 'active' && <div className={styles.activePill}>In progress</div>}
                </motion.div>
              );
            })}
          </div>

          {/* â”€â”€ Discovered medicines (available from step 2) â”€â”€ */}
          <AnimatePresence>
            {medicines.length > 0 && (
              <motion.div
                className={styles.interimSection}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <div className={styles.interimHeader}>
                  <Pill size={15} />
                  <span>{medicines.length} medicine{medicines.length !== 1 ? 's' : ''} identified</span>
                </div>
                <div className={styles.medGrid}>
                  {medicines.map((m, i) => (
                    <div key={i} className={styles.medCard}>
                      <div className={styles.medName}>{m.name}</div>
                      {m.dose     && <div className={styles.medDetail}>{m.dose}</div>}
                      {m.schedule && <div className={styles.medDetail}>{m.schedule}</div>}
                      {m.confidence && (
                        <div className={`${styles.medConf} ${styles[`conf_${m.confidence?.toLowerCase()}`]}`}>
                          {m.confidence}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* â”€â”€ Urdu text (available from step 3) â”€â”€ */}
          <AnimatePresence>
            {urduText && (
              <motion.div
                className={styles.interimSection}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <div className={styles.interimHeader}>
                  <span className={styles.urduIcon}>Ø§Ø±Ø¯Ùˆ</span>
                  <span>Urdu instructions ready</span>
                </div>
                <div className={`${styles.urduBlock} urdu-text`}>{urduText}</div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* â”€â”€ ElevenLabs TTS status â”€â”€ */}
          <AnimatePresence>
            {(ttsActive || ttsDone) && (
              <motion.div
                className={`${styles.ttsStatus} ${ttsDone ? styles.ttsDone : styles.ttsRunning}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {ttsActive && <Loader size={14} className={styles.spinIcon} />}
                {ttsDone   && <CheckCircle size={14} />}
                <span>
                  {ttsActive ? 'ElevenLabs TTS is generating audioâ€¦' : 'Audio synthesis complete'}
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          <p className={styles.processingNote}>
            Do not close this tab â€” you will be redirected automatically when done.
          </p>
        </div>
      )}
    </div>
  );
}

