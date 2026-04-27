import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Stethoscope, Shield, Star, Activity, Users,
  FileText, Lock, ArrowRight, Check, Calendar, Video,
  Globe, Smartphone, Play,
  Mail,
} from 'lucide-react';
import styles from './LandingPage.module.css';

/* Inline social SVGs (not in lucide-react v1.8) */
const Twitter  = ({ size = 16 }) => (<svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>);
const Linkedin = ({ size = 16 }) => (<svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.268 2.37 4.268 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.124 2.062 2.062 0 0 1 0 4.124zM7.119 20.452H3.554V9h3.565v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0z"/></svg>);
const Github   = ({ size = 16 }) => (<svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.305-5.467-1.334-5.467-5.931 0-1.31.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.5 11.5 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.371.823 1.102.823 2.222v3.293c0 .322.218.694.825.576C20.565 22.092 24 17.595 24 12.297c0-6.627-5.373-12-12-12"/></svg>);

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] } },
};
const stagger = {
  hidden: {},
  show:   { transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
};

const features = [
  { icon: FileText,     title: 'Digital Prescriptions',   text: 'AI-extracted, verified, and translated to Urdu in seconds — readable for every patient.' },
  { icon: Video,        title: 'Online Consultations',    text: 'Connect with licensed doctors over secure HD video, voice, or chat — anytime.' },
  { icon: Calendar,     title: 'Smart Appointments',      text: 'Book in three taps. Auto-reminders by SMS, email, and in-app push notifications.' },
  { icon: Activity,     title: 'Health Records',          text: 'A unified, encrypted timeline of every visit, prescription, and lab — yours forever.' },
  { icon: Globe,        title: 'Urdu Voice Audio',        text: 'Every prescription read aloud in clear Nastaliq Urdu for low-literacy patients and elders.' },
  { icon: Lock,         title: 'HIPAA-Grade Security',    text: 'End-to-end encryption, SOC 2 controls, and zero-trust architecture by default.' },
];

const testimonials = [
  { quote: 'MediScribe gave my elderly father independence. He understands every medication — in his own language.', name: 'Ayesha Malik',     role: 'Patient · Lahore',  initials: 'AM' },
  { quote: 'I cut prescription errors and follow-up calls by 60%. The Urdu translation alone is worth the subscription.', name: 'Dr. Imran Qureshi', role: 'Cardiologist · Karachi', initials: 'IQ' },
  { quote: 'Finally, a healthcare product that feels designed for real people, not just hospitals. Beautiful and trustworthy.', name: 'Sana Tariq',        role: 'Caretaker · Islamabad', initials: 'ST' },
];

export default function LandingPage() {
  return (
    <div className={styles.page}>
      {/* ---------- NAV ---------- */}
      <nav className={styles.nav}>
        <div className={styles.navInner}>
          <Link to="/" className={styles.brand}>
            <span className={styles.brandMark}><Stethoscope size={18} strokeWidth={2.2} /></span>
            MediScribe<span className={styles.brandUrdu}>اردو</span>
          </Link>

          <div className={styles.navLinks}>
            <a href="#product">Product</a>
            <a href="#doctors">For Doctors</a>
            <a href="#pricing">Pricing</a>
            <a href="#testimonials">Testimonials</a>
          </div>

          <div className={styles.navCta}>
            <Link to="/login" className={styles.linkBtn}>Sign in</Link>
            <Link to="/register" className={styles.solidBtn}>
              Get Started <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </nav>

      {/* ---------- HERO ---------- */}
      <section className={styles.hero}>
        <div className={styles.heroBg} />

        <motion.div className={styles.heroLeft} variants={stagger} initial="hidden" animate="show">
          <motion.div className={styles.eyebrow} variants={fadeUp}>
            <span className={styles.dot} /> Now serving 10,000+ patients across Pakistan
          </motion.div>

          <motion.h1 className={styles.h1} variants={fadeUp}>
            Healthcare that <em>speaks</em><br />
            your language<span className={styles.urdu}>اردو</span>
          </motion.h1>

          <motion.p className={styles.lead} variants={fadeUp}>
            Book licensed doctors, receive digital prescriptions, and hear them in fluent Urdu —
            all in one calm, secure platform built for patients and the people who care for them.
          </motion.p>

          <motion.div className={styles.heroCtas} variants={fadeUp}>
            <Link to="/register" className={styles.solidBtn}>
              Start free consultation <ArrowRight size={14} />
            </Link>
            <a href="#pricing" className={styles.ghostBtn}>
              <Play size={14} /> Watch how it works
            </a>
          </motion.div>

          <motion.div className={styles.heroMeta} variants={fadeUp}>
            <div className={styles.avatars}>
              <span className={styles.av} />
              <span className={styles.av} />
              <span className={styles.av} />
              <span className={styles.av} />
            </div>
            <span>Trusted by 500+ verified doctors · 4.9★ rating</span>
          </motion.div>
        </motion.div>

        <motion.div
          className={styles.heroRight}
          initial={{ opacity: 0, scale: 0.96, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
        >
          <div className={styles.heroCard}>
            <div className={styles.heroCardHead}>
              <div className={styles.docLine}>
                <div className={styles.avatar}>IQ</div>
                <div>
                  <h4>Dr. Imran Qureshi</h4>
                  <p>Cardiology · Verified</p>
                </div>
              </div>
              <span className={styles.livePill}><span className={styles.ld} /> LIVE</span>
            </div>

            <div className={styles.heroRow}>
              <div>
                <div className={styles.lbl}>Diagnosis</div>
                <div className={styles.val}>Mild hypertension, stage 1</div>
              </div>
              <span className={styles.pill}>ICD I10</span>
            </div>

            <div className={styles.heroRow}>
              <div>
                <div className={styles.lbl}>Prescription</div>
                <div className={styles.val}>Amlodipine 5mg · once daily, morning</div>
              </div>
              <span className={styles.pill}>30 days</span>
            </div>

            <div className={styles.heroRow}>
              <div>
                <div className={styles.lbl}>Urdu Instructions</div>
                <div className={styles.urduVal}>روزانہ صبح ایک گولی پانی کے ساتھ لیں</div>
              </div>
            </div>

            <div className={styles.audio}>
              <div className={styles.play}><Play size={14} fill="currentColor" /></div>
              <div className={styles.wave}>
                {Array.from({ length: 14 }).map((_, i) => (
                  <span key={i} style={{ height: `${30 + (i * 13) % 70}%` }} />
                ))}
              </div>
              <span className={styles.timer}>0:42</span>
            </div>
          </div>

          <div className={styles.float1}>
            <div className={styles.ic}><Check size={16} strokeWidth={2.4} /></div>
            <div>
              Prescription verified
              <small>2 minutes ago</small>
            </div>
          </div>

          <div className={styles.float2}>
            <div className={styles.ic}><Shield size={16} strokeWidth={2.2} /></div>
            <div>
              End-to-end encrypted
              <small>HIPAA-grade</small>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ---------- TRUST ---------- */}
      <section className={styles.trust}>
        <div className={styles.trustInner}>
          {[
            { ic: Activity, num: '10,000+', lbl: 'Consultations completed' },
            { ic: Users,    num: '500+',    lbl: 'Verified licensed doctors' },
            { ic: Star,     num: '4.9★',    lbl: 'Average patient rating' },
            { ic: Shield,   num: '24/7',    lbl: 'HIPAA-grade support' },
          ].map((t, i) => {
            const Icon = t.ic;
            return (
              <div key={i} className={styles.trustCell}>
                <Icon size={20} className={styles.ic} />
                <div className={styles.num}>{t.num}</div>
                <div className={styles.lbl}>{t.lbl}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------- FEATURES ---------- */}
      <section id="product" className={styles.section}>
        <div className={styles.sectionHead}>
          <div className={styles.tag}>Product · 01</div>
          <h2>Everything you need for <em>modern</em> care.<br />Nothing you don't.</h2>
          <p>From the first appointment to the final follow-up, MediScribe replaces six apps with one calm, considered workflow — designed by clinicians, refined by patients.</p>
        </div>

        <div className={styles.features}>
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={i}
                className={styles.feature}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.6, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className={styles.fIcon}><Icon size={20} strokeWidth={2} /></div>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ---------- HOW IT WORKS ---------- */}
      <section className={styles.section} style={{ paddingTop: 0 }}>
        <div className={styles.sectionHead}>
          <div className={styles.tag}>How it works · 02</div>
          <h2>Three steps from <em>symptom</em> to solution.</h2>
        </div>

        <div className={styles.steps}>
          {[
            { n: '01', t: 'Book in seconds',           p: 'Choose a specialty, browse verified doctors, and confirm a slot — no phone calls, no waiting rooms.' },
            { n: '02', t: 'Consult securely',          p: 'Meet over encrypted video, voice, or chat. Share images and history with one tap.' },
            { n: '03', t: 'Receive Urdu prescriptions', p: 'Get a digital prescription, hear it in Urdu, and store it in your private health record.' },
          ].map((s) => (
            <div key={s.n} className={styles.step}>
              <span className={styles.num}>{s.n}</span>
              <h3>{s.t}</h3>
              <p>{s.p}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- AUDIENCE SPLIT ---------- */}
      <section id="doctors" className={styles.section} style={{ paddingTop: 0 }}>
        <div className={styles.sectionHead}>
          <div className={styles.tag}>Built for both sides · 03</div>
          <h2>One platform, two <em>experiences</em>.</h2>
          <p>Doctors get clinical efficiency. Patients and the people who care for them get clarity. Both share the same secure record.</p>
        </div>

        <div className={styles.split}>
          <div className={`${styles.splitCard} ${styles.dark}`}>
            <div>
              <div className={styles.role}>For Doctors</div>
              <h3>Practice without the paperwork.</h3>
              <p>Reclaim your time. AI drafts prescriptions, books your follow-ups, and keeps records audit-ready.</p>
              <ul className={styles.splitList}>
                <li><span className={styles.check}><Check size={12} strokeWidth={3} /></span> Smart prescription pad with drug interaction checks</li>
                <li><span className={styles.check}><Check size={12} strokeWidth={3} /></span> Auto-translate notes to Urdu for every patient</li>
                <li><span className={styles.check}><Check size={12} strokeWidth={3} /></span> Calendar, video, and billing in one workspace</li>
                <li><span className={styles.check}><Check size={12} strokeWidth={3} /></span> Verified profile to attract new patients</li>
              </ul>
            </div>
            <div className={styles.splitFoot}>
              <Link to="/login">Get Started <ArrowRight size={14} /></Link>
            </div>
          </div>

          <div className={styles.splitCard}>
            <div>
              <div className={styles.role}>For Patients & Caretakers</div>
              <h3>Care in a language you trust.</h3>
              <p>Whether you're managing your own health or a parent's, MediScribe keeps every prescription clear, audible, and in one place.</p>
              <ul className={styles.splitList}>
                <li><span className={styles.check}><Check size={12} strokeWidth={3} /></span> Prescriptions read aloud in fluent Urdu</li>
                <li><span className={styles.check}><Check size={12} strokeWidth={3} /></span> Medication reminders by SMS and push</li>
                <li><span className={styles.check}><Check size={12} strokeWidth={3} /></span> Manage care for parents or family members</li>
                <li><span className={styles.check}><Check size={12} strokeWidth={3} /></span> Pay only for what you use — Rs 40 per prescription</li>
              </ul>
            </div>
            <div className={styles.splitFoot}>
              <Link to="/login">Get Started <ArrowRight size={14} /></Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- PRICING ---------- */}
      <section id="pricing" className={styles.section} style={{ paddingTop: 0 }}>
        <div className={styles.sectionHead}>
          <div className={styles.tag}>Pricing · 04</div>
          <h2>Honest pricing.<br /><em>No surprises.</em></h2>
          <p>Doctors pay a flat monthly subscription. Patients pay only when they receive a prescription — never more.</p>
        </div>

        <div className={styles.pricing}>
          <div className={styles.plan}>
            <div className={styles.role}>For Patients & Caretakers</div>
            <h3>Pay-as-you-go</h3>
            <div className={styles.desc}>No subscription. No commitment. Pay only when you receive a prescription.</div>
            <div className={styles.priceRow}>
              <span className={styles.price}>Rs 40</span>
              <span className={styles.priceUnit}>/ prescription</span>
            </div>
            <ul className={styles.planList}>
              <li><Check size={16} strokeWidth={2.4} className={styles.check} /> Unlimited consultations browsing</li>
              <li><Check size={16} strokeWidth={2.4} className={styles.check} /> Urdu audio for every prescription</li>
              <li><Check size={16} strokeWidth={2.4} className={styles.check} /> Encrypted personal health record</li>
              <li><Check size={16} strokeWidth={2.4} className={styles.check} /> Manage up to 5 family members</li>
              <li><Check size={16} strokeWidth={2.4} className={styles.check} /> SMS + push reminders included</li>
            </ul>
            <Link to="/login" className={styles.planCta}>Get Started <ArrowRight size={14} /></Link>
          </div>

          <div className={`${styles.plan} ${styles.featured}`}>
            <div className={styles.role}>For Doctors</div>
            <h3>Practice Pro</h3>
            <div className={styles.desc}>Everything you need to run a modern, paperless practice — for less than one consultation a month.</div>
            <div className={styles.priceRow}>
              <span className={styles.price}>$10</span>
              <span className={styles.priceUnit}>/ month, billed annually</span>
            </div>
            <ul className={styles.planList}>
              <li><Check size={16} strokeWidth={2.4} className={styles.check} /> Unlimited patient consultations</li>
              <li><Check size={16} strokeWidth={2.4} className={styles.check} /> AI prescription drafting + Urdu translation</li>
              <li><Check size={16} strokeWidth={2.4} className={styles.check} /> Calendar, video, and billing tools</li>
              <li><Check size={16} strokeWidth={2.4} className={styles.check} /> Verified doctor profile + listing</li>
              <li><Check size={16} strokeWidth={2.4} className={styles.check} /> Priority clinical support, 24/7</li>
            </ul>
            <Link to="/login" className={styles.planCta}>Get Started <ArrowRight size={14} /></Link>
          </div>
        </div>
      </section>

      {/* ---------- TESTIMONIALS ---------- */}
      <section id="testimonials" className={styles.section} style={{ paddingTop: 0 }}>
        <div className={styles.sectionHead}>
          <div className={styles.tag}>Testimonials · 05</div>
          <h2>Loved by doctors. <em>Trusted</em> by families.</h2>
        </div>

        <div className={styles.testimonials}>
          {testimonials.map((t, i) => (
            <motion.div
              key={i}
              className={styles.tCard}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.6, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className={styles.tStars}>
                {Array.from({ length: 5 }).map((_, j) => (
                  <Star key={j} size={16} fill="currentColor" strokeWidth={0} />
                ))}
              </div>
              <div className={styles.tQuote}>"{t.quote}"</div>
              <div className={styles.tFoot}>
                <div className={styles.tAvatar}>{t.initials}</div>
                <div>
                  <div className={styles.tName}>{t.name}</div>
                  <div className={styles.tRole}>{t.role}</div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ---------- DOWNLOAD ---------- */}
      <section className={styles.download}>
        <div className={styles.downloadInner}>
          <div>
            <div className={styles.tag} style={{ color: '#5eead4' }}>Mobile · 06</div>
            <h2>Care that travels with you, <em>everywhere</em>.</h2>
            <p>The full MediScribe experience on iOS and Android. Your doctor, prescriptions, and Urdu audio — always one tap away.</p>
            <div className={styles.storeBtns}>
              <button className={styles.storeBtn}>
                <Smartphone size={26} />
                <div>
                  <small>Download on the</small>
                  <strong>App Store</strong>
                </div>
              </button>
              <button className={styles.storeBtn}>
                <Smartphone size={26} />
                <div>
                  <small>Get it on</small>
                  <strong>Google Play</strong>
                </div>
              </button>
            </div>
          </div>

          <div className={styles.phoneMock}>
            <div className={styles.pBar}>
              <span>9:41</span>
              <span>● ● ●</span>
            </div>
            <div className={styles.pCard}>
              <div className={styles.pTitle}>Today's Prescription</div>
              <div className={styles.pBody}>Amlodipine 5mg · once daily, morning</div>
              <div className={styles.pUrdu}>روزانہ صبح ایک گولی</div>
            </div>
            <div className={styles.pCard}>
              <div className={styles.pTitle}>Next Appointment</div>
              <div className={styles.pBody}>Dr. Imran Qureshi · Tue 4:30 PM</div>
            </div>
            <div className={styles.pPlay}>
              <Play size={14} fill="currentColor" /> Play Urdu audio
            </div>
          </div>
        </div>
      </section>

      {/* ---------- FOOTER ---------- */}
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerBrand}>
            <h4><span className={styles.mk}><Stethoscope size={18} strokeWidth={2.2} /></span> MediScribe<span style={{ fontFamily: "'Noto Nastaliq Urdu', serif", color: '#2563EB', marginLeft: 4, fontSize: 16 }}>اردو</span></h4>
            <p>Modern healthcare, in your language. Built with care in Lahore, serving patients across South Asia.</p>
          </div>
          <div className={styles.footerCol}>
            <h5>Product</h5>
            <ul>
              <li><a href="#product">Features</a></li>
              <li><a href="#pricing">Pricing</a></li>
              <li><a href="#doctors">For Doctors</a></li>
              <li><button className={styles.footerLinkBtn}>Mobile Apps</button></li>
            </ul>
          </div>
          <div className={styles.footerCol}>
            <h5>Company</h5>
            <ul>
              <li><button className={styles.footerLinkBtn}>About</button></li>
              <li><button className={styles.footerLinkBtn}>Careers</button></li>
              <li><button className={styles.footerLinkBtn}>Press</button></li>
              <li><button className={styles.footerLinkBtn}>Contact</button></li>
            </ul>
          </div>
          <div className={styles.footerCol}>
            <h5>Resources</h5>
            <ul>
              <li><button className={styles.footerLinkBtn}>Help Center</button></li>
              <li><button className={styles.footerLinkBtn}>Doctor Guides</button></li>
              <li><button className={styles.footerLinkBtn}>Patient FAQs</button></li>
              <li><button className={styles.footerLinkBtn}>Status</button></li>
            </ul>
          </div>
          <div className={styles.footerCol}>
            <h5>Legal</h5>
            <ul>
              <li><button className={styles.footerLinkBtn}>Privacy</button></li>
              <li><button className={styles.footerLinkBtn}>Terms</button></li>
              <li><button className={styles.footerLinkBtn}>HIPAA</button></li>
              <li><button className={styles.footerLinkBtn}>Security</button></li>
            </ul>
          </div>
        </div>

        <div className={styles.footerBottom}>
          <span>© 2026 MediScribe Health, Inc. All rights reserved.</span>
          <div className={styles.footerSocial}>
            <button className={styles.footerSocialBtn} aria-label="Twitter"><Twitter size={16} /></button>
            <button className={styles.footerSocialBtn} aria-label="LinkedIn"><Linkedin size={16} /></button>
            <button className={styles.footerSocialBtn} aria-label="GitHub"><Github size={16} /></button>
            <button className={styles.footerSocialBtn} aria-label="Email"><Mail size={16} /></button>
          </div>
        </div>
      </footer>
    </div>
  );
}
