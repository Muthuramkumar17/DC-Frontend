/**
 * @file AppLayout.jsx
 * @description Modern Sidebar with streamlined navigation, theme toggle,
 * and user profile in the sidebar footer. Completely eliminates the cluttered top header.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import List from "@mui/material/List";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Collapse from "@mui/material/Collapse";
import Tooltip from "@mui/material/Tooltip";
import Stack from "@mui/material/Stack";
import Box from "@mui/material/Box";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme, alpha } from "@mui/material/styles";
import MenuIcon from "@mui/icons-material/Menu";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import ExpandLess from "@mui/icons-material/ExpandLess";
import ExpandMore from "@mui/icons-material/ExpandMore";
import Close from "@mui/icons-material/Close";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";
import LogoutRounded from "@mui/icons-material/LogoutRounded";
import Avatar from "@mui/material/Avatar";
import Divider from "@mui/material/Divider";
import DashboardOutlined from "@mui/icons-material/DashboardOutlined";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import EventNoteOutlined from "@mui/icons-material/EventNoteOutlined";
import PersonOutlineOutlined from "@mui/icons-material/PersonOutlineOutlined";
import TuneOutlined from "@mui/icons-material/TuneOutlined";
import BottomNavigation from "@mui/material/BottomNavigation";
import BottomNavigationAction from "@mui/material/BottomNavigationAction";
import jollyLogo from "../../assets/logo/Jollydark.png";
import { APP, COMMON } from "../../constants/Content.js";
import { USER_ROLE } from "../../constants/permissions.js";
import { ROUTES } from "../../constants/routes.js";
import { NAVIGATION } from "../../constants/navigation.js";
import { resolveIcon } from "../../constants/iconMap.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useThemeMode } from "../../context/ThemeModeContext.jsx";
import { usePermission } from "../../hooks/usePermission.js";
import {
  Shell,
  NavDrawer,
  BrandRow,
  SectionCaption,
  NavButton,
  Main,
  Content,
} from "../../theme/styles/layout.styles.js";

const itemModule = (item) => item.module || ({
  dashboard: "DASHBOARD",
  customers: "CUSTOMERS",
  orders: "ORDERS",
  "orders-list": "ORDERS",
  "order-new": "ORDERS",
  "order-settings": "ORDERS",
  subscriptions: "SUBSCRIPTIONS",
  visits: "VISITS",
  "booking-calendar": "CALENDAR",
  "order-calendar": "ORDERS",
  "technician-calendar": "TECHNICIANS",
  "my-visits": "VISITS",
  technicians: "TECHNICIANS",
  users: "USERS",
  "role-permissions": "ROLES",
  audit: "AUDIT_LOGS",
  invoices: "INVOICES",
  reports: "DASHBOARD",
  account: "CUSTOMERS",
}[item.id] || "MASTERS");

/** Filters nav items by read permission and technician-only flags. */
const visibleNavigation = (canRead, isTechnician, canSeeCatalog, roleName) =>
  NAVIGATION
    .filter((group) => {
      if (group.allowedRoles && !group.allowedRoles.includes(roleName)) return false;
      return true;
    })
    .map((group) => ({
      ...group,
      items: group.items
        .map((item) => ({
          ...item,
          children: item.children?.filter((child) => {
            if (roleName === USER_ROLE.TELECALLER && child.id === "order-settings") return false;
            return canRead(itemModule(child));
          }),
        }))
        .filter((item) => {
          if (roleName === USER_ROLE.TELECALLER && ["users", "role-permissions", "audit", "technicians"].includes(item.id)) return false;
          if (group.group === "CATALOG & CONFIGURATION" && roleName !== USER_ROLE.ADMIN) return false;
          if (!canRead(itemModule(item))) return false;
          return !item.children || item.children.length > 0;
        }),
    }))
    .filter((group) => group.items.length);

/** Sidebar groups plus the collapsing drawer & modern sidebar footer. */
const SideNav = ({
  isCollapsed,
  isMobile,
  isOpen,
  onClose,
  onToggle,
  onAccount,
  path,
  user,
  roleName,
  isDark,
  toggleMode,
}) => {
  const navigate = useNavigate();
  const { canRead, isTechnician, canSeeCatalog } = usePermission();
  const groups = useMemo(() => visibleNavigation(canRead, isTechnician, canSeeCatalog, roleName), [canRead, isTechnician, canSeeCatalog, roleName]);
  const [expandedGroups, setExpandedGroups] = useState({});
  const navigationListRef = useRef(null);

  useEffect(() => {
    const navigationList = navigationListRef.current;
    const activeItem = navigationList?.querySelector('[data-active-navigation-item="true"]');
    if (!navigationList || !activeItem) return;

    const navigationBounds = navigationList.getBoundingClientRect();
    const activeBounds = activeItem.getBoundingClientRect();

    if (activeBounds.top < navigationBounds.top) {
      navigationList.scrollTop -= navigationBounds.top - activeBounds.top;
    } else if (activeBounds.bottom > navigationBounds.bottom) {
      navigationList.scrollTop += activeBounds.bottom - navigationBounds.bottom;
    }
  }, [path]);

  const renderItem = (item) => {
    const children = item.children || [];
    let itemPath = item.path;
    if (item.id === "booking-calendar") {
      itemPath = ({
        [USER_ROLE.ADMIN]: ROUTES.ADMIN_CALENDAR,
        [USER_ROLE.TELECALLER]: ROUTES.STAFF_CALENDAR,
        [USER_ROLE.TECHNICIAN]: ROUTES.TECHNICIAN_CALENDAR,
      }[roleName] || item.path);
    } else if (roleName === USER_ROLE.ADMIN) {
      if (item.id === "dashboard") itemPath = ROUTES.ADMIN_DASHBOARD;
      else if (item.id === "customers") itemPath = ROUTES.ADMIN_CUSTOMERS;
      else if (item.id === "technicians") itemPath = ROUTES.ADMIN_TECHNICIANS;
      else if (item.id === "users") itemPath = ROUTES.ADMIN_USERS;
      else if (item.id === "role-permissions") itemPath = ROUTES.ADMIN_ROLES;
      else if (item.id === "audit") itemPath = ROUTES.ADMIN_AUDIT;
      else if (item.id === "orders-list") itemPath = ROUTES.ADMIN_ORDERS;
      else if (item.id === "order-new") itemPath = ROUTES.ADMIN_ORDER_NEW;
      else if (item.id === "order-calendar") itemPath = ROUTES.ADMIN_ORDER_CALENDAR;
      else if (item.id === "order-settings") itemPath = ROUTES.ADMIN_ORDER_SETTINGS;
    } else if (roleName === USER_ROLE.TELECALLER) {
      if (item.id === "orders-list") itemPath = ROUTES.STAFF_ORDERS;
      else if (item.id === "order-new") itemPath = ROUTES.STAFF_ORDER_NEW;
      else if (item.id === "order-calendar") itemPath = ROUTES.STAFF_ORDER_CALENDAR;
      else if (item.id === "order-settings") itemPath = ROUTES.STAFF_ORDER_SETTINGS;
    }
    const active = Boolean(
      itemPath &&
        (path === itemPath || (
          item.id !== "orders-list" && path.startsWith(`${itemPath}/`)
        ))
    );
    const hasActiveChild = children.some((child) =>
      child.path && (path === child.path || path.startsWith(`${child.path}/`))
    );
    const expanded = expandedGroups[item.id] ?? (item.defaultExpanded || hasActiveChild);
    const Icon = resolveIcon(item.iconKey);

    return (
      <Box key={item.id}>
        <Box sx={{ display: "flex", alignItems: "center", mx: 1.5, my: 0.25 }}>
          <Tooltip title={isCollapsed ? item.label : ""} placement="right">
            <NavButton
              component={children.length ? "div" : "button"}
              isActive={active || hasActiveChild}
              data-active-navigation-item={active ? "true" : undefined}
              disableRipple
              disableTouchRipple
              sx={{
                flex: 1,
                minWidth: 0,
                width: "auto",
                mx: 0,
                my: 0,
                ...(isCollapsed ? { px: 0, justifyContent: "center" } : {}),
              }}
              onClick={children.length ? undefined : (event) => {
                if (item.id === "account") {
                  onAccount(event);
                } else {
                  navigate(itemPath);
                }
                if (isMobile) onClose();
              }}
            >
              <ListItemIcon>
                <Icon htmlColor="currentColor" />
              </ListItemIcon>
              {isCollapsed ? null : (
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{ variant: "body2", noWrap: true, sx: { fontSize: "0.875rem" } }}
                />
              )}
            </NavButton>
          </Tooltip>
          {children.length > 0 && !isCollapsed ? (
            <IconButton
              aria-label={`${expanded ? "Collapse" : "Expand"} ${item.label}`}
              aria-expanded={expanded}
              size="small"
              onClick={() => setExpandedGroups((current) => ({
                ...current,
                [item.id]: !(current[item.id] ?? hasActiveChild),
              }))}
              sx={{ ml: 0.25, color: "text.secondary", flexShrink: 0 }}
            >
              {expanded ? <ExpandLess /> : <ExpandMore />}
            </IconButton>
          ) : null}
        </Box>
        {children.length ? (
          <Collapse in={expanded} timeout="auto" unmountOnExit>
            <List disablePadding>{children.map((child) => renderItem(child))}</List>
          </Collapse>
        ) : null}
      </Box>
    );
  };

  const body = (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {/* Brand Header */}
      <BrandRow
        sx={
          isCollapsed && !isMobile
            ? { minHeight: 64, px: 1, justifyContent: "center" }
            : { minHeight: 64, px: 2 }
        }
      >
        {!isCollapsed || isMobile ? (
          <Box
            component="img"
            src={jollyLogo}
            alt="Jolly Home Needs"
            sx={{
              width: 155,
              height: 48,
              objectFit: "contain",
              objectPosition: "left center",
              filter: (t) => (t.palette.mode === "dark" ? "brightness(0) invert(1)" : "none"),
            }}
          />
        ) : null}
        {!isMobile ? (
          <IconButton
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={onToggle}
            disableRipple
            size="small"
            sx={{
              color: "text.secondary",
              ml: isCollapsed ? 0 : "auto",
              borderRadius: "8px",
              "&:hover": { bgcolor: "action.hover" },
            }}
          >
            {isCollapsed ? <ChevronRight fontSize="small" /> : <ChevronLeft fontSize="small" />}
          </IconButton>
        ) : null}
        {isMobile ? (
          <IconButton
            aria-label="Close navigation"
            onClick={onClose}
            disableRipple
            size="small"
            sx={{ color: "text.secondary", ml: "auto" }}
          >
            <Close fontSize="small" />
          </IconButton>
        ) : null}
      </BrandRow>

      {/* Nav List items */}
      <Box ref={navigationListRef} sx={{ flex: 1, overflowY: "auto", py: 1 }}>
        {groups.map((group) => (
          <List key={group.group} disablePadding sx={{ mb: 1 }}>
            {isCollapsed ? null : <SectionCaption sx={{ pt: 1.5, pb: 0.5, px: 2.25 }}>{group.group}</SectionCaption>}
            {group.items.map((item) => renderItem(item))}
          </List>
        ))}
      </Box>

      {/* Sidebar Footer: Profile, Role & Theme toggle */}
      <Box
        sx={{
          p: 1.5,
          borderTop: "1px solid",
          borderColor: (t) => t.palette.surface.navBorder,
          bgcolor: (t) => alpha(t.palette.background.paper, 0.5),
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent={isCollapsed ? "center" : "space-between"}
          spacing={1}
        >
          {/* User profile button */}
          <Box
            component="button"
            type="button"
            onClick={onAccount}
            sx={{
              all: "unset",
              boxSizing: "border-box",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 1.25,
              p: 0.75,
              borderRadius: "10px",
              minWidth: 0,
              flex: 1,
              transition: "background-color 140ms ease",
              "&:hover": { bgcolor: "action.hover" },
            }}
          >
            <Avatar
              sx={{
                width: 34,
                height: 34,
                fontSize: "0.8125rem",
                bgcolor: "primary.main",
                color: "primary.contrastText",
                backgroundImage: (t) => t.palette.gradients.brand,
                flexShrink: 0,
              }}
            >
              {(user?.fullName || user?.email || "U").slice(0, 2).toUpperCase()}
            </Avatar>

            {!isCollapsed && (
              <Box sx={{ minWidth: 0, flex: 1, textAlign: "left" }}>
                <Typography variant="body2" fontWeight={700} noWrap sx={{ lineHeight: 1.2 }}>
                  {user?.fullName || "Admin"}
                </Typography>
                <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.25 }}>
                  <Box
                    component="span"
                    sx={{
                      bgcolor: (t) => alpha(t.palette.primary.main, 0.12),
                      color: "primary.main",
                      fontWeight: 700,
                      fontSize: "9.5px",
                      px: 0.75,
                      py: 0.1,
                      borderRadius: "4px",
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                    }}
                  >
                    {roleName || "ADMIN"}
                  </Box>
                </Stack>
              </Box>
            )}
          </Box>

          {/* Theme Mode Toggle Button */}
          {!isCollapsed && (
            <Tooltip title={isDark ? "Switch to light mode" : "Switch to dark mode"}>
              <IconButton
                size="small"
                aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                onClick={toggleMode}
                sx={{
                  color: "text.secondary",
                  borderRadius: "8px",
                  p: 0.75,
                  "&:hover": { bgcolor: "action.hover", color: "text.primary" },
                }}
              >
                {isDark ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />}
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      </Box>
    </Box>
  );

  return (
    <NavDrawer
      isCollapsed={isCollapsed && !isMobile}
      variant={isMobile ? "temporary" : "permanent"}
      open={isMobile ? isOpen : true}
      onClose={onClose}
    >
      {body}
    </NavDrawer>
  );
};

/** Protected chrome around nested routes. */
export const AppLayout = ({ children }) => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const [isOpen, setIsOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [anchor, setAnchor] = useState(null);
  const { user, logout } = useAuth();
  const { isDark, toggleMode } = useThemeMode();
  const roleName = user?.roleId?.roleName;
  const isTechnician = roleName === USER_ROLE.TECHNICIAN;
  const technicianNavigation = [
    { label: "Today", path: "/technician/today", Icon: DashboardOutlined },
    { label: "Calendar", path: "/technician/calendar", Icon: CalendarMonthOutlined },
    { label: "Availability", path: "/technician/availability", Icon: TuneOutlined },
    { label: "History", path: "/technician/history", Icon: EventNoteOutlined },
    { label: "Profile", path: "/technician/profile", Icon: PersonOutlineOutlined },
  ];
  const location = useLocation();

  return (
    <Shell>
      <SideNav
        isCollapsed={isCollapsed}
        isMobile={isMobile}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onToggle={() => setIsCollapsed((value) => !value)}
        onAccount={(event) => setAnchor(event?.currentTarget || null)}
        path={location.pathname}
        user={user}
        roleName={roleName}
        isDark={isDark}
        toggleMode={toggleMode}
      />
      <Main>
        {/* Mobile Header only if on mobile device to open nav drawer */}
        {isMobile && (
          <Box
            component="header"
            sx={{
              height: 52,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              px: 2,
              backgroundColor: alpha(theme.palette.background.paper, 0.88),
              backdropFilter: "saturate(180%) blur(14px)",
              borderBottom: 1,
              borderColor: "divider",
              position: "sticky",
              top: 0,
              zIndex: 1100,
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1}>
              <IconButton aria-label="Open navigation" onClick={() => setIsOpen(true)} size="small">
                <MenuIcon />
              </IconButton>
              <Typography variant="subtitle2" fontWeight={700}>
                {APP.NAME}
              </Typography>
            </Stack>

            <IconButton
              size="small"
              onClick={toggleMode}
              sx={{ color: "text.secondary" }}
            >
              {isDark ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />}
            </IconButton>
          </Box>
        )}

        <Menu
          open={Boolean(anchor)}
          anchorEl={anchor}
          onClose={() => setAnchor(null)}
          transformOrigin={{ horizontal: "left", vertical: "bottom" }}
          anchorOrigin={{ horizontal: "left", vertical: "top" }}
        >
          <Box sx={{ px: 2, py: 1.25, minWidth: 220 }}>
            <Typography variant="body2" fontWeight={700}>{user?.fullName || "User"}</Typography>
            <Typography variant="caption" color="text.secondary">{user?.email}</Typography>
          </Box>
          <Divider sx={{ my: 0.5 }} />
          <MenuItem
            onClick={() => {
              setAnchor(null);
              logout();
            }}
          >
            <ListItemIcon><LogoutRounded fontSize="small" /></ListItemIcon>
            {COMMON.LOGOUT}
          </MenuItem>
        </Menu>

        <Content sx={isTechnician ? { pb: { xs: 11, md: 3 } } : undefined}>
          {children || <Outlet />}
        </Content>

        {isTechnician ? (
          <BottomNavigation
            showLabels
            value={technicianNavigation.findIndex((item) => location.pathname === item.path)}
            onChange={(_event, value) => navigate(technicianNavigation[value].path)}
            sx={{
              display: { xs: "flex", md: "none" },
              position: "fixed",
              bottom: 0,
              left: 0,
              right: 0,
              zIndex: 1200,
              height: 72,
              pb: "env(safe-area-inset-bottom)",
              borderTop: 1,
              borderColor: "divider",
              backgroundColor: "background.paper",
              "& .Mui-selected": { color: "primary.main" },
              "& .MuiBottomNavigationAction-root": { minWidth: 44, minHeight: 56 },
            }}
          >
            {technicianNavigation.map(({ label, path, Icon }) => (
              <BottomNavigationAction
                key={path}
                label={label}
                icon={<Icon />}
                aria-label={label}
                aria-current={location.pathname === path ? "page" : undefined}
              />
            ))}
          </BottomNavigation>
        ) : null}
      </Main>
    </Shell>
  );
};

export default AppLayout;
