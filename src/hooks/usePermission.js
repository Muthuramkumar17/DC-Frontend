/**
 * @file usePermission.js
 * @description Role flags from the authenticated user.
 */
import { useAuth } from "../context/AuthContext.jsx";
import { PERMISSION } from "../constants/permissions.js";

const permissionFor = (permissions, module) => {
  const modulePermission = permissions?.[module];
  return modulePermission && typeof modulePermission === "object"
    ? modulePermission
    : {};
};

/** Exposes access checks backed by the authenticated user's database role. */
export const usePermission = () => {
  const { user } = useAuth();
  const permissions = user?.roleId?.permissions || {};
  const can = (module, action) => {
    const modulePermission = permissionFor(permissions, module);
    if (action === PERMISSION.READ) return modulePermission.canView === true;
    if (action === PERMISSION.WRITE) return modulePermission.canCreate === true || modulePermission.canUpdate === true;
    if (action === PERMISSION.CREATE) return modulePermission.canCreate === true;
    if (action === PERMISSION.UPDATE) return modulePermission.canUpdate === true;
    if (action === PERMISSION.DELETE) return modulePermission.canDelete === true;
    return false;
  };
  return {
    canRead: (module) => can(module, PERMISSION.READ),
    canWrite: (module) => can(module, PERMISSION.WRITE),
    canCreate: (module) => permissionFor(permissions, module).canCreate === true,
    canUpdate: (module) => permissionFor(permissions, module).canUpdate === true,
    canDelete: (module) => permissionFor(permissions, module).canDelete === true,
    can,
    permissions,
  };
};

export default usePermission;
