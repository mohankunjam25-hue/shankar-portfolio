import { ArrowRight, ArrowUpRight, Layers } from 'lucide-react';
import { useProfile } from '../../context/ProfileContext';
import { getIconComponent } from '../../utils/iconMap';
import Loader from '../common/Loader';
import EmptyState from '../common/EmptyState';
import { Reveal, StaggerGrid, StaggerItem } from '../common/MotionPrimitives';

const ServicesSection = ({ onSelectService }) => {
  const { services, loadingServices } = useProfile();

  return (
    <section
      id="services"
      className="relative overflow-hidden border-b border-[#263449]/70 bg-[#080D18] py-20 sm:py-24"
    >
      <div className="mx-auto w-full px-5 sm:px-8 lg:px-12 xl:px-16 2xl:px-24">
        <Reveal className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#60A5FA]">
            Services
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
            Video Editing Services
          </h2>
          <p className="mt-3 text-base text-[#CBD5E1]">
            Hover any card to reveal its full-color preview video. Click to start a project
            inquiry for that service.
          </p>
        </Reveal>

        <div className="mt-12">
          {loadingServices ? (
            <Loader label="Loading services..." />
          ) : services.length === 0 ? (
            <Reveal>
              <EmptyState
                icon={Layers}
                title="Services coming soon"
                description="Service offerings are managed dynamically and will appear here once published from the admin dashboard."
              />
            </Reveal>
          ) : (
            <StaggerGrid
              className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
              stagger={0.07}
            >
              {services.map((service) => {
                const Icon = getIconComponent(service.icon);
                const hasVideo = Boolean(service.videoUrl);

                return (
                  <StaggerItem key={service._id}>
                    <a
                      href={`/start-project?service=${encodeURIComponent(service.title)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onSelectService?.(service.title)}
                      aria-label={`Start a project brief for ${service.title}`}
                      className="group relative block aspect-[16/10] min-h-[260px] w-full overflow-hidden rounded-2xl border border-[#263449] bg-[#101827] shadow-xl shadow-black/40 transition-all duration-500 hover:-translate-y-1 hover:border-[#3B82F6]/60 hover:shadow-2xl hover:shadow-black/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
                    >
                      {/* Background Media: Looping Muted Video (grayscale -> full color on hover) */}
                      {hasVideo ? (
                        <video
                          src={service.videoUrl}
                          autoPlay
                          muted
                          loop
                          playsInline
                          preload="metadata"
                          className="absolute inset-0 h-full w-full scale-100 object-cover grayscale brightness-90 contrast-105 transition-all duration-500 ease-out group-hover:scale-105 group-hover:grayscale-0 group-hover:brightness-100"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#151F30] via-[#101827] to-[#080D18] transition-transform duration-500 group-hover:scale-105">
                          <Icon className="h-24 w-24 text-[#3B82F6]/15 transition-all duration-500 group-hover:scale-110 group-hover:text-[#60A5FA]/35" />
                        </div>
                      )}

                      {/* Deep Black Shadow Overlay (strong at rest, fades away smoothly on hover to reveal clean video) */}
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/65 to-black/15 transition-opacity duration-500 ${
                          hasVideo ? 'opacity-95 group-hover:opacity-15' : 'opacity-90 group-hover:opacity-45'
                        }`}
                      />

                      {/* Subtle top-right circular black action button: -> at rest, diagonal arrow on hover */}
                      <span
                        aria-hidden="true"
                        className="absolute right-4 top-4 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-black text-white shadow-lg shadow-black/50 ring-1 ring-white/15 transition-all duration-300 group-hover:scale-108 group-hover:bg-black/95 group-hover:ring-[#60A5FA]/60"
                      >
                        <ArrowRight className="h-5 w-5 transition-all duration-300 group-hover:scale-0 group-hover:opacity-0" />
                        <ArrowUpRight className="absolute h-5 w-5 scale-0 opacity-0 transition-all duration-300 group-hover:scale-100 group-hover:opacity-100" />
                      </span>

                      {/* Foreground Title & Description (sits inside black shadow, fades cleanly on hover when video exists) */}
                      <div
                        className={`absolute inset-x-0 bottom-0 z-10 p-5 sm:p-6 transition-all duration-500 ease-out ${
                          hasVideo
                            ? 'translate-y-0 opacity-100 group-hover:translate-y-3 group-hover:opacity-0'
                            : 'translate-y-0 opacity-100'
                        }`}
                      >
                        <div className="mb-2.5 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-black/55 text-[#60A5FA] backdrop-blur-sm">
                          <Icon className="h-4 w-4" />
                        </div>
                        <h3 className="font-display text-xl font-extrabold leading-tight tracking-tight text-white drop-shadow-sm sm:text-2xl">
                          {service.title}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-200/90 sm:text-sm">
                          {service.description}
                        </p>
                      </div>
                    </a>
                  </StaggerItem>
                );
              })}
            </StaggerGrid>
          )}
        </div>
      </div>
    </section>
  );
};

export default ServicesSection;
