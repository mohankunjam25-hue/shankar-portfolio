import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { adminPath } from '../../utils/appMode';
import Loader from '../common/Loader';

const ProtectedRoute = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <Loader label="Verifying admin session..." fullScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to={adminPath('login')} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
