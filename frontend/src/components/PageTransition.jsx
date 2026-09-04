import React from 'react';
import { motion } from 'framer-motion';

export default function PageTransition({ children }) {
  const mediaQuery = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const isReducedMotion = mediaQuery ? mediaQuery.matches : false;

  if (isReducedMotion) {
    return <div className="page-transition-wrapper">{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="page-transition-wrapper"
      style={{ width: '100%' }}
    >
      {children}
    </motion.div>
  );
}
