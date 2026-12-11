import PermissionRoute from "./PermissionRoute.jsx";

export default function RoleRoute({ module, action = "READ", children }) {
  return (
    <PermissionRoute module={module} action={action}>
      {children}
    </PermissionRoute>
  );
}
