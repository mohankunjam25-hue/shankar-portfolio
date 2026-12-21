import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from '../context/AuthContext';
import { ClientAuthProvider } from '../context/ClientAuthContext';
import { ProfileProvider } from '../context/ProfileContext';
import ProtectedRoute from '../components/admin/ProtectedRoute';
import Loader from '../components/common/Loader';
import NotFound from '../pages/NotFound';

const Home = lazy(() => import('../pages/Home'));
const ProjectBrief = lazy(() => import('../pages/ProjectBrief'));
const VerifyEmail = lazy(() => import('../pages/VerifyEmail'));
const AdminLogin = lazy(() => import('../pages/admin/AdminLogin'));
const AdminLayout = lazy(() => import('../layouts/AdminLayout'));
const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard'));
const AdminProjects = lazy(() => import('../pages/admin/AdminProjects'));
const AdminServices = lazy(() => import('../pages/admin/AdminServices'));
const AdminProfile = lazy(() => import('../pages/admin/AdminProfile'));
const AdminInquiries = lazy(() => import('../pages/admin/AdminInquiries'));

const CombinedApp = () => (
  <MotionConfig reducedMotion="user">
    <BrowserRouter>
      <AuthProvider>
        <ClientAuthProvider>
          <ProfileProvider>
            <Suspense fallback={<Loader label="Loading page..." fullScreen />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/start-project" element={<ProjectBrief />} />
                <Route path="/verify-email" element={<VerifyEmail />} />
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin" element={<ProtectedRoute />}>
                  <Route element={<AdminLayout />}>
                    <Route index element={<AdminDashboard />} />
                    <Route path="projects" element={<AdminProjects />} />
                    <Route path="services" element={<AdminServices />} />
                    <Route path="profile" element={<AdminProfile />} />
                    <Route path="inquiries" element={<AdminInquiries />} />
                  </Route>
                </Route>
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </ProfileProvider>
        </ClientAuthProvider>
      </AuthProvider>
    </BrowserRouter>
  </MotionConfig>
);

export default CombinedApp;
