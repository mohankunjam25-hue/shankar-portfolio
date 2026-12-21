import { useEffect } from 'react';
import PublicLayout from '../layouts/PublicLayout';
import HeroSection from '../components/portfolio/HeroSection';
import AboutSection from '../components/portfolio/AboutSection';
import ServicesSection from '../components/portfolio/ServicesSection';
import PortfolioSection from '../components/portfolio/PortfolioSection';
import WhyChooseMeSection from '../components/portfolio/WhyChooseMeSection';
import ContactSection from '../components/portfolio/ContactSection';
import { useProfile } from '../context/ProfileContext';

const Home = () => {
  const { profile } = useProfile();

  useEffect(() => {
    document.title = `${profile.name || 'Shankar Kashyap'} — ${profile.profession || 'Professional Video Editor'}`;
  }, [profile.name, profile.profession]);

  return (
    <PublicLayout>
      <HeroSection />
      <AboutSection />
      <ServicesSection />
      <PortfolioSection />
      <WhyChooseMeSection />
      <ContactSection />
    </PublicLayout>
  );
};

export default Home;
