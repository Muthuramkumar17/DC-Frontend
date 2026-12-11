/**
 * @file Loader.jsx
 * @description Minimal indicator used while restoring the authenticated session.
 */
import CircularProgress from "@mui/material/CircularProgress";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import { useThemeMode } from "../../context/ThemeModeContext.jsx";

const jollyDarkLogo = "/Jollydark.png";
const jollyLightLogo = "/Jollylight.png";

/** Renders the themed loading page while authentication is being restored. */
export const Loader = () => {
  const theme = useTheme();
  const { isDark } = useThemeMode();
  return (
    <Box
      role="status"
      aria-label="Loading application"
      sx={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        p: { xs: 2, sm: 3 },
        bgcolor: "background.default",
        backgroundImage: theme.palette.gradients.nav,
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: "min(100%, 420px)",
          p: { xs: 3, sm: 4 },
          border: 1,
          borderColor: "divider",
          borderRadius: "20px",
          bgcolor: "background.paper",
          boxShadow: theme.palette.shadows.raised,
        }}
      >
        <Stack alignItems="center" spacing={2}>
          <Box
            component="img"
            src={isDark ? jollyDarkLogo : jollyLightLogo}
            alt="Jolly Home Needs"
            sx={{ width: { xs: 150, sm: 178 }, height: 54, objectFit: "contain" }}
          />
          <Box sx={{ position: "relative", display: "grid", placeItems: "center" }}>
            <CircularProgress size={42} thickness={3.5} aria-hidden="true" />
            <Box sx={{ position: "absolute", width: 8, height: 8, borderRadius: "50%", bgcolor: "primary.main" }} />
          </Box>
          <Stack spacing={0.5} alignItems="center" textAlign="center">
            <Typography variant="h6">Preparing your workspace</Typography>
            <Typography variant="body2" color="text.secondary">Restoring your secure session…</Typography>
          </Stack>
        </Stack>
      </Paper>
    </Box>
  );
};

export default Loader;
