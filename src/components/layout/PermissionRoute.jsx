import { Navigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useAuth } from "../../context/AuthContext.jsx";
import { usePermission } from "../../hooks/usePermission.js";
import Loader from "../common/Loader.jsx";

export default function PermissionRoute({ module, action = "READ", children }) {
  const { isReady, isAuthenticated } = useAuth();
  const { can } = usePermission();
  if (!isReady) return <Loader />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return can(module, action) ? children : (
    <Box role="alert" sx={{ p: 4 }}>
      <Typography variant="h6" component="h2">Access denied</Typography>
      <Typography>You do not have permission to access this module.</Typography>
    </Box>
  );
}
