import { Routes, Route, Navigate } from "react-router-dom";
import { ROUTES } from "./constants/routes.js";
import ProtectedRoute, { HomeRedirect } from "./components/layout/ProtectedRoute.jsx";
import AppLayout from "./components/layout/AppLayout.jsx";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Order from "./pages/Order.jsx";
import Invoices from "./pages/Invoices.jsx";
import Reports from "./pages/Reports.jsx";
import Visits from "./pages/Visits.jsx";
import Customers from "./pages/Customers.jsx";
import Technicians from "./pages/Technicians.jsx";
import Users from "./pages/Users.jsx";
import Audit from "./pages/Audit.jsx";
import Masters from "./components/masters/Masters.jsx";
import ProductVariants from "./pages/ProductVariants.jsx";
import RolePermissions from "./pages/RolePermissions.jsx";
import PermissionRoute from "./components/layout/PermissionRoute.jsx";
import RoleRoute from "./components/layout/RoleRoute.jsx";
import { PERMISSION, PERMISSION_MODULE, USER_ROLE } from "./constants/permissions.js";

const App = () => (
  <>
    <Routes>
      <Route path={ROUTES.LOGIN} element={<Login />} />
      <Route path={ROUTES.ADMIN_LOGIN} element={<Login />} />
      <Route path={ROUTES.STAFF_LOGIN} element={<Login />} />
      <Route path={ROUTES.TECHNICIAN_LOGIN} element={<Login />} />

      {/* Role-specific dashboards */}
      <Route path={ROUTES.ADMIN_DASHBOARD} element={<RoleRoute allowedRoles={[USER_ROLE.ADMIN]}><AppLayout><PermissionRoute module={PERMISSION_MODULE.DASHBOARD}><Dashboard /></PermissionRoute></AppLayout></RoleRoute>} />
      <Route path={ROUTES.STAFF_DASHBOARD} element={<RoleRoute allowedRoles={[USER_ROLE.TELECALLER]}><AppLayout><PermissionRoute module={PERMISSION_MODULE.DASHBOARD}><Dashboard /></PermissionRoute></AppLayout></RoleRoute>} />

      {/* Admin specific shortcuts */}
      <Route path={ROUTES.ADMIN_ORDERS} element={<RoleRoute allowedRoles={[USER_ROLE.ADMIN]}><AppLayout><PermissionRoute module={PERMISSION_MODULE.ORDERS}><Order /></PermissionRoute></AppLayout></RoleRoute>} />
      <Route path={ROUTES.ADMIN_ORDER_NEW} element={<RoleRoute allowedRoles={[USER_ROLE.ADMIN]}><AppLayout><PermissionRoute module={PERMISSION_MODULE.ORDERS} action={PERMISSION.WRITE}><Order /></PermissionRoute></AppLayout></RoleRoute>} />
      <Route path={ROUTES.ADMIN_ORDER_CALENDAR} element={<RoleRoute allowedRoles={[USER_ROLE.ADMIN]}><AppLayout><PermissionRoute module={PERMISSION_MODULE.ORDERS}><Order /></PermissionRoute></AppLayout></RoleRoute>} />
      <Route path={ROUTES.ADMIN_ORDER_SETTINGS} element={<RoleRoute allowedRoles={[USER_ROLE.ADMIN]}><AppLayout><PermissionRoute module={PERMISSION_MODULE.ORDERS}><Order /></PermissionRoute></AppLayout></RoleRoute>} />
      <Route path={ROUTES.ADMIN_VISITS} element={<Navigate replace to={ROUTES.ADMIN_ORDERS} />} />
      <Route path={ROUTES.ADMIN_CALENDAR} element={<RoleRoute allowedRoles={[USER_ROLE.ADMIN]}><AppLayout><PermissionRoute module={PERMISSION_MODULE.CALENDAR}><Order /></PermissionRoute></AppLayout></RoleRoute>} />
      <Route path={ROUTES.ADMIN_CUSTOMERS} element={<RoleRoute allowedRoles={[USER_ROLE.ADMIN]}><AppLayout><PermissionRoute module={PERMISSION_MODULE.CUSTOMERS}><Customers /></PermissionRoute></AppLayout></RoleRoute>} />
      <Route path={ROUTES.ADMIN_TECHNICIANS} element={<RoleRoute allowedRoles={[USER_ROLE.ADMIN]}><AppLayout><PermissionRoute module={PERMISSION_MODULE.TECHNICIANS}><Technicians /></PermissionRoute></AppLayout></RoleRoute>} />
      <Route path={ROUTES.ADMIN_USERS} element={<RoleRoute allowedRoles={[USER_ROLE.ADMIN]}><AppLayout><PermissionRoute module={PERMISSION_MODULE.USERS}><Users /></PermissionRoute></AppLayout></RoleRoute>} />
      <Route path={ROUTES.ADMIN_ROLES} element={<RoleRoute allowedRoles={[USER_ROLE.ADMIN]}><AppLayout><PermissionRoute module={PERMISSION_MODULE.ROLES}><RolePermissions /></PermissionRoute></AppLayout></RoleRoute>} />
      <Route path={ROUTES.ADMIN_AUDIT} element={<RoleRoute allowedRoles={[USER_ROLE.ADMIN]}><AppLayout><PermissionRoute module={PERMISSION_MODULE.AUDIT_LOGS}><Audit /></PermissionRoute></AppLayout></RoleRoute>} />

      {/* Staff specific shortcuts */}
      <Route path={ROUTES.STAFF_ORDERS} element={<RoleRoute allowedRoles={[USER_ROLE.TELECALLER]}><AppLayout><PermissionRoute module={PERMISSION_MODULE.ORDERS}><Order /></PermissionRoute></AppLayout></RoleRoute>} />
      <Route path={ROUTES.STAFF_ORDER_NEW} element={<RoleRoute allowedRoles={[USER_ROLE.TELECALLER]}><AppLayout><PermissionRoute module={PERMISSION_MODULE.ORDERS} action={PERMISSION.WRITE}><Order /></PermissionRoute></AppLayout></RoleRoute>} />
      <Route path={ROUTES.STAFF_ORDER_CALENDAR} element={<RoleRoute allowedRoles={[USER_ROLE.TELECALLER]}><AppLayout><PermissionRoute module={PERMISSION_MODULE.ORDERS}><Order /></PermissionRoute></AppLayout></RoleRoute>} />
      <Route path={ROUTES.STAFF_ORDER_SETTINGS} element={<RoleRoute allowedRoles={[USER_ROLE.TELECALLER]}><AppLayout><PermissionRoute module={PERMISSION_MODULE.ORDERS}><Order /></PermissionRoute></AppLayout></RoleRoute>} />
      <Route path={ROUTES.STAFF_CUSTOMERS} element={<RoleRoute allowedRoles={[USER_ROLE.TELECALLER]}><AppLayout><PermissionRoute module={PERMISSION_MODULE.CUSTOMERS}><Customers /></PermissionRoute></AppLayout></RoleRoute>} />
      <Route path={ROUTES.STAFF_CALENDAR} element={<RoleRoute allowedRoles={[USER_ROLE.TELECALLER]}><AppLayout><PermissionRoute module={PERMISSION_MODULE.CALENDAR}><Order /></PermissionRoute></AppLayout></RoleRoute>} />

      {/* Standard authenticated routes */}
      <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route index element={<HomeRedirect />} />
        <Route path={ROUTES.DASHBOARD} element={<PermissionRoute module={PERMISSION_MODULE.DASHBOARD}><Dashboard /></PermissionRoute>} />
        <Route path="/roles/permissions" element={<PermissionRoute module={PERMISSION_MODULE.ROLES}><RolePermissions /></PermissionRoute>} />
        <Route path={ROUTES.ORDERS} element={<PermissionRoute module={PERMISSION_MODULE.ORDERS}><Order /></PermissionRoute>} />
        <Route path={ROUTES.ORDER_NEW} element={<PermissionRoute module={PERMISSION_MODULE.ORDERS} action={PERMISSION.WRITE}><Order /></PermissionRoute>} />
        <Route path={ROUTES.ORDER_CALENDAR} element={<PermissionRoute module={PERMISSION_MODULE.ORDERS}><Order /></PermissionRoute>} />
        <Route path={ROUTES.ORDER_SETTINGS} element={<PermissionRoute module={PERMISSION_MODULE.ORDERS}><Order /></PermissionRoute>} />
        <Route path={ROUTES.BOOKING_CALENDAR} element={<PermissionRoute module={PERMISSION_MODULE.CALENDAR}><Order /></PermissionRoute>} />
        <Route path={ROUTES.INVOICES} element={<PermissionRoute module={PERMISSION_MODULE.INVOICES}><Invoices /></PermissionRoute>} />
        <Route path={ROUTES.REPORTS} element={<PermissionRoute module={PERMISSION_MODULE.DASHBOARD}><Reports /></PermissionRoute>} />
        <Route path={ROUTES.VISITS} element={<PermissionRoute module={PERMISSION_MODULE.VISITS}><Visits /></PermissionRoute>} />
        <Route path={ROUTES.CUSTOMERS} element={<PermissionRoute module={PERMISSION_MODULE.CUSTOMERS}><Customers /></PermissionRoute>} />
        <Route path={ROUTES.TECHNICIANS} element={<PermissionRoute module={PERMISSION_MODULE.TECHNICIANS}><Technicians /></PermissionRoute>} />
        <Route path={ROUTES.USERS} element={<PermissionRoute module={PERMISSION_MODULE.USERS}><Users /></PermissionRoute>} />
        <Route path={ROUTES.AUDIT} element={<PermissionRoute module={PERMISSION_MODULE.AUDIT_LOGS}><Audit /></PermissionRoute>} />
        <Route path={ROUTES.MASTER} element={<PermissionRoute module={PERMISSION_MODULE.MASTERS}><Masters /></PermissionRoute>} />
        <Route path={ROUTES.PRODUCT_VARIANTS} element={<PermissionRoute module={PERMISSION_MODULE.PRODUCT_VARIANTS}><ProductVariants /></PermissionRoute>} />
      </Route>

      <Route path="/" element={<Navigate to={ROUTES.LOGIN} replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </>
);

export default App;
