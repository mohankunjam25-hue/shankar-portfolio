import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from '../context/AuthContext';
import { ProfileProvider } from '../context/ProfileContext';
import ProtectedRoute from '../components/admin/ProtectedRoute';
import AdminLogin from '../pages/admin/AdminLogin';
import AdminLayout from '../layouts/AdminLayout';
import AdminDashboard from '../pages/admin/AdminDashboard';
import AdminProjects from '../pages/admin/AdminProjects';
import AdminServices from '../pages/admin/AdminServices';
import AdminProfile from '../pages/admin/AdminProfile';
import AdminInquiries from '../pages/admin/AdminInquiries';

const AdminApp = () => (
  <MotionConfig reducedMotion="user">
    <BrowserRouter>
      <AuthProvider>
        <ProfileProvider>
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
        </ProfileProvider>
      </AuthProvider>
    </BrowserRouter>
  </MotionConfig>
);

export default AdminApp;
