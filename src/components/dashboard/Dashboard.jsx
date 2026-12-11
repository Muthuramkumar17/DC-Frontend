/**
 * @file Dashboard.jsx
 * @description Operations Overview for Admin & Telecaller.
 *   Hero with live KPI tiles, today's orders, and the product catalog (Admin).
 *   Clicking a product starts a new order.
 */
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Skeleton from "@mui/material/Skeleton";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";

import AddRounded from "@mui/icons-material/AddRounded";
import ArrowOutwardRounded from "@mui/icons-material/ArrowOutwardRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import EngineeringOutlined from "@mui/icons-material/EngineeringOutlined";
import HourglassEmptyRounded from "@mui/icons-material/HourglassEmptyRounded";
import TaskAltRounded from "@mui/icons-material/TaskAltRounded";
import TodayRounded from "@mui/icons-material/TodayRounded";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";

import { COMMON, DASHBOARD } from "../../constants/Content.js";
import { PERMISSION_MODULE } from "../../constants/permissions.js";
import { ROUTES } from "../../constants/routes.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { usePermission } from "../../hooks/usePermission.js";
import { useApi } from "../../hooks/useApi.js";
import { useNotifier } from "../../context/NotifierContext.jsx";
import {
  getDashboard,
  getOrder,
  listCustomers,
  listMaster,
  listTechnicians,
} from "../../services/api.js";
import { formatCurrency, formatDate } from "../../utils/format.js";
import { ErrorBanner, PageStack } from "../../theme/styles/common.styles.js";
import EmptyState from "../common/EmptyState.jsx";
import StatusChip from "../common/StatusChip.jsx";
import OrderDetailsDrawer from "../orders/OrderDetailsDrawer.jsx";

import hangerImage from "../../assets/Products/Hanger.jpg";
import mosquitoImage from "../../assets/Products/Mosquito_Net.jpg";
import shoeRackImage from "../../assets/Products/Shoe_Rack.jpg";
import deepCleaningImage from "../../assets/Products/Deep_cleaning.jpg";

/* ── helpers ─────────────────────────────────────────────────────────── */

const resolveProductImage = (name = "") => {
  const lower = name.toLowerCase();
  if (lower.includes("hanger")) return hangerImage;
  if (lower.includes("mosquito")) return mosquitoImage;
  if (lower.includes("shoe")) return shoeRackImage;
  return deepCleaningImage;
};

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase() || "C";

const isObjectId = (value) =>
  typeof value === "string" && /^[0-9a-f]{24}$/i.test(value);
const refOf = (value) => String(value?._id || value || "");
const toMap = (response) =>
  (response?.data || []).reduce(
    (map, item) => (item?._id ? { ...map, [String(item._id)]: item } : map),
    {},
  );

/** Turns a raw order row into the display fields used by the table. */
const toDisplayRow = (row, lookups) => {
  const customerRaw = row.customer || row.customerId;
  const customer =
    customerRaw && typeof customerRaw === "object" && customerRaw.fullName
      ? customerRaw
      : lookups.customers[refOf(customerRaw)] ||
        (typeof customerRaw === "string" && !isObjectId(customerRaw)
          ? { fullName: customerRaw }
          : null);

  const items = Array.isArray(row.items) ? row.items : [];
  const firstProductRaw = items[0]?.productId || row.product || row.productId;
  const firstProduct =
    firstProductRaw && typeof firstProductRaw === "object"
      ? firstProductRaw
      : lookups.products[refOf(firstProductRaw)] ||
        (typeof firstProductRaw === "string" && !isObjectId(firstProductRaw)
          ? { productName: firstProductRaw }
          : null);
  const productName =
    firstProduct?.productName ||
    firstProduct?.name ||
    (row.requiresSiteVisit ? "Site Visit Product" : "Product Order");

  const slotRaw =
    row.preferredTimeSlotId ||
    row.siteVisitTimeSlotId ||
    row.fulfillmentGroups?.[0]?.timeSlotId;
  const slot =
    slotRaw && typeof slotRaw === "object"
      ? slotRaw
      : lookups.slots[refOf(slotRaw)];
  const technicianRaw = row.technician || row.technicianId;
  const technician =
    technicianRaw && typeof technicianRaw === "object"
      ? technicianRaw.fullName || technicianRaw.name
      : typeof technicianRaw === "string" && !isObjectId(technicianRaw)
        ? technicianRaw
        : "";

  return {
    raw: row,
    id: row.id || row._id,
    orderNumber: row.orderNumber || "—",
    customerName: customer?.fullName || "Customer",
    customerMobile: customer?.mobile || "",
    productName,
    extraItems: Math.max(items.length - 1, 0),
    date:
      row.installationDate ||
      row.preferredDeliveryDate ||
      row.siteVisitDate ||
      row.fulfillmentGroups?.[0]?.date ||
      row.scheduledDate ||
      row.createdAt,
    time: slot?.startTime
      ? `${slot.startTime} – ${slot.endTime}`
      : row.scheduledTime || "",
    technician,
    status: row.status || "PENDING",
  };
};

const ErrorPanel = ({ error, onRetry }) => (
  <ErrorBanner elevation={0}>
    <Typography color="error">{error?.message || "Request failed."}</Typography>
    <Button onClick={onRetry}>{COMMON.RETRY}</Button>
  </ErrorBanner>
);

const sectionSx = {
  p: { xs: 2, sm: 3 },
  borderRadius: (t) => `${t.shape.borderRadiusXl}px`,
  border: 1,
  borderColor: "divider",
  bgcolor: "background.paper",
  boxShadow: (t) => t.palette.shadows.card,
};

const CountPill = ({ children }) => (
  <Box
    component="span"
    sx={{
      px: 1.1,
      py: 0.25,
      borderRadius: "9999px",
      fontSize: "0.75rem",
      fontWeight: 700,
      bgcolor: (t) => t.palette.tint.primaryStrong,
      color: "primary.main",
    }}
  >
    {children}
  </Box>
);

/** KPI tile: theme card with a palette-colored icon chip. `color` is a palette key. */
const KpiTile = ({ label, value, caption, icon: Icon, color = "primary" }) => (
  <Box
    sx={{
      p: { xs: 1.75, sm: 2.5 },
      borderRadius: (t) => `${t.shape.borderRadiusLg}px`,
      bgcolor: "background.paper",
      border: 1,
      borderColor: "divider",
      boxShadow: (t) => t.palette.shadows.card,
      display: "flex",
      flexDirection: "column",
      gap: 1.25,
      transition:
        "transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease",
      "&:hover": {
        transform: "translateY(-2px)",
        boxShadow: (t) => t.palette.shadows.raised,
        borderColor: (t) => alpha(t.palette[color].main, 0.4),
      },
    }}
  >
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      gap={1}
    >
      <Typography
        sx={{ fontSize: "0.8125rem", fontWeight: 600, color: "text.secondary" }}
      >
        {label}
      </Typography>
      <Box
        sx={{
          width: 34,
          height: 34,
          borderRadius: (t) => `${t.shape.borderRadiusMd}px`,
          display: "grid",
          placeItems: "center",
          bgcolor: (t) => alpha(t.palette[color].main, 0.12),
          color: `${color}.main`,
        }}
      >
        <Icon sx={{ fontSize: 20 }} />
      </Box>
    </Stack>
    <Typography
      sx={{
        fontFamily: (t) => t.typography.h1.fontFamily,
        fontSize: { xs: "1.625rem", sm: "2rem" },
        fontWeight: 600,
        lineHeight: 1,
        letterSpacing: "-0.03em",
        color: "text.primary",
      }}
    >
      {value}
    </Typography>
    <Typography
      sx={{ fontSize: "0.75rem", color: "text.secondary", minHeight: 18 }}
    >
      {caption}
    </Typography>
  </Box>
);

/* ── component ───────────────────────────────────────────────────────── */

export const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { canRead, canCreate, canUpdate } = usePermission();
  const { notify } = useNotifier();
  const canViewOrders = canRead(PERMISSION_MODULE.ORDERS);
  const canCreateOrders = canCreate(PERMISSION_MODULE.ORDERS);
  const canViewCustomers = canRead(PERMISSION_MODULE.CUSTOMERS);
  const canViewProducts = canRead(PERMISSION_MODULE.PRODUCTS);
  const canViewTechnicians = canRead(PERMISSION_MODULE.TECHNICIANS);
  const canViewSchedule = canRead(PERMISSION_MODULE.CALENDAR);
  const canViewPricing = canRead(PERMISSION_MODULE.PRICING);
  const showDashboardOrderShortcuts = false;

  const { data, isLoading, error, reload } = useApi(() => getDashboard(), []);
  const { data: lookupData, error: lookupError, reload: reloadLookups } = useApi(async () => {
    const [customers, products, slots] = await Promise.all([
      canViewCustomers ? listCustomers() : Promise.resolve({ data: [] }),
      canViewProducts ? listMaster("products") : Promise.resolve({ data: [] }),
      canViewSchedule ? listMaster("time-slots") : Promise.resolve({ data: [] }),
    ]);
    return {
      customers: toMap(customers),
      products: toMap(products),
      slots: toMap(slots),
      catalog: canViewProducts ? (products.data || []).slice(0, 6) : [],
      technicians: canViewTechnicians ? await listTechnicians() : { data: [] },
    };
  }, [canViewCustomers, canViewProducts, canViewSchedule, canViewTechnicians]);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isOrderOpen, setIsOrderOpen] = useState(false);

  const newOrderRoute = ROUTES.ORDER_NEW;
  const ordersRoute = ROUTES.ORDERS;

  const handleOpenOrder = async (row) => {
    try {
      const res = await getOrder(row.id || row._id);
      setSelectedOrder(res?.data || res);
      setIsOrderOpen(true);
    } catch (requestError) {
      notify({ severity: "error", message: requestError.message || "Unable to load order details." });
    }
  };

  const kpis = data?.kpis || data?.kpi || {};
  const todayOrders = data?.todayOrders || [];
  const catalog = lookupData?.catalog || [];
  const availableTechnicians = (lookupData?.technicians?.data || []).filter(
    (row) => row.isAvailable !== false,
  ).length;

  const rows = useMemo(() => {
    const lookups = lookupData || { customers: {}, products: {}, slots: {} };
    return todayOrders.map((row) => toDisplayRow(row, lookups));
  }, [todayOrders, lookupData]);

  const completed = kpis.completedOrders ?? 0;
  const pending = kpis.pendingOrders ?? 0;
  const closedRate =
    completed + pending
      ? Math.round((completed / (completed + pending)) * 100)
      : 0;
  const firstName = user?.fullName?.split(" ")[0];

  const todayFormatted = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  if (error || lookupError) {
    return (
      <PageStack>
        <ErrorPanel
          error={error || lookupError}
          onRetry={error ? reload : reloadLookups}
        />
      </PageStack>
    );
  }

  return (
    <PageStack>
      {/* ── Header: screen title + primary action ── */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        gap={2}
      >
        <Box>
          {firstName ? (
            <Typography
              variant="body2"
              color="text.secondary"
              fontWeight={600}
              sx={{ mb: 0.5 }}
            >
              Welcome back, {firstName}
            </Typography>
          ) : null}
          <Typography
            variant="h1"
            sx={{
              fontSize: { xs: "1.5rem", sm: "1.75rem" },
              fontWeight: 600,
              letterSpacing: "-0.025em",
              lineHeight: 1.2,
            }}
          >
            Orders Dashboard
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.75 }}>
            {todayFormatted}
          </Typography>
        </Box>
        {canCreateOrders && showDashboardOrderShortcuts ? <Button
          variant="contained"
          size="large"
          startIcon={<AddRounded />}
          onClick={() => navigate(newOrderRoute)}
        >
          New Order
        </Button> : null}
      </Stack>

      {/* ── KPI cards ── */}
      {canViewOrders ? <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(2, 1fr)", lg: "repeat(4, 1fr)" },
          gap: { xs: 1.5, sm: 2 },
        }}
      >
        {isLoading ? (
          [0, 1, 2, 3].map((index) => (
            <Skeleton key={index} variant="rounded" height={128} sx={{ borderRadius: (t) => `${t.shape.borderRadiusLg}px` }} />
          ))
        ) : (
          <>
            <KpiTile
              label="Today's Orders"
              value={kpis.ordersToday ?? kpis.todayOrders ?? todayOrders.length}
              caption="Created today"
              icon={TodayRounded}
              color="info"
            />
            <KpiTile
              label="Pending"
              value={pending}
              caption="Awaiting completion"
              icon={HourglassEmptyRounded}
              color="warning"
            />
            <KpiTile
              label="Completed"
              value={completed}
              caption={`${closedRate}% of active orders`}
              icon={TaskAltRounded}
              color="success"
            />
            {canViewTechnicians ? <KpiTile
              label="Technicians Available"
              value={availableTechnicians}
              caption="Ready for assignment"
              icon={EngineeringOutlined}
              color="primary"
            /> : null}
          </>
        )}
      </Box> : null}

      {/* ── Today's orders ── */}
      {canViewOrders ? <Paper elevation={0} sx={sectionSx}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          sx={{ mb: 2.5 }}
        >
          <Box>
            <Stack direction="row" alignItems="center" gap={1.25}>
              <Typography variant="h3">Today&apos;s Orders</Typography>
              {!isLoading && rows.length ? (
                <CountPill>{rows.length}</CountPill>
              ) : null}
            </Stack>
            <Typography variant="body2" color="text.secondary">
              Orders booked today and their current progress
            </Typography>
          </Box>
          <Button
            size="small"
            endIcon={<ArrowOutwardRounded sx={{ fontSize: 16 }} />}
            onClick={() => navigate(ordersRoute)}
            sx={{ whiteSpace: "nowrap", flexShrink: 0, ml: 1 }}
          >
            View all
          </Button>
        </Stack>

        {isLoading ? (
          <Stack gap={1}>
            {[0, 1, 2].map((index) => <Skeleton key={index} variant="rounded" height={64} />)}
          </Stack>
        ) : !rows.length ? (
          <EmptyState
            message={DASHBOARD.FLOW_EMPTY || "No orders booked today yet."}
            actionLabel={showDashboardOrderShortcuts ? "Book New Order" : undefined}
            onAction={showDashboardOrderShortcuts ? () => navigate(newOrderRoute) : undefined}
          />
        ) : (
          <>
            {/* Desktop / tablet: table */}
            <Box
              sx={{
                display: { xs: "none", md: "block" },
                overflowX: "auto",
                border: 1,
                borderColor: "divider",
                borderRadius: (t) => `${t.shape.borderRadiusLg}px`,
              }}
            >
              <Table sx={{ minWidth: 880 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Order</TableCell>
                    <TableCell>Customer</TableCell>
                    <TableCell>Product</TableCell>
                    <TableCell>Schedule</TableCell>
                    <TableCell>Technician</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right" />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow
                      key={row.id}
                      hover
                      sx={{ cursor: "pointer" }}
                      onClick={() => handleOpenOrder(row)}
                    >
                      <TableCell sx={{ fontWeight: 700, whiteSpace: "nowrap" }}>
                        {row.orderNumber}
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" alignItems="center" gap={1.5}>
                          <Avatar
                            sx={{
                              width: 36,
                              height: 36,
                              fontSize: "0.8rem",
                              bgcolor: (t) => t.palette.tint.primaryStrong,
                              color: "primary.main",
                            }}
                          >
                            {initials(row.customerName)}
                          </Avatar>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="body2" fontWeight={700} noWrap>
                              {row.customerName}
                            </Typography>
                            {row.customerMobile ? (
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                {row.customerMobile}
                              </Typography>
                            ) : null}
                          </Box>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" alignItems="center" gap={1.25}>
                          <Box
                            component="img"
                            src={resolveProductImage(row.productName)}
                            alt=""
                            sx={{
                              width: 36,
                              height: 36,
                              borderRadius: "10px",
                              objectFit: "cover",
                            }}
                          />
                          <Typography variant="body2" fontWeight={600} noWrap>
                            {row.productName}
                            {row.extraItems ? (
                              <Box
                                component="span"
                                sx={{
                                  ml: 0.75,
                                  color: "text.secondary",
                                  fontWeight: 500,
                                }}
                              >
                                +{row.extraItems}
                              </Box>
                            ) : null}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {row.date ? formatDate(row.date) : "—"}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {row.time || "Slot pending"}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography
                          variant="body2"
                          color={
                            row.technician ? "text.primary" : "text.secondary"
                          }
                        >
                          {row.technician || "Unassigned"}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <StatusChip code={row.status} label={row.status} />
                      </TableCell>
                      <TableCell
                        align="right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Tooltip title="View order details">
                          <IconButton
                            size="small"
                            color="primary"
                            aria-label="View order details"
                            onClick={() => handleOpenOrder(row)}
                          >
                            <VisibilityOutlined fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>

            {/* Phones: card list */}
            <Stack spacing={1.5} sx={{ display: { xs: "flex", md: "none" } }}>
              {rows.map((row) => (
                <Box
                  key={row.id}
                  component="button"
                  type="button"
                  onClick={() => handleOpenOrder(row)}
                  sx={{
                    all: "unset",
                    boxSizing: "border-box",
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    gap: 1.25,
                    p: 2,
                    borderRadius: (t) => `${t.shape.borderRadiusLg}px`,
                    border: 1,
                    borderColor: "divider",
                    bgcolor: "background.paper",
                    "&:focus-visible": {
                      boxShadow: (t) => t.palette.shadows.focus,
                    },
                  }}
                >
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography fontWeight={800}>{row.orderNumber}</Typography>
                    <StatusChip code={row.status} label={row.status} />
                  </Stack>
                  <Stack direction="row" alignItems="center" gap={1.25}>
                    <Box
                      component="img"
                      src={resolveProductImage(row.productName)}
                      alt=""
                      sx={{
                        width: 44,
                        height: 44,
                        borderRadius: "12px",
                        objectFit: "cover",
                      }}
                    />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography fontWeight={700} noWrap>
                        {row.customerName}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" noWrap>
                        {row.productName}
                        {row.extraItems ? ` +${row.extraItems}` : ""}
                      </Typography>
                    </Box>
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {row.date ? formatDate(row.date) : "—"} ·{" "}
                    {row.time || "Slot pending"} ·{" "}
                    {row.technician || "Unassigned"}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </>
        )}
      </Paper> : null}

      {/* ── Product catalog (Admin) — click a product to start an order ── */}
      {canViewProducts && showDashboardOrderShortcuts && (
        <Paper elevation={0} sx={sectionSx}>
          <Box sx={{ mb: 2.5 }}>
            <Typography variant="h3">
              {DASHBOARD.CATALOG_TITLE || "Product Catalog"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Tap a product to start a new order
            </Typography>
          </Box>
          {!catalog.length ? (
            <EmptyState
              message={DASHBOARD.CATALOG_EMPTY || "No products in catalog."}
            />
          ) : (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "repeat(2, 1fr)",
                  md: "repeat(3, 1fr)",
                  lg: "repeat(4, 1fr)",
                },
                gap: 2,
              }}
            >
              {catalog.map((item) => {
                const name = item.productName || item.name || "Product";
                return (
                  <Box
                    key={item._id || item.id || name}
                    component={canCreateOrders ? "button" : "div"}
                    type={canCreateOrders ? "button" : undefined}
                    aria-label={canCreateOrders ? `Start a new order with ${name}` : undefined}
                    onClick={canCreateOrders ? () => navigate(newOrderRoute) : undefined}
                    sx={{
                      all: "unset",
                      boxSizing: "border-box",
                      cursor: "pointer",
                      position: "relative",
                      overflow: "hidden",
                      aspectRatio: "4 / 5",
                      borderRadius: (t) => `${t.shape.borderRadiusLg}px`,
                      boxShadow: (t) => t.palette.shadows.card,
                      transition: "transform 200ms ease, box-shadow 200ms ease",
                      "&:hover": {
                        transform: "translateY(-4px)",
                        boxShadow: (t) => t.palette.shadows.raised,
                      },
                      "&:hover img": { transform: "scale(1.07)" },
                      "&:hover .go": { bgcolor: "primary.main", color: "#fff" },
                      "&:focus-visible": {
                        boxShadow: (t) => t.palette.shadows.focus,
                      },
                    }}
                  >
                    <Box
                      component="img"
                      src={resolveProductImage(name)}
                      alt=""
                      loading="lazy"
                      sx={{
                        position: "absolute",
                        inset: 0,
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        transition: "transform 400ms ease",
                      }}
                    />
                    <Box
                      aria-hidden="true"
                      sx={{
                        position: "absolute",
                        inset: 0,
                        background:
                          "linear-gradient(180deg, rgba(6,29,27,0) 45%, rgba(6,29,27,0.88) 100%)",
                      }}
                    />
                    <Stack
                      direction="row"
                      alignItems="flex-end"
                      justifyContent="space-between"
                      gap={1}
                      sx={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        bottom: 0,
                        p: 2,
                        color: "#fff",
                      }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography
                          fontWeight={700}
                          noWrap
                          sx={{
                            color: "#fff",
                            fontFamily: (t) => t.typography.h1.fontFamily,
                          }}
                        >
                          {name}
                        </Typography>
                        {canViewPricing && item.price != null ? (
                          <Typography
                            variant="body2"
                            sx={{
                              color: "rgba(255,255,255,0.85)",
                              fontWeight: 600,
                            }}
                          >
                            {formatCurrency(item.price)}
                          </Typography>
                        ) : (
                          <Typography
                            variant="caption"
                            sx={{ color: "rgba(255,255,255,0.7)" }}
                          >
                            New order
                          </Typography>
                        )}
                      </Box>
                      <Box
                        className="go"
                        sx={{
                          width: 34,
                          height: 34,
                          borderRadius: "50%",
                          display: "grid",
                          placeItems: "center",
                          flexShrink: 0,
                          bgcolor: "rgba(255,255,255,0.9)",
                          color: "primary.dark",
                          transition: "all 160ms ease",
                        }}
                      >
                        <ChevronRightRounded />
                      </Box>
                    </Stack>
                  </Box>
                );
              })}
            </Box>
          )}
        </Paper>
      )}

      {/* ── Order details drawer ── */}
      {isOrderOpen && (
        <OrderDetailsDrawer
          open={isOrderOpen}
          order={selectedOrder}
          onClose={() => {
            setIsOrderOpen(false);
            setSelectedOrder(null);
          }}
          refresh={reload}
          canWrite={canUpdate(PERMISSION_MODULE.ORDERS)}
          canReadInvoices={canRead(PERMISSION_MODULE.INVOICES)}
          canWriteInvoices={canCreate(PERMISSION_MODULE.INVOICES)}
          canReadPayments={canRead(PERMISSION_MODULE.PAYMENTS)}
          canCreatePayments={canCreate(PERMISSION_MODULE.PAYMENTS)}
          canUpdatePayments={canUpdate(PERMISSION_MODULE.PAYMENTS)}
          canReadRefunds={canRead(PERMISSION_MODULE.REFUNDS)}
          canUpdateRefunds={canUpdate(PERMISSION_MODULE.REFUNDS)}
          canReadTechnicians={canViewTechnicians}
          canReadAddresses={canRead(PERMISSION_MODULE.CUSTOMER_ADDRESSES)}
        />
      )}
    </PageStack>
  );
};

export default Dashboard;
