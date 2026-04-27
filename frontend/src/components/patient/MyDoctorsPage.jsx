import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Stethoscope, MessageCircle, ArrowRight } from 'lucide-react';
import { patientApi } from '../../utils/api';
import { containerVariants, itemVariants } from '../../utils/motion';
import styles from './MyDoctorsPage.module.css';

export function MyDoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    patientApi.listDoctors()
      .then((d) => setDoctors(d.doctors || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className={styles.page}>
      <motion.div variants={itemVariants} className={styles.header}>
        <div className={styles.tag}><Stethoscope size={11} /> Your Doctors</div>
        <h2 className={styles.title}>My Doctors</h2>
        <p className={styles.subtitle}>{doctors.length} doctor{doctors.length !== 1 ? 's' : ''} linked to your account</p>
      </motion.div>

      {loading ? (
        <div className={styles.grid}>{[1,2,3].map((n) => <div key={n} className={styles.skeletonCard} />)}</div>
      ) : doctors.length === 0 ? (
        <motion.div variants={itemVariants} className={styles.empty}>
          <Stethoscope size={40} className={styles.emptyIcon} />
          <p>No doctors linked yet. Ask your doctor to register you on their account.</p>
        </motion.div>
      ) : (
        <motion.div variants={containerVariants} className={styles.grid}>
          {doctors.map((d) => {
            const init = d.full_name?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'D';
            return (
              <motion.div key={d.id} variants={itemVariants} className={styles.card}>
                <div className={styles.cardTop}>
                  <div className={styles.avatar}>{init}</div>
                  <div className={styles.info}>
                    <div className={styles.name}>Dr. {d.full_name}</div>
                    <div className={styles.spec}>{d.specialty || 'General Practice'}</div>
                  </div>
                  {d.unread_msgs > 0 && <div className={styles.badge}>{d.unread_msgs}</div>}
                </div>
                {d.email && <div className={styles.detail}>{d.email}</div>}
                {d.phone && <div className={styles.detail}>{d.phone}</div>}
                <div className={styles.since}>
                  Linked since {new Date(d.linked_since).toLocaleDateString()}
                </div>
                <div className={styles.actions}>
                  <button className={styles.msgBtn} onClick={() => navigate('/patient/messages')}>
                    <MessageCircle size={14} /> Message
                    {d.unread_msgs > 0 && <span className={styles.badge}>{d.unread_msgs}</span>}
                  </button>
                  <button className={styles.rxBtn} onClick={() => navigate('/patient/prescriptions')}>
                    Prescriptions <ArrowRight size={13} />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </motion.div>
  );
}
