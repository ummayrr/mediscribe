import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Stethoscope, ArrowRight, ArrowLeft, Lock, Eye, EyeOff, Check } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import styles from './RegisterPage.module.css';

const SPECIALTIES = [
  'General Practice', 'Cardiology', 'Dermatology', 'ENT', 'Gastroenterology',
  'Gynecology', 'Neurology', 'Oncology', 'Ophthalmology', 'Orthopedics',
  'Pediatrics', 'Psychiatry', 'Pulmonology', 'Radiology', 'Surgery', 'Urology',
];

export default function RegisterPage() {
  const [role, setRole] = useState('doctor');
  const [form, setForm] = useState({
    full_name: '', username: '', email: '', phone: '', specialty: '', password: '', confirm: '',
  });
  const [showPw,  setShowPw]  = useState(false);
  const [error,   setError]   = useState('');
  const [busy,    setBusy]    = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) { setError('Passwords do not match'); return; }
    if (form.password.length < 8) { setError('Password must be at least 8 characters'); return; }
    setBusy(true); setError('');
    try {
      const { password, confirm, ...rest } = form;
      const user = await register({ ...rest, password, role });
      navigate(`/${user.role}`, { replace: true });
    } catch (e) {
      setError(e.message || 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  const checks = [
    { ok: form.password.length >= 8,             label: 'At least 8 characters' },
    { ok: /[A-Z]/.test(form.password),            label: 'One uppercase letter' },
    { ok: /[0-9]/.test(form.password),            label: 'One number' },
  ];

  return (
    <div className={styles.page}>
      <aside className={styles.left}>
        <Link to="/" className={styles.brand}>
          <span className={styles.brandMark}><Stethoscope size={18} strokeWidth={2.2} /></span>
          MediScribe<span className={styles.brandUrdu}>اردو</span>
        </Link>
        <div className={styles.editorial}>
          <div className={styles.tag}>Join MediScribe</div>
          <h2>Start <em>transforming</em><br />your practice today.</h2>
          <p>500+ verified doctors trust MediScribe to manage prescriptions, connect with patients, and deliver care in Urdu — all from one platform.</p>
        </div>
        <div className={styles.perks}>
          {['AI-powered prescription analysis', 'Urdu audio generation', 'Secure patient management', 'Real-time chat'].map((p) => (
            <div key={p} className={styles.perk}>
              <Check size={14} className={styles.perkIcon} /> {p}
            </div>
          ))}
        </div>
      </aside>

      <main className={styles.right}>
        <motion.div
          className={styles.formCard}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <Link to="/login" className={styles.back}><ArrowLeft size={14} /> Back to sign in</Link>

          <h1 className={styles.title}>Create your <em>{role}</em> account</h1>
          <p className={styles.subtitle}>
            {role === 'doctor'
              ? 'Patients can also be registered by you after signing in.'
              : 'Already have an account? Sign in below.'}
          </p>

          {/* Role toggle */}
          <div className={styles.roleToggle}>
            <button
              type="button"
              className={`${styles.roleBtn} ${role === 'doctor' ? styles.roleBtnActive : ''}`}
              onClick={() => setRole('doctor')}
            >Doctor</button>
            <button
              type="button"
              className={`${styles.roleBtn} ${role === 'patient' ? styles.roleBtnActive : ''}`}
              onClick={() => setRole('patient')}
            >Patient</button>
          </div>

          <form className={styles.form} onSubmit={handleSubmit}>
            <div className={styles.row}>
              <div className={styles.field}>
                <label className={styles.label}>Full name *</label>
                <input className={styles.input} value={form.full_name} onChange={set('full_name')}
                  placeholder={role === 'doctor' ? 'Dr. Ayesha Khan' : 'Ahmad Raza'} required maxLength={150} />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Username *</label>
                <input className={styles.input} value={form.username} onChange={set('username')}
                  placeholder={role === 'doctor' ? 'dr.ayesha' : 'ahmad.raza'} required maxLength={80} autoComplete="username" />
              </div>
            </div>

            <div className={styles.row}>
              <div className={styles.field}>
                <label className={styles.label}>Email</label>
                <input className={styles.input} type="email" value={form.email} onChange={set('email')}
                  placeholder={role === 'doctor' ? 'doctor@hospital.pk' : 'patient@email.pk'} maxLength={150} />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Phone</label>
                <input className={styles.input} type="tel" value={form.phone} onChange={set('phone')}
                  placeholder="+92 300 0000000" maxLength={30} />
              </div>
            </div>

            {role === 'doctor' && (
            <div className={styles.field}>
              <label className={styles.label}>Specialty</label>
              <select className={styles.input} value={form.specialty} onChange={set('specialty')}>
                <option value="">Select specialty…</option>
                {SPECIALTIES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            )}

            <div className={styles.row}>
              <div className={styles.field}>
                <label className={styles.label}>Password *</label>
                <div className={styles.passwordWrap}>
                  <input className={styles.input} type={showPw ? 'text' : 'password'}
                    value={form.password} onChange={set('password')} placeholder="••••••••••"
                    required autoComplete="new-password" />
                  <button type="button" className={styles.eyeBtn} onClick={() => setShowPw((v) => !v)}>
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Confirm password *</label>
                <input className={styles.input} type={showPw ? 'text' : 'password'}
                  value={form.confirm} onChange={set('confirm')} placeholder="••••••••••"
                  required autoComplete="new-password" />
              </div>
            </div>

            {form.password && (
              <div className={styles.checks}>
                {checks.map((c) => (
                  <span key={c.label} className={`${styles.check} ${c.ok ? styles.checkOk : ''}`}>
                    <Check size={11} /> {c.label}
                  </span>
                ))}
              </div>
            )}

            {error && <div className={styles.errorMsg}>{error}</div>}

            <button type="submit" className={styles.submit}
              disabled={busy || !form.full_name || !form.username || !form.password}>
              {busy ? 'Creating account…' : 'Create account'} {!busy && <ArrowRight size={14} />}
            </button>
          </form>

          <div className={styles.hint}>
            <Lock size={12} className={styles.lock} />
            HIPAA-grade encryption · Doctors & patients welcome · Patients can also be added by a doctor
          </div>
        </motion.div>
      </main>
    </div>
  );
}
