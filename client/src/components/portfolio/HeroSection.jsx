import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import { ArrowRight, Play, Mail, User } from 'lucide-react';
import { InstagramIcon, WhatsAppIcon } from '../common/BrandIcons';
import { buildWhatsAppUrl, getCloudinaryOptimizedThumb } from '../../utils/contact';
import { useProfile } from '../../context/ProfileContext';
import { CINEMATIC_EASE } from '../common/MotionPrimitives';

const HeroSection = () => {
  const { profile } = useProfile();
  const sectionRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const [taglineIndex, setTaglineIndex] = useState(0);
  const [bgVideoReady, setBgVideoReady] = useState(false);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  // Subtle parallax depth on scroll
  const portraitY = useTransform(scrollYProgress, [0, 1], [0, 48]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, 22]);

  const instagram = profile.socialLinks?.instagram;
  const whatsappUrl = buildWhatsAppUrl(profile.socialLinks?.whatsapp);
  const email = profile.socialLinks?.email;
  const profileImgUrl = getCloudinaryOptimizedThumb(profile.profileImage);
  const heroBgVideoUrl = (profile.heroBgVideoUrl || '').trim();

  useEffect(() => {
    setBgVideoReady(false);
  }, [heroBgVideoUrl]);

  const taglines = useMemo(() => {
    const primary = (profile.tagline || 'Turning Ideas Into Visual Stories.').trim();
    const extras = Array.isArray(profile.rotatingTaglines) ? profile.rotatingTaglines : [];
    const seen = new Set([primary.toLowerCase()]);
    const cleaned = extras
      .map((line) => (line || '').trim())
      .filter((line) => {
        const key = line.toLowerCase();
        if (!line || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    return [primary, ...cleaned];
  }, [profile.tagline, profile.rotatingTaglines]);

  useEffect(() => {
    setTaglineIndex(0);
  }, [taglines.length]);

  useEffect(() => {
    if (prefersReducedMotion || taglines.length <= 1) return undefined;
    const interval = setInterval(() => {
      setTaglineIndex((prev) => (prev + 1) % taglines.length);
    }, 3600);
    return () => clearInterval(interval);
  }, [prefersReducedMotion, taglines.length]);

  const activeTagline = taglines[taglineIndex % taglines.length];
  const headlineWords = activeTagline.split(/\s+/);
  // Highlight the last 2 words (e.g. "Visual Stories.")
  const splitIndex = Math.max(0, headlineWords.length - 2);
  const leadingWords = headlineWords.slice(0, splitIndex);
  const highlightedWords = headlineWords.slice(splitIndex);

  const renderHighlightedIntro = () => {
    const text =
      profile.intro ||
      "Hi, I'm Shankar Kashyap, a professional video editor helping creators, brands, and businesses transform raw footage into engaging visual content.";

    const phrases = [
      { match: profile.name || 'Shankar Kashyap', className: 'font-semibold text-[#F8FAFC]' },
      {
        match: 'professional video editor',
        className:
          'rounded-md border border-[#3B82F6]/30 bg-[#3B82F6]/12 px-1.5 py-0.5 font-medium text-[#93C5FD]',
      },
      {
        match: 'engaging visual content',
        className:
          'font-semibold text-[#F8FAFC] underline decoration-[#3B82F6] decoration-2 underline-offset-4',
      },
    ];

    let segments = [text];
    phrases.forEach(({ match, className }, phraseIdx) => {
      if (!match) return;
      const next = [];
      segments.forEach((seg, segIdx) => {
        if (typeof seg !== 'string') {
          next.push(seg);
          return;
        }
        const escaped = match.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(${escaped})`, 'gi');
        const parts = seg.split(regex);
        parts.forEach((part, partIdx) => {
          if (part.toLowerCase() === match.toLowerCase()) {
            next.push(
              <motion.span
                key={`hl-${phraseIdx}-${segIdx}-${partIdx}`}
                initial={{ opacity: 0.4 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 + phraseIdx * 0.14, duration: 0.5 }}
                className={className}
              >
                {part}
              </motion.span>
            );
          } else if (part) {
            next.push(part);
          }
        });
      });
      segments = next;
    });

    return segments;
  };

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative flex min-h-[calc(100vh-4.5rem)] items-center overflow-hidden border-b border-[#263449]/70 bg-[#080D18] py-10 sm:py-14 lg:py-16"
    >
      {/* Looping Background Video (configured in Admin -> Profile) */}
      {heroBgVideoUrl && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <video
            key={heroBgVideoUrl}
            src={heroBgVideoUrl}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            onLoadedData={() => setBgVideoReady(true)}
            onCanPlay={() => setBgVideoReady(true)}
            className={`h-full w-full object-cover transition-opacity duration-700 ${
              bgVideoReady ? 'opacity-65' : 'opacity-45'
            }`}
          />
          {/* Light navy gradient overlay so the video stays clearly visible and text stays crisp */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#080D18]/75 via-[#080D18]/30 to-[#080D18]/45" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#080D18]/50 via-transparent to-[#080D18]/85" />
        </div>
      )}

      {/* Subtle drifting ambient navy light blobs */}
      <div
        aria-hidden="true"
        className="ambient-drift pointer-events-none absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-[#3B82F6]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="ambient-drift-reverse pointer-events-none absolute -bottom-24 right-10 h-80 w-80 rounded-full bg-[#1D4ED8]/10 blur-3xl"
      />

      {/* Subtle architectural grid overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #94A3B8 1px, transparent 1px), linear-gradient(to bottom, #94A3B8 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      <div className="relative z-10 mx-auto w-full px-5 sm:px-8 lg:px-12 xl:px-16 2xl:px-24">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Content */}
          <motion.div style={{ y: textY }} className="lg:col-span-7">
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 'some' }}
              transition={{ duration: 0.55, ease: CINEMATIC_EASE }}
              className="inline-flex items-center gap-2 rounded-full border border-[#263449] bg-[#101827]/90 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#60A5FA]"
            >
              <span
                className="rec-pulse h-1.5 w-1.5 rounded-full bg-[#3B82F6]"
                aria-hidden="true"
              />
              {profile.profession}
            </motion.p>

            {/* Continuously cycling animated tagline inside a locked fixed-height box (zero layout jump) */}
            <div className="mt-5">
              <div className="relative h-[96px] overflow-hidden sm:h-[112px] lg:h-[126px] xl:h-[144px] 2xl:h-[158px]">
                <AnimatePresence mode="wait">
                  <motion.h1
                    key={activeTagline}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    variants={{
                      hidden: {},
                      visible: {
                        transition: { staggerChildren: 0.055, delayChildren: 0.02 },
                      },
                      exit: {
                        opacity: 0,
                        y: -12,
                        filter: 'blur(4px)',
                        transition: { duration: 0.28, ease: CINEMATIC_EASE },
                      },
                    }}
                    className="text-3xl font-extrabold leading-[1.12] tracking-tight text-[#F8FAFC] sm:text-4xl lg:text-[2.85rem] xl:text-[3.4rem] 2xl:text-6xl"
                  >
                    <span className="flex flex-wrap gap-x-3 gap-y-0.5 sm:whitespace-nowrap">
                      {leadingWords.map((word, index) => (
                        <span
                          key={`${word}-${index}`}
                          className="inline-block overflow-hidden pb-0.5"
                        >
                          <motion.span
                            className="inline-block"
                            variants={{
                              hidden: { y: '108%', opacity: 0 },
                              visible: {
                                y: '0%',
                                opacity: 1,
                                transition: { duration: 0.52, ease: CINEMATIC_EASE },
                              },
                            }}
                          >
                            {word}
                            {index < leadingWords.length - 1 ? '\u00A0' : ''}
                          </motion.span>
                        </span>
                      ))}
                    </span>

                    <span className="relative mt-0.5 inline-flex flex-wrap gap-x-3 gap-y-0.5 pb-2 sm:whitespace-nowrap">
                      {highlightedWords.map((word, index) => (
                        <span
                          key={`hl-${word}-${index}`}
                          className="inline-block overflow-hidden pb-0.5"
                        >
                          <motion.span
                            className="hero-text-shimmer inline-block"
                            variants={{
                              hidden: { y: '110%', opacity: 0 },
                              visible: {
                                y: '0%',
                                opacity: 1,
                                transition: { duration: 0.58, ease: CINEMATIC_EASE },
                              },
                            }}
                          >
                            {word}
                            {index < highlightedWords.length - 1 ? '\u00A0' : ''}
                          </motion.span>
                        </span>
                      ))}

                      {/* Self-drawing animated accent underline */}
                      <motion.span
                        aria-hidden="true"
                        variants={{
                          hidden: { scaleX: 0, opacity: 0 },
                          visible: {
                            scaleX: 1,
                            opacity: 1,
                            transition: { delay: 0.3, duration: 0.55, ease: CINEMATIC_EASE },
                          },
                        }}
                        style={{ transformOrigin: '0% 50%' }}
                        className="pointer-events-none absolute bottom-0 left-0 right-0 h-[3px] rounded-full bg-gradient-to-r from-[#3B82F6] via-[#60A5FA] to-transparent"
                      />
                    </span>
                  </motion.h1>
                </AnimatePresence>
              </div>

              {/* Subtle clickable tagline indicator pills (shown only when rotating taglines exist) */}
              {taglines.length > 1 && (
                <div className="mt-3 flex items-center gap-1.5" role="tablist" aria-label="Taglines">
                  {taglines.map((line, idx) => {
                    const isActive = idx === taglineIndex % taglines.length;
                    return (
                      <button
                        key={line}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`Show tagline ${idx + 1}: ${line}`}
                        onClick={() => setTaglineIndex(idx)}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          isActive
                            ? 'w-8 bg-[#3B82F6]'
                            : 'w-2 bg-[#263449] hover:bg-[#60A5FA]/60'
                        }`}
                      />
                    );
                  })}
                </div>
              )}
            </div>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 'some' }}
              transition={{ duration: 0.65, delay: 0.35, ease: CINEMATIC_EASE }}
              className="mt-6 max-w-2xl text-base leading-[1.75] text-[#CBD5E1] sm:text-lg xl:text-xl"
            >
              {renderHighlightedIntro()}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 'some' }}
              transition={{ duration: 0.6, delay: 0.48, ease: CINEMATIC_EASE }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <motion.a
                href="#portfolio"
                whileHover={{ y: -3, scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                className="cta-highlight group inline-flex items-center gap-2.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#2563EB] via-[#3B82F6] to-[#60A5FA] px-7 py-3.5 text-sm font-bold text-white transition-all hover:brightness-110"
              >
                <span className="relative z-10 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 transition-transform duration-300 group-hover:scale-110">
                  <Play className="ml-0.5 h-3 w-3 fill-current" />
                </span>
                <span className="relative z-10 tracking-wide">View My Work</span>
              </motion.a>
              <motion.a
                href="#contact"
                whileHover={{ y: -2, scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-[#263449] bg-[#101827] px-6 py-3.5 text-sm font-semibold text-[#F8FAFC] transition-colors hover:border-[#3B82F6]/60 hover:bg-[#151F30]"
              >
                Hire Me
                <ArrowRight className="h-4 w-4" />
              </motion.a>
            </motion.div>

            {/* Social Links */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.68, ease: CINEMATIC_EASE }}
              className="mt-10 flex flex-wrap items-center gap-3"
            >
              <span className="mr-1 text-xs font-medium uppercase tracking-wider text-[#CBD5E1]">
                Connect:
              </span>
              {instagram && (
                <motion.a
                  href={instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ y: -3, scale: 1.06 }}
                  whileTap={{ scale: 0.94 }}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#263449] bg-[#101827] text-[#CBD5E1] transition-colors hover:border-[#3B82F6]/60 hover:text-[#60A5FA]"
                  aria-label="Instagram"
                >
                  <InstagramIcon className="h-4 w-4" />
                </motion.a>
              )}
              {whatsappUrl && (
                <motion.a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ y: -3, scale: 1.06 }}
                  whileTap={{ scale: 0.94 }}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#263449] bg-[#101827] text-[#CBD5E1] transition-colors hover:border-[#3B82F6]/60 hover:text-[#60A5FA]"
                  aria-label="WhatsApp"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                </motion.a>
              )}
              {email && (
                <motion.a
                  href={`mailto:${email}`}
                  whileHover={{ y: -3, scale: 1.06 }}
                  whileTap={{ scale: 0.94 }}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#263449] bg-[#101827] text-[#CBD5E1] transition-colors hover:border-[#3B82F6]/60 hover:text-[#60A5FA]"
                  aria-label="Email"
                >
                  <Mail className="h-4 w-4" />
                </motion.a>
              )}
              {!instagram && !whatsappUrl && !email && (
                <a
                  href="#contact"
                  className="text-xs text-[#CBD5E1] underline decoration-[#263449] underline-offset-4 transition-colors hover:text-[#60A5FA]"
                >
                  Send a project inquiry below
                </a>
              )}
            </motion.div>
          </motion.div>

          {/* Right Circular Profile Frame with Subtle Rotating Lens Ring & Scroll Parallax */}
          <motion.div
            style={{ y: portraitY }}
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            whileInView={{ opacity: 1, scale: 1, y: 0 }}
            viewport={{ once: false, amount: 'some' }}
            transition={{ duration: 0.8, delay: 0.15, ease: CINEMATIC_EASE }}
            className="lg:col-span-5"
          >
            <motion.div
              animate={{ y: [0, -7, 0] }}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
              className="mx-auto flex max-w-sm flex-col items-center lg:ml-auto lg:mr-0"
            >
              <div className="relative flex aspect-square w-64 items-center justify-center sm:w-80 xl:w-96">
                {/* Subtle rotating outer ring (camera lens vibe) */}
                <motion.div
                  aria-hidden="true"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
                  className="pointer-events-none absolute inset-0 rounded-full border border-dashed border-[#3B82F6]/35"
                />

                {/* Outer soft navy glow ring */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-2.5 rounded-full bg-[#3B82F6]/10 blur-xl"
                />

                {/* Main circular frame */}
                <div className="card-sheen relative h-[calc(100%-24px)] w-[calc(100%-24px)] rounded-full border-2 border-[#263449] bg-[#101827] p-2 shadow-2xl shadow-black/50 ring-1 ring-[#3B82F6]/30">
                  <div className="relative h-full w-full overflow-hidden rounded-full border border-[#263449]/80 bg-[#151F30]">
                    {profileImgUrl ? (
                      <motion.img
                        src={profileImgUrl}
                        alt={`${profile.name} — ${profile.profession}`}
                        className="h-full w-full object-cover object-top"
                        loading="eager"
                        initial={{ scale: 1.08 }}
                        animate={{ scale: 1 }}
                        transition={{ duration: 1.1, ease: CINEMATIC_EASE }}
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#263449] bg-[#101827] text-[#60A5FA]">
                          <User className="h-8 w-8" />
                        </div>
                        <p className="mt-4 font-display text-base font-semibold text-[#F8FAFC]">
                          {profile.name}
                        </p>
                        <p className="mt-1 text-[11px] text-[#CBD5E1]">
                          Upload photo in Admin &rarr; Profile
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Minimal subtle status badge resting on lower edge */}
                <div className="absolute bottom-2 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[#263449] bg-[#080D18]/92 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-[#F8FAFC] shadow-lg backdrop-blur-sm">
                  <span className="rec-pulse h-1.5 w-1.5 rounded-full bg-red-500" />
                  Cut Ready
                </div>
              </div>

              {/* Clean info caption below circle */}
              <div className="mt-5 flex flex-col items-center text-center">
                <p className="font-display text-base font-semibold text-[#F8FAFC]">
                  {profile.name}
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="text-xs text-[#CBD5E1]">
                    Editing with {profile.editingSoftware || 'CapCut'}
                  </span>
                  <span className="rounded-full border border-[#263449] bg-[#151F30] px-2.5 py-0.5 text-[11px] font-medium text-[#60A5FA]">
                    Freelance
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
