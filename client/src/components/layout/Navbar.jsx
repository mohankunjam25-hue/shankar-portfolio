import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Film } from 'lucide-react';
import { NAV_LINKS } from '../../utils/constants';
import { useActiveSection } from '../../hooks/useActiveSection';
import { useProfile } from '../../context/ProfileContext';
import { CINEMATIC_EASE } from '../common/MotionPrimitives';

const SECTION_IDS = NAV_LINKS.map((link) => link.id);

const Navbar = () => {
  const { profile } = useProfile();
  const activeSection = useActiveSection(SECTION_IDS);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLinkClick = () => setMenuOpen(false);

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.55, ease: CINEMATIC_EASE }}
      className={`sticky top-0 z-40 w-full transition-colors duration-300 ${
        scrolled || menuOpen
          ? 'border-b border-[#263449] bg-[#080D18]/92 backdrop-blur-md shadow-lg shadow-black/20'
          : 'border-b border-transparent bg-[#080D18]/75 backdrop-blur-sm'
      }`}
    >
        <div className="mx-auto flex h-18 w-full items-center justify-between px-5 sm:px-8 lg:px-12 xl:px-16 2xl:px-24">
          {/* Brand */}
          <motion.a
            href="#home"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="inline-flex items-center gap-2.5 text-[#F8FAFC] transition-opacity hover:opacity-90"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#263449] bg-[#151F30] text-[#3B82F6]">
              <Film className="h-4 w-4" />
            </span>
            <span className="font-display text-base font-bold tracking-tight sm:text-lg">
              {profile.name || 'Shankar Kashyap'}
            </span>
          </motion.a>

          {/* Desktop Nav */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={link.href}
                  className={`relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                    isActive ? 'text-[#60A5FA]' : 'text-[#CBD5E1] hover:text-[#F8FAFC]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeNavPill"
                      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                      className="absolute inset-0 rounded-lg border border-[#263449] bg-[#151F30]"
                    />
                  )}
                  <span className="relative z-10">{link.label}</span>
                </a>
              );
            })}
            <motion.a
              href="#contact"
              whileHover={{ y: -1, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="ml-3 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB]"
            >
              Hire Me
            </motion.a>
          </nav>

          {/* Mobile Toggle */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#263449] bg-[#101827] text-[#F8FAFC] md:hidden"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </motion.button>
        </div>

        {/* Animated Mobile Menu */}
        <AnimatePresence>
          {menuOpen && (
            <motion.nav
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28, ease: CINEMATIC_EASE }}
              aria-label="Mobile navigation"
              className="overflow-hidden border-t border-[#263449] bg-[#080D18] md:hidden"
            >
              <div className="flex flex-col gap-1 px-5 py-4">
                {NAV_LINKS.map((link, idx) => {
                  const isActive = activeSection === link.id;
                  return (
                    <motion.a
                      key={link.id}
                      href={link.href}
                      onClick={handleLinkClick}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.04, duration: 0.25 }}
                      className={`rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-[#151F30] text-[#60A5FA]'
                          : 'text-[#CBD5E1] hover:bg-[#101827] hover:text-[#F8FAFC]'
                      }`}
                    >
                      {link.label}
                    </motion.a>
                  );
                })}
                <motion.a
                  href="#contact"
                  onClick={handleLinkClick}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="mt-2 rounded-lg bg-[#3B82F6] px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-[#2563EB]"
                >
                  Hire Me
                </motion.a>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
    </motion.header>
  );
};

export default Navbar;
