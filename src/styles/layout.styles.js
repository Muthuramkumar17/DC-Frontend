/**
 * @file layout.styles.js
 * @description Sidebar, topbar, and shell layout.
 */
import { styled } from "@mui/material/styles";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Drawer from "@mui/material/Drawer";
import ListItemButton from "@mui/material/ListItemButton";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";

export const Shell = styled(Box)({
  display: "flex",
  minHeight: "100vh",
});

export const NavDrawer = styled(Drawer, {
  shouldForwardProp: (prop) => prop !== "isCollapsed",
})(({ theme, isCollapsed }) => ({
  width: isCollapsed ? theme.shape.sidebarCollapsed : theme.shape.sidebarWidth,
  flexShrink: 0,
  "& .MuiDrawer-paperAnchorDockedLeft": {
    width: isCollapsed ? theme.shape.sidebarCollapsed : theme.shape.sidebarWidth,
  },
  "& .MuiDrawer-paper": {
    width: isCollapsed ? theme.shape.sidebarCollapsed : theme.shape.sidebarWidth,
    backgroundColor: theme.palette.background.paper,
    color: theme.palette.text.primary,
    borderRight: `1px solid ${theme.palette.divider}`,
    transition: `width ${theme.shape.transitionMs} ease`,
    overflowX: "hidden",
  },
  [theme.breakpoints.down("md")]: {
    width: theme.shape.sidebarWidth,
    "& .MuiDrawer-paper": {
      width: theme.shape.sidebarWidth,
    },
  },
}));

export const BrandRow = styled(Stack)(({ theme }) => ({
  flexDirection: "row",
  alignItems: "center",
  gap: theme.spacing(1.5),
  padding: theme.spacing(2.5, 2),
}));

export const BrandMark = styled(Box)(({ theme }) => ({
  width: 42,
  height: 42,
  borderRadius: theme.shape.borderRadiusMd,
  backgroundImage: theme.palette.gradients.brand,
  flexShrink: 0,
}));

export const SectionCaption = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2, 2, 0.5),
  fontFamily: "'Poppins', sans-serif",
  fontSize: "0.68rem",
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  color: theme.palette.text.secondary,
  fontWeight: 600,
}));

export const NavButton = styled(ListItemButton, {
  shouldForwardProp: (prop) => prop !== "isActive",
})(({ theme, isActive }) => ({
  margin: theme.spacing(0.25, 1),
  borderRadius: theme.shape.borderRadiusMd,
  fontFamily: "'Poppins', sans-serif",
  fontWeight: 500,
  fontSize: "0.875rem",
  color: isActive ? theme.palette.primary.dark : theme.palette.text.secondary,
  backgroundColor: isActive ? "rgba(0, 150, 136, 0.08)" : "transparent",
  position: "relative",
  "&::before": {
    content: '""',
    position: "absolute",
    left: 0,
    top: "20%",
    bottom: "20%",
    width: 3,
    borderRadius: "0 3px 3px 0",
    backgroundColor: isActive ? theme.palette.secondary.main : "transparent",
    transition: "background-color 150ms ease",
  },
  "&:hover": {
    backgroundColor: isActive ? "rgba(0, 150, 136, 0.12)" : "rgba(0, 150, 136, 0.04)",
  },
  "&:focus-visible": {
    outline: `2px solid ${theme.palette.primary.main}`,
    outlineOffset: 1,
  },
  "& .MuiListItemIcon-root": {
    minWidth: 40,
    color: isActive ? theme.palette.primary.dark : theme.palette.text.secondary,
    justifyContent: "center",
  },
}));

export const Main = styled(Box)(({ theme }) => ({
  flex: 1,
  display: "flex",
  flexDirection: "column",
  minWidth: 0,
  backgroundColor: theme.palette.background.default,
}));

export const TopBar = styled(AppBar)(({ theme }) => ({
  position: "sticky",
  backgroundColor: theme.palette.background.paper,
  color: theme.palette.text.primary,
  boxShadow: theme.palette.shadows.card,
}));

export const TopToolbar = styled(Toolbar)(({ theme }) => ({
  minHeight: theme.shape.topbarHeight,
  gap: theme.spacing(1.5),
  justifyContent: "space-between",
}));

export const Content = styled(Box)(({ theme }) => ({
  maxWidth: 1480,
  width: "100%",
  margin: "0 auto",
  boxSizing: "border-box",
  padding: theme.spacing(4),
  [theme.breakpoints.down("lg")]: { padding: theme.spacing(3) },
  [theme.breakpoints.down("md")]: {
    padding: theme.spacing(2),
    paddingTop: theme.spacing(8),
  },
}));
