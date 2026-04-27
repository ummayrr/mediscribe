import React from 'react';
import { motion } from 'framer-motion';
import clsx from 'clsx';
import styles from './Card.module.css';

export function Card({ children, className, hover = false, onClick, ...props }) {
  const Component = hover || onClick ? motion.div : 'div';
  const motionProps = (hover || onClick) ? {
    whileHover: { scale: 1.015, y: -3 },
    whileTap:   { scale: 0.99 },
    transition: { duration: 0.2 },
  } : {};
  return (
    <Component
      className={clsx(styles.card, hover && styles.hoverable, onClick && styles.clickable, className)}
      onClick={onClick}
      {...motionProps}
      {...props}
    >
      {children}
    </Component>
  );
}
