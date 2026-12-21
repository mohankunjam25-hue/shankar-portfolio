import { WHY_CHOOSE_ITEMS } from '../../utils/constants';
import { getIconComponent } from '../../utils/iconMap';
import {
  Reveal,
  SpotlightCard,
  StaggerGrid,
  StaggerItem,
} from '../common/MotionPrimitives';

const CARD_META = [
  {
    num: '01',
    tag: 'Ideation',
    accentText: 'text-[#60A5FA]',
    accentBorder: 'group-hover:border-[#3B82F6]/60',
    accentBar: 'from-[#3B82F6] to-[#22D3EE]',
    glow: 'bg-[#3B82F6]/15',
    iconBg: 'border-[#3B82F6]/30 bg-[#3B82F6]/10 text-[#60A5FA]',
    renderGraphic: () => (
      <svg
        viewBox="0 0 220 140"
        fill="none"
        className="h-full w-full text-[#60A5FA]"
        aria-hidden="true"
      >
        <circle cx="155" cy="70" r="54" stroke="currentColor" strokeOpacity="0.18" strokeDasharray="4 5" />
        <circle cx="155" cy="70" r="36" stroke="currentColor" strokeOpacity="0.22" />
        <circle cx="155" cy="70" r="18" stroke="currentColor" strokeOpacity="0.3" />
        <path
          d="M155 42L161 61L180 67L161 73L155 92L149 73L130 67L149 61L155 42Z"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeOpacity="0.35"
          strokeWidth="1.2"
        />
        <circle cx="115" cy="36" r="3" fill="currentColor" fillOpacity="0.35" />
        <circle cx="195" cy="106" r="2.5" fill="currentColor" fillOpacity="0.4" />
        <path d="M115 36L143 57M168 83L195 106" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1" />
      </svg>
    ),
  },
  {
    num: '02',
    tag: 'Craft',
    accentText: 'text-[#38BDF8]',
    accentBorder: 'group-hover:border-[#38BDF8]/60',
    accentBar: 'from-[#0EA5E9] to-[#6366F1]',
    glow: 'bg-[#0EA5E9]/15',
    iconBg: 'border-[#38BDF8]/30 bg-[#38BDF8]/10 text-[#38BDF8]',
    renderGraphic: () => (
      <svg
        viewBox="0 0 220 140"
        fill="none"
        className="h-full w-full text-[#38BDF8]"
        aria-hidden="true"
      >
        {/* Multi-track video editing timeline */}
        <rect x="48" y="34" width="150" height="16" rx="4" stroke="currentColor" strokeOpacity="0.22" fill="currentColor" fillOpacity="0.06" />
        <rect x="78" y="58" width="120" height="16" rx="4" stroke="currentColor" strokeOpacity="0.26" fill="currentColor" fillOpacity="0.09" />
        <rect x="60" y="82" width="138" height="14" rx="4" stroke="currentColor" strokeOpacity="0.2" fill="currentColor" fillOpacity="0.05" />
        {/* Audio waveform bars */}
        {[88, 96, 104, 112, 120, 128, 136, 144, 152, 160, 168, 176, 184].map((x, i) => {
          const heights = [6, 11, 8, 14, 10, 16, 7, 13, 15, 9, 12, 6, 10];
          const h = heights[i % heights.length];
          return (
            <rect
              key={x}
              x={x}
              y={114 - h / 2}
              width="3"
              height={h}
              rx="1.5"
              fill="currentColor"
              fillOpacity="0.28"
            />
          );
        })}
        {/* Playhead vertical cut marker */}
        <line x1="138" y1="22" x2="138" y2="124" stroke="currentColor" strokeOpacity="0.48" strokeWidth="1.5" />
        <path d="M133 22H143L138 29L133 22Z" fill="currentColor" fillOpacity="0.48" />
      </svg>
    ),
  },
  {
    num: '03',
    tag: 'Precision',
    accentText: 'text-[#818CF8]',
    accentBorder: 'group-hover:border-[#818CF8]/60',
    accentBar: 'from-[#6366F1] to-[#A855F7]',
    glow: 'bg-[#6366F1]/15',
    iconBg: 'border-[#818CF8]/30 bg-[#818CF8]/10 text-[#818CF8]',
    renderGraphic: () => (
      <svg
        viewBox="0 0 220 140"
        fill="none"
        className="h-full w-full text-[#818CF8]"
        aria-hidden="true"
      >
        {/* Camera viewfinder frame corners */}
        <path d="M88 34H106M88 34V52" stroke="currentColor" strokeOpacity="0.38" strokeWidth="1.8" />
        <path d="M198 34H180M198 34V52" stroke="currentColor" strokeOpacity="0.38" strokeWidth="1.8" />
        <path d="M88 112H106M88 112V94" stroke="currentColor" strokeOpacity="0.38" strokeWidth="1.8" />
        <path d="M198 112H180M198 112V94" stroke="currentColor" strokeOpacity="0.38" strokeWidth="1.8" />
        {/* Focus reticle */}
        <circle cx="143" cy="73" r="24" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.4" />
        <circle cx="143" cy="73" r="9" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" />
        <circle cx="143" cy="73" r="2.5" fill="currentColor" fillOpacity="0.45" />
        <line x1="112" y1="73" x2="126" y2="73" stroke="currentColor" strokeOpacity="0.3" />
        <line x1="160" y1="73" x2="174" y2="73" stroke="currentColor" strokeOpacity="0.3" />
        <line x1="143" y1="42" x2="143" y2="56" stroke="currentColor" strokeOpacity="0.3" />
        <line x1="143" y1="90" x2="143" y2="104" stroke="currentColor" strokeOpacity="0.3" />
      </svg>
    ),
  },
  {
    num: '04',
    tag: 'Workflow',
    accentText: 'text-[#2DD4BF]',
    accentBorder: 'group-hover:border-[#2DD4BF]/60',
    accentBar: 'from-[#14B8A6] to-[#3B82F6]',
    glow: 'bg-[#14B8A6]/15',
    iconBg: 'border-[#2DD4BF]/30 bg-[#2DD4BF]/10 text-[#2DD4BF]',
    renderGraphic: () => (
      <svg
        viewBox="0 0 220 140"
        fill="none"
        className="h-full w-full text-[#2DD4BF]"
        aria-hidden="true"
      >
        {/* Precision chronometer / clock ticks */}
        <circle cx="152" cy="74" r="46" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.4" />
        <circle cx="152" cy="74" r="38" stroke="currentColor" strokeOpacity="0.28" strokeDasharray="2 6" strokeWidth="3" />
        <circle cx="152" cy="74" r="22" stroke="currentColor" strokeOpacity="0.16" />
        {/* Clock hands */}
        <line x1="152" y1="74" x2="152" y2="44" stroke="currentColor" strokeOpacity="0.48" strokeWidth="2" strokeLinecap="round" />
        <line x1="152" y1="74" x2="174" y2="82" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="152" cy="74" r="3.5" fill="currentColor" fillOpacity="0.5" />
        {/* Top crown */}
        <rect x="145" y="21" width="14" height="5" rx="2" fill="currentColor" fillOpacity="0.28" />
        {/* Check arc */}
        <path d="M180 42L192 30M184 30H192V38" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    num: '05',
    tag: 'Collaboration',
    accentText: 'text-[#60A5FA]',
    accentBorder: 'group-hover:border-[#60A5FA]/60',
    accentBar: 'from-[#3B82F6] to-[#8B5CF6]',
    glow: 'bg-[#3B82F6]/15',
    iconBg: 'border-[#60A5FA]/30 bg-[#60A5FA]/10 text-[#60A5FA]',
    renderGraphic: () => (
      <svg
        viewBox="0 0 220 140"
        fill="none"
        className="h-full w-full text-[#60A5FA]"
        aria-hidden="true"
      >
        {/* Layered conversation bubbles + signal arcs */}
        <rect x="86" y="34" width="92" height="50" rx="14" stroke="currentColor" strokeOpacity="0.28" fill="currentColor" fillOpacity="0.06" strokeWidth="1.4" />
        <path d="M106 84L98 98L122 84" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.4" />
        <line x1="104" y1="53" x2="158" y2="53" stroke="currentColor" strokeOpacity="0.28" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="104" y1="65" x2="140" y2="65" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2.5" strokeLinecap="round" />
        {/* Secondary reply bubble */}
        <rect x="132" y="76" width="66" height="34" rx="11" stroke="currentColor" strokeOpacity="0.35" fill="#080D18" fillOpacity="0.7" strokeWidth="1.4" />
        <circle cx="152" cy="93" r="2.8" fill="currentColor" fillOpacity="0.4" />
        <circle cx="165" cy="93" r="2.8" fill="currentColor" fillOpacity="0.4" />
        <circle cx="178" cy="93" r="2.8" fill="currentColor" fillOpacity="0.4" />
      </svg>
    ),
  },
  {
    num: '06',
    tag: 'Evolution',
    accentText: 'text-[#FBBF24]',
    accentBorder: 'group-hover:border-[#F59E0B]/55',
    accentBar: 'from-[#F59E0B] to-[#3B82F6]',
    glow: 'bg-[#F59E0B]/12',
    iconBg: 'border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#FBBF24]',
    renderGraphic: () => (
      <svg
        viewBox="0 0 220 140"
        fill="none"
        className="h-full w-full text-[#FBBF24]"
        aria-hidden="true"
      >
        {/* Ascending frame progression bars */}
        <rect x="76" y="94" width="18" height="26" rx="4" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeOpacity="0.22" />
        <rect x="106" y="78" width="18" height="42" rx="4" fill="currentColor" fillOpacity="0.13" stroke="currentColor" strokeOpacity="0.25" />
        <rect x="136" y="60" width="18" height="60" rx="4" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeOpacity="0.3" />
        <rect x="166" y="40" width="18" height="80" rx="4" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeOpacity="0.36" />
        {/* Growth curve arrow */}
        <path
          d="M72 86C96 80 128 62 184 26"
          stroke="currentColor"
          strokeOpacity="0.46"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M170 25H185V40"
          stroke="currentColor"
          strokeOpacity="0.46"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

const WhyChooseMeSection = () => {
  return (
    <section
      id="why-choose-me"
      className="relative overflow-hidden border-b border-[#263449]/70 bg-[#080D18] py-20 sm:py-24"
    >
      {/* Subtle Background Depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-[#3B82F6]/8 blur-3xl"
      />

      <div className="relative z-10 mx-auto w-full px-5 sm:px-8 lg:px-12 xl:px-16 2xl:px-24">
        <Reveal className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#60A5FA]">
            Approach
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
            Why Work With Me
          </h2>
          <p className="mt-3 text-base text-[#CBD5E1]">
            A straightforward, quality-focused process designed to make collaborating on video
            projects simple and reliable.
          </p>
        </Reveal>

        <StaggerGrid
          className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          stagger={0.07}
        >
          {WHY_CHOOSE_ITEMS.map((item, idx) => {
            const Icon = getIconComponent(item.icon);
            const meta = CARD_META[idx % CARD_META.length];

            return (
              <StaggerItem key={item.title} className="h-full">
                <SpotlightCard
                  as="article"
                  className={`group flex h-full min-h-[250px] flex-col justify-between rounded-2xl border border-[#263449] bg-gradient-to-br from-[#101827] via-[#0E1523] to-[#0A101D] p-6 shadow-xl shadow-black/25 transition-colors duration-300 ${meta.accentBorder}`}
                >
                  {/* Soft colored corner radial glow */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full opacity-40 blur-3xl transition-opacity duration-500 group-hover:opacity-80 ${meta.glow}`}
                  />

                  {/* Subtle Blueprint Dot Grid */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-[0.06]"
                    style={{
                      backgroundImage:
                        'radial-gradient(rgba(148, 163, 184, 0.9) 1px, transparent 1px)',
                      backgroundSize: '20px 20px',
                    }}
                  />

                  {/* Custom Content-Matched Background Vector Artwork */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-2 -right-3 h-36 w-56 opacity-55 transition-all duration-500 ease-out group-hover:-translate-y-1 group-hover:scale-106 group-hover:opacity-95"
                  >
                    {meta.renderGraphic()}
                  </div>

                  {/* Top Row: Icon + Index Watermark */}
                  <div className="relative z-10 flex items-start justify-between">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-transform duration-300 group-hover:scale-110 ${meta.iconBg}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>

                    <div className="text-right">
                      <span className="font-display text-3xl font-bold leading-none tracking-tight text-[#F8FAFC]/[0.09] transition-colors duration-300 group-hover:text-[#F8FAFC]/[0.2]">
                        {meta.num}
                      </span>
                    </div>
                  </div>

                  {/* Bottom Text Content */}
                  <div className="relative z-10 mt-10 max-w-[92%]">
                    <span
                      className={`inline-block text-[10px] font-bold uppercase tracking-[0.16em] ${meta.accentText}`}
                    >
                      {meta.tag}
                    </span>
                    <h3 className="mt-1.5 font-display text-lg font-bold tracking-tight text-[#F8FAFC]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                      {item.description}
                    </p>
                  </div>

                  {/* Self-drawing bottom gradient bar on hover */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute bottom-0 left-0 h-[2.5px] w-full origin-left scale-x-0 bg-gradient-to-r transition-transform duration-500 ease-out group-hover:scale-x-100 ${meta.accentBar}`}
                  />
                </SpotlightCard>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </div>
    </section>
  );
};

export default WhyChooseMeSection;
