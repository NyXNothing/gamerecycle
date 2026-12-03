import { Navigate, useLocation } from "react-router-dom";
import PageLoader from "@/Components/Molecules/PageLoader";
import { useAuth } from "@/Contexts/AuthContext";

// Membungkus halaman yang butuh login.
//   <ProtectedRoute adminOnly>       -> hanya Admin
//   <ProtectedRoute requireStore>    -> hanya user yang sudah punya toko
const ProtectedRoute = ({ children, adminOnly = false, requireStore = false }) => {
  const { user, checking, isAdmin, hasStore } = useAuth();
  const location = useLocation();

  if (checking) return <PageLoader />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />;
  if (requireStore && !hasStore) return <Navigate to="/sell/open" replace />;

  return children;
};

export default ProtectedRoute;
