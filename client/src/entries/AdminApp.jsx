import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from '../context/AuthContext';
import { ProfileProvider } from '../context/ProfileContext';
import ProtectedRoute from '../components/admin/ProtectedRoute';
import Loader from '../components/common/Loader';

const AdminLogin = lazy(() => import('../pages/admin/AdminLogin'));
const AdminLayout = lazy(() => import('../layouts/AdminLayout'));
const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard'));
const AdminProjects = lazy(() => import('../pages/admin/AdminProjects'));
const AdminServices = lazy(() => import('../pages/admin/AdminServices'));
const AdminProfile = lazy(() => import('../pages/admin/AdminProfile'));
const AdminInquiries = lazy(() => import('../pages/admin/AdminInquiries'));

const AdminApp = () => (
  <MotionConfig reducedMotion="user">
    <BrowserRouter>
      <AuthProvider>
        <ProfileProvider>
          <Suspense fallback={<Loader label="Loading console..." fullScreen />}>
            <Routes>
              <Route path="/login" element={<AdminLogin />} />
              <Route path="/" element={<ProtectedRoute />}>
                <Route element={<AdminLayout />}>
                  <Route index element={<AdminDashboard />} />
                  <Route path="projects" element={<AdminProjects />} />
                  <Route path="services" element={<AdminServices />} />
                  <Route path="profile" element={<AdminProfile />} />
                  <Route path="inquiries" element={<AdminInquiries />} />
                </Route>
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </ProfileProvider>
      </AuthProvider>
    </BrowserRouter>
  </MotionConfig>
);

export default AdminApp;
