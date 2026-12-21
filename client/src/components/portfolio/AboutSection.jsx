import { Film, Scissors, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useProfile } from '../../context/ProfileContext';
import {
  Reveal,
  SpotlightCard,
  StaggerGrid,
  StaggerItem,
  CINEMATIC_EASE,
} from '../common/MotionPrimitives';

const WORKING_PRINCIPLES = [
  'Visual storytelling that prioritizes clarity and viewer engagement',
  'Thoughtful pacing, clean transitions, and balanced sound design',
  'Collaborative revision workflow built around direct communication',
  'Consistent quality across short-form and long-form video formats',
];

const AboutSection = () => {
  const { profile } = useProfile();

  const bioParagraphs = (profile.bio || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <section
      id="about"
      className="relative overflow-hidden border-b border-[#263449]/70 bg-[#101827] py-20 sm:py-24"
    >
      <div className="mx-auto w-full px-5 sm:px-8 lg:px-12 xl:px-16 2xl:px-24">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          {/* Left Heading */}
          <div className="lg:col-span-5">
            <Reveal>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#60A5FA]">
                About
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
                A Little About Me
              </h2>
            </Reveal>

            <StaggerGrid className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-1" stagger={0.1}>
              <StaggerItem>
                <SpotlightCard className="group rounded-xl border border-[#263449] bg-[#151F30] p-4 transition-colors hover:border-[#3B82F6]/60">
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#263449] bg-[#101827] text-[#3B82F6] transition-transform duration-300 group-hover:scale-110">
                      <Scissors className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[#F8FAFC]">Editing Software</h3>
                      <p className="mt-1 text-sm text-[#CBD5E1]">
                        {profile.editingSoftware || 'CapCut'}
                      </p>
                    </div>
                  </div>
                </SpotlightCard>
              </StaggerItem>

              <StaggerItem>
                <SpotlightCard className="group rounded-xl border border-[#263449] bg-[#151F30] p-4 transition-colors hover:border-[#3B82F6]/60">
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#263449] bg-[#101827] text-[#3B82F6] transition-transform duration-300 group-hover:scale-110">
                      <Film className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[#F8FAFC]">Focus</h3>
                      <p className="mt-1 text-sm text-[#CBD5E1]">
                        Visual storytelling for creators, brands, and businesses
                      </p>
                    </div>
                  </div>
                </SpotlightCard>
              </StaggerItem>
            </StaggerGrid>
          </div>

          {/* Right Narrative */}
          <div className="lg:col-span-7">
            <Reveal delay={0.12} className="space-y-4 text-base leading-relaxed text-[#CBD5E1]">
              {bioParagraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </Reveal>

            <Reveal delay={0.22}>
              <div className="mt-8 rounded-xl border border-[#263449] bg-[#151F30]/70 p-6">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[#F8FAFC]">
                  Working Principles
                </h3>
                <ul className="mt-4 space-y-3">
                  {WORKING_PRINCIPLES.map((item, idx) => (
                    <motion.li
                      key={item}
                      initial={{ opacity: 0, x: -12 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: false, amount: 'some' }}
                      transition={{
                        delay: 0.15 + idx * 0.08,
                        duration: 0.45,
                        ease: CINEMATIC_EASE,
                      }}
                      className="flex items-start gap-3 text-sm text-[#CBD5E1]"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#60A5FA]" />
                      <span>{item}</span>
                    </motion.li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;
