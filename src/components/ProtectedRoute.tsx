import { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { isTokenExpired, triggerSessionExpired } from "@/lib/axios";

interface Props {
  children: React.ReactNode;
}

const ProtectedRoute: React.FC<Props> = ({ children }) => {
  const token = localStorage.getItem("token");
  const expired = !!token && isTokenExpired(token);

  useEffect(() => {
    if (expired) {
      triggerSessionExpired();
    }
  }, [expired]);

  if (!token || expired) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
