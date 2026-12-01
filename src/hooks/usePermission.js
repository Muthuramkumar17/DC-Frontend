/**
 * @file usePermission.js
 * @description Role flags from the authenticated user.
 */
import { useAuth } from "../context/AuthContext.jsx";
import { APP } from "../constants/Content.js";
import { PERMISSION } from "../constants/permissions.js";

/** Exposes canRead / canWrite / canDelete and technician landing. */
export const usePermission = () => {
  const { user } = useAuth();
  const role = user?.roleId || {};
  const roleName = role.roleName || "";
  const can = (module, action) => {
    if (action === PERMISSION.READ) return role.canView === true;
    if (action === PERMISSION.WRITE) return role.canCreate === true || role.canUpdate === true;
    if (action === PERMISSION.DELETE) return role.canDelete === true;
    return false;
  };
  return {
    canRead: (module) => can(module, PERMISSION.READ),
    canWrite: (module) => can(module, PERMISSION.WRITE),
    canDelete: (module) => can(module, PERMISSION.DELETE),
    can,
    isTechnician: roleName === APP.TECHNICIAN_ROLE_NAME,
    canSeeCatalog: ![APP.TECHNICIAN_ROLE_NAME, "User"].includes(roleName),
    roleName,
  };
};

export default usePermission;
