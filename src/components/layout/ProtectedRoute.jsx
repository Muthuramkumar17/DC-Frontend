/**
 * @file ProtectedRoute.jsx
 * @description Blocks unauthenticated users and waits for session restore.
 */
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { usePermission } from "../../hooks/usePermission.js";
import { useLocation } from "react-router-dom";
import { ROUTES } from "../../constants/routes.js";
import { getRoleHomeRoute } from "../../constants/routes.js";
import Loader from "../common/Loader.jsx";
import { FEATURE_FLAGS } from "../../constants/Content.js";

const isDisabledFeaturePath = (pathname) => (
  (!FEATURE_FLAGS.subscriptions && (pathname.includes("subscription") || pathname.includes("recurring-service"))) ||
  (!FEATURE_FLAGS.oneTimeServices && pathname.includes("one-time-service"))
);

/** Renders children only when a session exists. */
export const ProtectedRoute = ({ children }) => {
  const { isReady, isAuthenticated, role } = useAuth();
  const { isTechnician, canSeeCatalog } = usePermission();
  const location = useLocation();
  if (!isReady) return <Loader />;
  if (!isAuthenticated) return <Navigate to={ROUTES.LOGIN} replace />;
  if (isDisabledFeaturePath(location.pathname)) return <Navigate to={getRoleHomeRoute(role?.roleName)} replace />;
  const legacyPaths = [ROUTES.DASHBOARD, ROUTES.ORDERS, ROUTES.ORDER_NEW, ROUTES.SUBSCRIPTIONS, ROUTES.SUBSCRIPTION_NEW, ROUTES.VISITS, ROUTES.BOOKING_CALENDAR, ROUTES.MY_VISITS, ROUTES.CUSTOMERS, ROUTES.TECHNICIANS, ROUTES.USERS, ROUTES.AUDIT];
  if (legacyPaths.includes(location.pathname)) {
    const prefix = role?.roleName === "Admin" ? "/admin" : role?.roleName === "Telecaller" ? "/staff" : role?.roleName === "Technician" ? "/technician" : role?.roleName === "Customer" ? "/account" : null;
    if (role?.roleName === "Technician") return <Navigate to={getRoleHomeRoute(role.roleName)} replace />;
    if (prefix) return <Navigate to={role?.roleName === "Admin" && location.pathname === ROUTES.DASHBOARD ? ROUTES.ADMIN_DASHBOARD : role?.roleName === "Telecaller" && location.pathname === ROUTES.DASHBOARD ? ROUTES.STAFF_DASHBOARD : `${prefix}${location.pathname}`} replace />;
  }
  if (location.pathname.startsWith("/catalog") && !canSeeCatalog) return <Navigate to={isTechnician ? ROUTES.MY_VISITS : ROUTES.DASHBOARD} replace />;
  if (isTechnician && location.pathname !== ROUTES.MY_VISITS) return <Navigate to={ROUTES.MY_VISITS} replace />;
  return children;
};

/** Sends technicians to My Visits and everyone else to the dashboard. */
export const HomeRedirect = () => {
  const { role } = useAuth();
  return <Navigate to={getRoleHomeRoute(role?.roleName)} replace />;
};

export default ProtectedRoute;
