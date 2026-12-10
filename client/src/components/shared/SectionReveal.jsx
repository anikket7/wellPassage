import { motion, MotionConfig } from 'motion/react';
import { useTheme } from '@/context/ThemeContext';

const canObserve = typeof IntersectionObserver !== 'undefined';

export function SectionReveal({ children, className = '', delay = 0 }) {
  const { lowBandwidth } = useTheme();

  if (lowBandwidth || !canObserve) {
    return <div className={className}>{children}</div>;
  }

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.42, delay, ease: [0.23, 1, 0.32, 1] }}
        className={className}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}

export default SectionReveal;
