import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

/** Hides a page from roles that lack the permission (the API enforces it too). */
export default function RequirePermission({ permission, children }) {
  const { can } = useAuth();
  return can(permission) ? children : <Navigate to="/admin" replace />;
}
