import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation, Outlet } from 'react-router-dom';
import { pageVariants } from '../../utils/motion';
import styles from './PageWrapper.module.css';

export function PageWrapper({ children }) {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        className={styles.wrapper}
        variants={pageVariants}
        initial="initial"
        animate="animate"
        exit="exit"
      >
        {children || <Outlet />}
      </motion.div>
    </AnimatePresence>
  );
}
