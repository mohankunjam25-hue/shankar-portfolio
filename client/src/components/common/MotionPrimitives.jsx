import { useRef } from 'react';
import {
  motion,
  useMotionValue,
  useMotionTemplate,
} from 'framer-motion';

export const CINEMATIC_EASE = [0.16, 1, 0.3, 1];

/**
 * Crisp cinematic scroll reveal wrapper. Uses amount: "some" so tall elements never stay hidden.
 */
export const Reveal = ({
  children,
  className = '',
  delay = 0,
  y = 22,
  x = 0,
  duration = 0.6,
}) => (
  <motion.div
    initial={{ opacity: 0, y, x }}
    whileInView={{ opacity: 1, y: 0, x: 0 }}
    viewport={{ once: false, amount: 'some' }}
    transition={{ duration, delay, ease: CINEMATIC_EASE }}
    className={className}
  >
    {children}
  </motion.div>
);

/**
 * Staggered container for grids and lists.
 */
export const StaggerGrid = ({
  children,
  className = '',
  stagger = 0.07,
  delayChildren = 0.05,
}) => (
  <motion.div
    initial="hidden"
    whileInView="visible"
    viewport={{ once: false, amount: 'some' }}
    variants={{
      hidden: {},
      visible: {
        transition: {
          staggerChildren: stagger,
          delayChildren,
        },
      },
    }}
    className={className}
  >
    {children}
  </motion.div>
);

/**
 * Child item paired with StaggerGrid.
 */
export const StaggerItem = ({ children, className = '' }) => (
  <motion.div
    variants={{
      hidden: { opacity: 0, y: 24, scale: 0.985 },
      visible: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: { duration: 0.6, ease: CINEMATIC_EASE },
      },
    }}
    className={className}
  >
    {children}
  </motion.div>
);

/**
 * Subtle cursor-following radial navy spotlight inside dark cards.
 */
export const SpotlightCard = ({ children, className = '', as = 'div', ...props }) => {
  const cardRef = useRef(null);
  const mouseX = useMotionValue(-300);
  const mouseY = useMotionValue(-300);
  const spotlight = useMotionTemplate`radial-gradient(280px circle at ${mouseX}px ${mouseY}px, rgba(59, 130, 246, 0.13), transparent 75%)`;

  const handleMouseMove = (e) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  };

  const handleMouseLeave = () => {
    mouseX.set(-300);
    mouseY.set(-300);
  };

  const MotionTag = motion[as] || motion.div;

  return (
    <MotionTag
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25, ease: CINEMATIC_EASE }}
      className={`relative overflow-hidden ${className}`}
      {...props}
    >
      <motion.div
        aria-hidden="true"
        style={{ background: spotlight }}
        className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />
      <div className="relative z-10 flex h-full flex-col">{children}</div>
    </MotionTag>
  );
};
