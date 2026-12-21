import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Mail,
  Film,
  ArrowUp,
  ArrowUpRight,
  Scissors,
  Send,
} from 'lucide-react';
import { InstagramIcon, WhatsAppIcon } from '../common/BrandIcons';
import { NAV_LINKS } from '../../utils/constants';
import { buildWhatsAppUrl } from '../../utils/contact';
import { useProfile } from '../../context/ProfileContext';
import { Reveal, CINEMATIC_EASE } from '../common/MotionPrimitives';
import StudioWordmark from './StudioWordmark';

const Footer = () => {
  const { profile, services } = useProfile();
  const year = new Date().getFullYear();

  const instagram = profile.socialLinks?.instagram;
  const whatsappUrl = buildWhatsAppUrl(
    profile.socialLinks?.whatsapp,
    `Hi ${profile.name || 'Shankar'}, I'd like to discuss a video editing project.`
  );
  const email = profile.socialLinks?.email;
  const displayName = profile.name || 'Shankar Kashyap';

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="relative overflow-hidden border-t border-[#263449] bg-[#060A13] text-[#F8FAFC]">
      {/* Subtle Ambient Navy Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-[#3B82F6]/10 blur-3xl"
      />

      <div className="relative z-10 mx-auto w-full px-5 sm:px-8 lg:px-12 xl:px-16 2xl:px-24">
        {/* Top Studio CTA Strip */}
        <Reveal className="pt-14 sm:pt-16">
          <div className="relative overflow-hidden rounded-2xl border border-[#263449] bg-gradient-to-br from-[#101827] via-[#0E1626] to-[#151F30] p-7 sm:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#3B82F6]/12 blur-3xl"
            />

            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#3B82F6]/30 bg-[#3B82F6]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#60A5FA]">
                  <span className="rec-pulse h-1.5 w-1.5 rounded-full bg-[#3B82F6]" />
                  Open for Freelance Projects
                </span>
                <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-[#F8FAFC] sm:text-3xl">
                  Have footage ready? Let&apos;s bring your next story to life.
                </h2>
                <p className="mt-2 text-sm text-[#CBD5E1]">
                  Clean pacing, intentional storytelling, and reliable delivery tailored for
                  creators, brands, and businesses.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <motion.a
                  href="/start-project"
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ y: -2, scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB]"
                >
                  <Send className="h-4 w-4" />
                  Start a Project
                </motion.a>
                {whatsappUrl && (
                  <motion.a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    whileHover={{ y: -2, scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#263449] bg-[#080D18] px-5 py-3 text-sm font-semibold text-[#F8FAFC] transition-colors hover:border-[#3B82F6]/60 hover:text-[#60A5FA]"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    Chat on WhatsApp
                  </motion.a>
                )}
              </div>
            </div>
          </div>
        </Reveal>

        {/* Main 4-Column Editorial Grid */}
        <Reveal delay={0.1} className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-12">
          {/* Column 1: Brand */}
          <div className="lg:col-span-4">
            <a
              href="#home"
              className="inline-flex items-center gap-3 text-[#F8FAFC] transition-opacity hover:opacity-90"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#3B82F6]/30 bg-[#151F30] text-[#60A5FA]">
                <Film className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display text-lg font-bold tracking-tight">
                  {displayName}
                </p>
                <p className="text-[11px] text-[#CBD5E1]">{profile.profession}</p>
              </div>
            </a>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#CBD5E1]">
              {profile.tagline || 'Turning Ideas Into Visual Stories.'}
            </p>

            <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#263449] bg-[#101827] px-3 py-1.5 text-xs text-[#CBD5E1]">
              <Scissors className="h-3.5 w-3.5 text-[#60A5FA]" />
              <span>Primary Tool:</span>
              <span className="font-semibold text-[#F8FAFC]">
                {profile.editingSoftware || 'CapCut'}
              </span>
            </div>

            {/* Social Icon Row */}
            <div className="mt-6 flex items-center gap-2.5">
              {instagram && (
                <motion.a
                  href={instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ y: -3 }}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#263449] bg-[#101827] text-[#CBD5E1] transition-colors hover:border-[#3B82F6]/60 hover:bg-[#151F30] hover:text-[#60A5FA]"
                  aria-label="Visit Instagram"
                >
                  <InstagramIcon className="h-4 w-4" />
                </motion.a>
              )}
              {whatsappUrl && (
                <motion.a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ y: -3 }}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#263449] bg-[#101827] text-[#CBD5E1] transition-colors hover:border-[#3B82F6]/60 hover:bg-[#151F30] hover:text-[#60A5FA]"
                  aria-label="Chat on WhatsApp"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                </motion.a>
              )}
              {email && (
                <motion.a
                  href={`mailto:${email}`}
                  whileHover={{ y: -3 }}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#263449] bg-[#101827] text-[#CBD5E1] transition-colors hover:border-[#3B82F6]/60 hover:bg-[#151F30] hover:text-[#60A5FA]"
                  aria-label="Send email"
                >
                  <Mail className="h-4 w-4" />
                </motion.a>
              )}
            </div>
          </div>

          {/* Column 2: Explore */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F8FAFC]">
              Explore
            </h3>
            <ul className="mt-5 space-y-3 text-sm">
              {NAV_LINKS.map((link) => (
                <li key={link.id}>
                  <a
                    href={link.href}
                    className="group inline-flex items-center gap-1.5 text-[#CBD5E1] transition-colors hover:text-[#60A5FA]"
                  >
                    <span className="h-px w-0 bg-[#60A5FA] transition-all duration-200 group-hover:w-3" />
                    <span>{link.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Services */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F8FAFC]">
              Services
            </h3>
            <ul className="mt-5 space-y-3 text-sm">
              {(services.length > 0 ? services.slice(0, 6) : []).map((service) => (
                <li key={service._id}>
                  <a
                    href="#services"
                    className="group inline-flex items-center gap-1.5 text-[#CBD5E1] transition-colors hover:text-[#60A5FA]"
                  >
                    <span className="h-px w-0 bg-[#60A5FA] transition-all duration-200 group-hover:w-3" />
                    <span className="truncate">{service.title}</span>
                  </a>
                </li>
              ))}
              {services.length === 0 && (
                <li className="text-xs text-[#CBD5E1]">
                  Services managed dynamically in Admin
                </li>
              )}
            </ul>
          </div>

          {/* Column 4: Direct Contact */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F8FAFC]">
              Get in Touch
            </h3>
            <div className="mt-5 space-y-3">
              {email ? (
                <a
                  href={`mailto:${email}`}
                  className="group flex items-center justify-between rounded-xl border border-[#263449] bg-[#101827] px-3.5 py-2.5 text-xs transition-colors hover:border-[#3B82F6]/60"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Mail className="h-4 w-4 shrink-0 text-[#60A5FA]" />
                    <span className="truncate text-[#F8FAFC]">{email}</span>
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#CBD5E1] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#60A5FA]" />
                </a>
              ) : (
                <div className="rounded-xl border border-dashed border-[#263449] px-3.5 py-2.5 text-xs text-[#CBD5E1]">
                  Email: configure in Admin &rarr; Profile
                </div>
              )}

              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between rounded-xl border border-[#263449] bg-[#101827] px-3.5 py-2.5 text-xs transition-colors hover:border-[#3B82F6]/60"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <WhatsAppIcon className="h-4 w-4 shrink-0 text-[#60A5FA]" />
                    <span className="truncate text-[#F8FAFC]">
                      {profile.socialLinks.whatsapp}
                    </span>
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#CBD5E1] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#60A5FA]" />
                </a>
              ) : (
                <div className="rounded-xl border border-dashed border-[#263449] px-3.5 py-2.5 text-xs text-[#CBD5E1]">
                  WhatsApp: configure in Admin &rarr; Profile
                </div>
              )}

              {instagram ? (
                <a
                  href={instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between rounded-xl border border-[#263449] bg-[#101827] px-3.5 py-2.5 text-xs transition-colors hover:border-[#3B82F6]/60"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <InstagramIcon className="h-4 w-4 shrink-0 text-[#60A5FA]" />
                    <span className="truncate text-[#F8FAFC]">Instagram Profile</span>
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#CBD5E1] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#60A5FA]" />
                </a>
              ) : (
                <div className="rounded-xl border border-dashed border-[#263449] px-3.5 py-2.5 text-xs text-[#CBD5E1]">
                  Instagram: configure in Admin &rarr; Profile
                </div>
              )}
            </div>
          </div>
        </Reveal>

        {/* Sheryians-style Outlined Multi-Gradient Cursor-Spotlight Wordmark */}
        <StudioWordmark text={displayName} />

        {/* Bottom Copyright Bar */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-[#263449]/70 py-6 text-xs text-[#CBD5E1] sm:flex-row">
          <p>
            &copy; {year}{' '}
            <span className="font-medium text-[#F8FAFC]">{displayName}</span>. All rights
            reserved.
          </p>

          <div className="flex items-center gap-4">
            <Link
              to="/admin"
              className="rounded-md border border-[#263449] bg-[#101827] px-3 py-1 text-[11px] font-medium text-[#CBD5E1] transition-colors hover:border-[#3B82F6]/50 hover:text-[#60A5FA]"
            >
              Admin Portal
            </Link>

            <motion.button
              type="button"
              onClick={scrollToTop}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.92 }}
              transition={{ duration: 0.2, ease: CINEMATIC_EASE }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#263449] bg-[#101827] px-3 py-1 text-[11px] font-medium text-[#F8FAFC] transition-colors hover:border-[#3B82F6]/60 hover:text-[#60A5FA]"
              aria-label="Scroll back to top"
            >
              Top
              <ArrowUp className="h-3 w-3" />
            </motion.button>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
