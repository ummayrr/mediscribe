// Framer Motion variant presets for consistent animations

export const pageVariants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } },
  exit:    { opacity: 0, y: -8,  transition: { duration: 0.2 } },
};

export const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.05 },
  },
};

export const itemVariants = {
  hidden:  { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } },
};

export const cardHover = {
  hover: { scale: 1.02, y: -4, transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] } },
  tap:   { scale: 0.98 },
};

export const sidebarVariants = {
  open:   { width: 240, transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } },
  closed: { width: 64,  transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } },
};

export const toastVariants = {
  initial: { opacity: 0, x: 80 },
  animate: { opacity: 1, x: 0,  transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } },
  exit:    { opacity: 0, x: 80, transition: { duration: 0.2 } },
};

export const loginCardVariants = {
  hidden:   { opacity: 0, y: 24, scale: 0.96 },
  visible:  (i) => ({
    opacity: 1, y: 0, scale: 1,
    transition: { delay: i * 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] },
  }),
  selected: { scale: 1.04, transition: { duration: 0.2 } },
};

export const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } },
};

export const scaleIn = {
  initial: { opacity: 0, scale: 0.92 },
  animate: { opacity: 1, scale: 1, transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } },
};
