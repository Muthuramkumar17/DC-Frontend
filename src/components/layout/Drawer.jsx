/**
 * @file Drawer.jsx
 * @description Generic enterprise slide-out Drawer container for forms and detail views.
 */
import Drawer from "@mui/material/Drawer";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Close from "@mui/icons-material/Close";

export const AppDrawer = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  width = 460,
  anchor = "right",
  actions,
}) => {
  return (
    <Drawer anchor={anchor} open={open} onClose={onClose}>
      <Box
        sx={{
          width: { xs: "100vw", sm: width },
          maxWidth: "100vw",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          bgcolor: "background.paper",
        }}
      >
        {/* Header */}
        <Box sx={{ px: 3, py: 2, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <Box>
            {title && (
              <Typography variant="h6" fontWeight={700} color="text.primary">
                {title}
              </Typography>
            )}
            {subtitle && (
              <Typography variant="caption" color="text.secondary">
                {subtitle}
              </Typography>
            )}
          </Box>
          <IconButton onClick={onClose} size="small" aria-label="Close drawer">
            <Close />
          </IconButton>
        </Box>

        <Divider />

        {/* Content */}
        <Box sx={{ flex: 1, overflowY: "auto", p: 3 }}>
          {children}
        </Box>

        {/* Optional Actions Footer */}
        {actions && (
          <>
            <Divider />
            <Box sx={{ p: 2, px: 3, bgcolor: "background.default" }}>
              <Stack direction="row" spacing={1.5} justifyContent="flex-end">
                {actions}
              </Stack>
            </Box>
          </>
        )}
      </Box>
    </Drawer>
  );
};

export default AppDrawer;
