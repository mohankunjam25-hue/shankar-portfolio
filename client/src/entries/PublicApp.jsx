import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ClientAuthProvider } from '../context/ClientAuthContext';
import { ProfileProvider } from '../context/ProfileContext';
import Loader from '../components/common/Loader';
import NotFound from '../pages/NotFound';

const Home = lazy(() => import('../pages/Home'));
const ProjectBrief = lazy(() => import('../pages/ProjectBrief'));
const VerifyEmail = lazy(() => import('../pages/VerifyEmail'));

const PublicApp = () => (
  <MotionConfig reducedMotion="user">
    <BrowserRouter>
      <ClientAuthProvider>
        <ProfileProvider>
          <Suspense fallback={<Loader label="Loading page..." fullScreen />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/start-project" element={<ProjectBrief />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ProfileProvider>
      </ClientAuthProvider>
    </BrowserRouter>
  </MotionConfig>
);

export default PublicApp;
