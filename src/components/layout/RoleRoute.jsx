import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { getRoleHomeRoute, getRoleLoginRoute } from "../../constants/routes.js";
import Loader from "../common/Loader.jsx";
import { FEATURE_FLAGS } from "../../constants/Content.js";

const isDisabledFeaturePath = (pathname) => (
  (!FEATURE_FLAGS.subscriptions && (pathname.includes("subscription") || pathname.includes("recurring-service"))) ||
  (!FEATURE_FLAGS.oneTimeServices && pathname.includes("one-time-service"))
);

export default function RoleRoute({ allowedRoles, children }) {
  const { isReady, isAuthenticated, role } = useAuth();
  const location = useLocation();
  if (!isReady) return <Loader />;
  if (!isAuthenticated) return <Navigate to={getRoleLoginRoute(allowedRoles?.[0])} state={{ from: location }} replace />;
  if (isDisabledFeaturePath(location.pathname)) return <Navigate to={getRoleHomeRoute(role?.roleName)} replace />;
  if (!allowedRoles.includes(role?.roleName) || role?.isActive === false) return <Navigate to={getRoleHomeRoute(role?.roleName)} replace />;
  return children;
}
