/**
 * @file OrderDetailsDrawer.jsx
 * @description Unified right-side Order Tracking drawer used by OrderCalendar.jsx (visits)
 *   and Orders.jsx (orders list).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { alpha, useTheme } from "@mui/material/styles";

import CheckOutlined from "@mui/icons-material/CheckOutlined";
import Close from "@mui/icons-material/Close";
import EngineeringOutlined from "@mui/icons-material/EngineeringOutlined";
import PrintOutlined from "@mui/icons-material/PrintOutlined";
import SyncOutlined from "@mui/icons-material/SyncOutlined";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import PaymentsOutlined from "@mui/icons-material/PaymentsOutlined";

import { COMMON, ORDERS } from "../../constants/Content.js";
import { useNotifier } from "../../context/NotifierContext.jsx";
import {
  allocateVisit,
  assignOrderTechnician,
  confirmOrder,
  generateOrderInvoice,
  getAvailableSlots,
  getOrder,
  getOrderInvoice,
  listOrderStatuses,
  listTechnicians,
  listPaymentMethods,
  getAddress,
  recordOrderPayment,
  updateOrder,
  updateOrderPaymentAdjustments,
  patchOrderStatus,
  updateOrderSiteVisitQuote,
  updateOrderFulfillmentGroup,
} from "../../services/api.js";
import { formatCurrency, humanize, todayIstDate } from "../../utils/format.js";
import InvoicePreview from "./InvoicePreview.jsx";
import SchedulePicker from "./SchedulePicker.jsx";
import {
  computeOrderProgress,
  formatShortDate,
  formatSlotTimeLabel,
  getProductVisual,
  handleProductImageError,
  getFulfillmentGroupStatus,
  getStatusThemeMeta,
  isTerminalOrderStatus,
  ORDER_DURATION_MINUTES,
  refId,
} from "./orderTrackingConfig.js";

const EMPTY_LOOKUP = Object.freeze({});

const installmentLabel = (index) => {
  const labels = ["First", "Second", "Third", "Fourth", "Fifth"];
  return `${labels[index] || `${index + 1}th`} payment`;
};

const addRefundStep = (progress, refundStatus, refundDate) => {
  const steps = [
    ...progress.steps,
    {
      key: "REFUND",
      stepNumber: progress.steps.length + 1,
      label: refundStatus === "PROCESSED" ? "Refunded" : "Refund",
      shortLabel: refundStatus === "PROCESSED" ? "Refunded" : "Refund",
      date: refundStatus === "PROCESSED" ? refundDate : null,
      dateLabel:
        refundStatus === "PROCESSED"
          ? refundDate
            ? formatShortDate(refundDate)
            : "Processed"
          : "Pending",
      Icon: PaymentsOutlined,
    },
  ];
  const activeIndex = refundStatus === "PROCESSED" ? steps.length - 1 : progress.activeIndex;

  return {
    ...progress,
    steps,
    activeIndex,
    progressPercent: steps.length > 1 ? (activeIndex / (steps.length - 1)) * 100 : 0,
  };
};

const getScheduleDateInput = (order, fallback) => {
  const dateValue =
    order?.fulfillmentGroups?.find((group) => group.type === "SITE_VISIT")?.date ||
    order?.siteVisitDate ||
    order?.preferredDeliveryDate ||
    order?.installationDate ||
    order?.fulfillmentGroups?.[0]?.date ||
    fallback;
  if (!dateValue) return todayIstDate();

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return todayIstDate();
  const dateInput = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  return dateInput < todayIstDate() ? todayIstDate() : dateInput;
};

const formatAddress = (address) => {
  if (!address || typeof address !== "object") return "Service address not specified";
  const lines = [
    ["Type", address.label],
    ["Door No", address.doorNo],
    ["Apartment", address.apartmentName],
    ["Street", address.street],
    ["Area", address.area],
    ["Landmark", address.landmark],
    ["City", address.city],
    ["State", address.state],
    ["Pincode", address.pincode],
  ].filter(([, value]) => Boolean(value));

  if (!lines.length) return "Service address not specified";

  return (
    <Stack spacing={0.35}>
      {lines.map(([title, value]) => (
        <Box key={title} sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          <Typography component="span" variant="body2" sx={{ minWidth: 82, color: "text.secondary", fontWeight: 700 }}>
            {title}:
          </Typography>
          <Typography component="span" variant="body2" sx={{ color: "text.primary" }}>
            {value}
          </Typography>
        </Box>
      ))}
    </Stack>
  );
};

const FulfillmentStepper = ({ progress, isSiteVisit, statusError = "" }) => {
  const theme = useTheme();
  const { steps, activeIndex, isCancelled, progressPercent } = progress;
  if (!steps.length) {
    return (
      <Typography variant="caption" color="text.secondary">
        {statusError || "Tracking statuses are not configured in the backend."}
      </Typography>
    );
  }

  return (
    <Box sx={{ overflowX: "auto", pb: 1 }}>
      <Box sx={{ position: "relative", minWidth: isSiteVisit ? 680 : 480, pt: 0.5 }}>
        <Box
          sx={{
            position: "absolute",
            top: 16,
            left: `calc(${50 / steps.length}% + 12px)`,
            right: `calc(${50 / steps.length}% + 12px)`,
            height: 3,
            borderRadius: 99,
            bgcolor: theme.palette.divider,
          }}
        >
          <Box
            sx={{
              width: `${progressPercent}%`,
              height: "100%",
              borderRadius: 99,
              bgcolor: isCancelled ? "error.main" : "primary.main",
              transition: "width 300ms ease",
            }}
          />
        </Box>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`,
            gap: 1,
            position: "relative",
          }}
        >
          {steps.map((step, index) => {
            const complete = index <= activeIndex;
            const current = index === activeIndex;
            const StepIcon = step.Icon;
            return (
              <Box key={step.key} sx={{ minWidth: 0, textAlign: "center" }}>
                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    mx: "auto",
                    mb: 0.75,
                    display: "grid",
                    placeItems: "center",
                    borderRadius: "50%",
                    border: "2px solid",
                    borderColor: complete ? (isCancelled ? "error.main" : "primary.main") : "divider",
                    bgcolor: complete ? (isCancelled ? "error.main" : "primary.main") : "background.paper",
                    color: complete ? "primary.contrastText" : "text.secondary",
                    fontSize: "0.75rem",
                    fontWeight: 800,
                  }}
                >
                  {complete && !current ? <CheckOutlined sx={{ fontSize: 16 }} /> : current ? <StepIcon sx={{ fontSize: 16 }} /> : step.stepNumber}
                </Box>
                <Typography
                  variant="caption"
                  sx={{
                    display: "block",
                    fontWeight: complete ? 750 : 600,
                    color: complete ? (isCancelled ? "error.main" : "primary.main") : "text.secondary",
                    lineHeight: 1.25,
                  }}
                >
                  {step.shortLabel || step.label}
                </Typography>
                <Typography variant="caption" sx={{ color: "text.secondary", fontSize: "0.68rem" }}>
                  {step.dateLabel || (step.date ? formatShortDate(step.date) : "Pending")}
                </Typography>
              </Box>
            );
          })}
        </Box>
      </Box>
    </Box>
  );
};

const FulfillmentGroupCard = ({
  order,
  group,
  items,
  technicians,
  orderStatuses,
  orderStatusError,
  technicianLoadError,
  showRefundStep,
  refundStatus,
  refundDate,
  canWrite,
  assigning,
  statusUpdating,
  onAssign,
  onStatusUpdate,
}) => {
  const theme = useTheme();
  const currentStatus = getFulfillmentGroupStatus(order, group, orderStatuses);
  const currentTechnicianId = refId(group.technicianId);
  const [selectedTechnicianId, setSelectedTechnicianId] = useState(currentTechnicianId);
  const [selectedStatus, setSelectedStatus] = useState(currentStatus);
  const isSiteVisit = group.type === "SITE_VISIT";
  const groupItems = items.filter(
    (item) =>
      item.scheduleGroupKey === group.key ||
      item.scheduleGroupKey === group.type ||
      (!item.scheduleGroupKey && item.requiresSiteVisit === isSiteVisit),
  );
  const itemNames = [...new Set(groupItems.map((item) => item.title).filter(Boolean))];
  const requiredSkillIds = [...new Set(groupItems.flatMap((item) => item.variantSkillIds || []))];
  const isInstallationStage =
    isSiteVisit &&
    orderStatuses.some(
      (status) =>
        status.code === currentStatus &&
        (status.trackingSteps || []).some(
          (step) => step.flow === "SITE_VISIT" && step.sequence >= 2,
        ),
    );
  const eligibleTechnicians = technicians.filter((technician) => {
    if (refId(technician) === currentTechnicianId) return true;
    if (technician.isAvailable === false || technician.isActive === false) return false;
    const skillIds = new Set((technician.skillIds || []).map(refId));
    return requiredSkillIds.every((skillId) => skillIds.has(skillId));
  });
  const scheduleTime = formatSlotTimeLabel({ startTime: group.startTime, endTime: group.endTime });
  const tracking = useMemo(
    () => computeOrderProgress(
      {
        ...order,
        status: currentStatus,
        statusHistory: group.statusHistory?.length ? group.statusHistory : order.statusHistory,
        fulfillmentGroups: [group],
      },
      null,
      isSiteVisit,
      orderStatuses,
    ),
    [order, group, currentStatus, isSiteVisit, orderStatuses],
  );
  const displayedTracking = showRefundStep
    ? addRefundStep(tracking, refundStatus, refundDate)
    : tracking;

  useEffect(() => {
    setSelectedTechnicianId(currentTechnicianId);
    setSelectedStatus(currentStatus);
  }, [currentTechnicianId, currentStatus]);

  const statusDefinition = orderStatuses.find((status) => status.code === currentStatus);
  const allowedCodes = statusDefinition?.allowedTransitions?.length
    ? [currentStatus, ...statusDefinition.allowedTransitions]
    : orderStatuses.filter((status) => status.isActive !== false).map((status) => status.code);
  const visibleStatuses = orderStatuses.filter(
    (status) =>
      allowedCodes.includes(status.code) &&
      (status.isActive !== false || status.code === currentStatus),
  );

  return (
    <Box
      sx={{
        minWidth: 0,
        p: 2,
        border: `1px solid ${theme.palette.divider}`,
        borderRadius: "14px",
        bgcolor: theme.palette.surface?.subtle || "background.default",
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1} sx={{ mb: 1.5 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 750 }}>
            {isSiteVisit
              ? `${itemNames[0] || "Site Visit"} · ${isInstallationStage ? "Installation" : "Site Visit"}`
              : "Product Installation"}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {itemNames.join(", ") || "Order fulfillment"}
            {group.date ? ` · ${formatShortDate(group.date)}` : ""}
            {scheduleTime ? ` · ${scheduleTime}` : ""}
          </Typography>
        </Box>
        <Chip size="small" variant="outlined" label={humanize(currentStatus)} />
      </Stack>

      <FulfillmentStepper
        progress={displayedTracking}
        isSiteVisit={isSiteVisit}
        statusError={orderStatusError}
      />
      <Divider sx={{ my: 1.5 }} />

      {canWrite ? (
        <Stack spacing={1.25}>
          <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 700 }}>
            {isSiteVisit && !isInstallationStage ? "Site visit technician" : "Installation technician"}
          </Typography>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ sm: "center" }}>
            <TextField
              select
              size="small"
              fullWidth
              label="Assign technician"
              value={selectedTechnicianId}
              onChange={(event) => setSelectedTechnicianId(event.target.value)}
            >
              <MenuItem value="" disabled>Select available technician</MenuItem>
              {currentTechnicianId && !eligibleTechnicians.some(
                (technician) => refId(technician) === currentTechnicianId,
              ) ? (
                <MenuItem value={currentTechnicianId} disabled>
                  {group.technicianId?.name || "Currently assigned technician"}
                </MenuItem>
              ) : null}
              {eligibleTechnicians.map((technician) => (
                <MenuItem
                  key={technician._id}
                  value={technician._id}
                  disabled={technician.isAvailable === false || technician.isActive === false}
                >
                  {technician.name}
                </MenuItem>
              ))}
            </TextField>
            <Button
              size="small"
              variant="outlined"
              onClick={() => onAssign(group.key || group.type, selectedTechnicianId, group.type)}
              disabled={!selectedTechnicianId || assigning || statusUpdating || selectedTechnicianId === currentTechnicianId}
              sx={{ minWidth: 112, borderRadius: "8px", textTransform: "none", fontWeight: 700, py: 0.95 }}
            >
              {assigning ? "Saving…" : currentTechnicianId ? "Reassign" : "Assign"}
            </Button>
          </Stack>
          {technicianLoadError ? (
            <Alert severity="error" variant="outlined" sx={{ mt: 0.5 }}>
              Unable to load technicians: {technicianLoadError}
            </Alert>
          ) : !eligibleTechnicians.some(
            (technician) => refId(technician) !== currentTechnicianId,
          ) ? (
            <Typography variant="caption" color="text.secondary">
              No other eligible technicians are available for reassignment.
            </Typography>
          ) : null}

          <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 700, mt: 0.5 }}>
            Change status
          </Typography>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ sm: "center" }}>
            <TextField
              select
              size="small"
              fullWidth
              SelectProps={{ inputProps: { "aria-label": "Change status" } }}
              value={selectedStatus}
              onChange={(event) => setSelectedStatus(event.target.value)}
            >
              {!visibleStatuses.some((status) => status.code === currentStatus) ? (
                <MenuItem value={currentStatus}>{humanize(currentStatus)}</MenuItem>
              ) : null}
              {visibleStatuses.map((status) => (
                <MenuItem key={status.code} value={status.code}>{status.label}</MenuItem>
              ))}
            </TextField>
            <Button
              size="small"
              variant="outlined"
              onClick={() => onStatusUpdate(group.key || group.type, selectedStatus, group.type)}
              disabled={!selectedStatus || selectedStatus === currentStatus || statusUpdating || assigning}
              sx={{ minWidth: 112, borderRadius: "8px", textTransform: "none", fontWeight: 700, py: 0.95 }}
            >
              {statusUpdating ? "Saving…" : "Update"}
            </Button>
          </Stack>
        </Stack>
      ) : (
        <Typography variant="body2" color="text.secondary">
          Technician: {group.technicianId?.name || "Not assigned"}
        </Typography>
      )}
    </Box>
  );
};

export default function OrderDetailsDrawer({
  visit = null,
  order: directOrder = null,
  open,
  onClose,
  refresh,
  lookups = {},
  canWrite = true,
  canReadInvoices = true,
  canWriteInvoices = false,
  onCancelOrder,
}) {
  const theme = useTheme();
  const { notify } = useNotifier();
  const {
    customers = EMPTY_LOOKUP,
    products = EMPTY_LOOKUP,
    timeSlots = EMPTY_LOOKUP,
    addresses = EMPTY_LOOKUP,
  } = lookups || {};

  const [fetchedDetail, setFetchedDetail] = useState(null);
  const [fetchedAddress, setFetchedAddress] = useState(null);
  const [invoiceBundle, setInvoiceBundle] = useState(null);
  const [siteVisitQuoteInput, setSiteVisitQuoteInput] = useState("");
  const [savingSiteVisitQuote, setSavingSiteVisitQuote] = useState(false);
  const [technicians, setTechnicians] = useState([]);
  const [technicianLoadError, setTechnicianLoadError] = useState("");
  const [orderStatuses, setOrderStatuses] = useState([]);
  const [orderStatusError, setOrderStatusError] = useState("");
  const [statusSaveError, setStatusSaveError] = useState("");
  const [selectedTechId, setSelectedTechId] = useState("");
  const [technicianMenuOpen, setTechnicianMenuOpen] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState("");
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [confirmValues, setConfirmValues] = useState({
    date: todayIstDate(),
    slotKey: "",
    timeSlotId: "",
    startTime: "",
    endTime: "",
  });
  const [slots, setSlots] = useState([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const statusSelectionTouched = useRef(false);
  const [confirming, setConfirming] = useState(false);
  const [generatingInvoice, setGeneratingInvoice] = useState(false);
  const [invoicePreviewOpen, setInvoicePreviewOpen] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [installmentAmount, setInstallmentAmount] = useState("");
  const [installmentMethod, setInstallmentMethod] = useState("");
  const [installmentReference, setInstallmentReference] = useState("");
  const [recordingPayment, setRecordingPayment] = useState(false);
  const [discountAmount, setDiscountAmount] = useState("0");
  const [savingAdjustments, setSavingAdjustments] = useState(false);
  const [savingRefundStatus, setSavingRefundStatus] = useState(false);

  const targetOrderId =
    visit?.order?._id ||
    (typeof visit?.order === "string" ? visit.order : "") ||
    directOrder?._id ||
    "";

  useEffect(() => {
    if (!open || (!visit && !directOrder)) {
      statusSelectionTouched.current = false;
      setTechnicianMenuOpen(false);
      setStatusMenuOpen(false);
      return undefined;
    }
    let active = true;

    statusSelectionTouched.current = false;
    setTechnicianMenuOpen(false);
    setStatusMenuOpen(false);
    setSelectedTechId(
      visit?.technician?._id ||
        (typeof visit?.technician === "string" ? visit.technician : "") ||
        directOrder?.technicianId?._id ||
        (typeof directOrder?.technicianId === "string" ? directOrder.technicianId : "") ||
        ""
    );
    setSelectedStatus(directOrder?.status || visit?.order?.status || visit?.status || "");
    setOrderStatusError("");
    setStatusSaveError("");
    setTechnicianLoadError("");
    setConfirmValues({
      date: getScheduleDateInput(directOrder, visit?.scheduledStart),
      slotKey: "",
      timeSlotId: "",
      startTime: "",
      endTime: "",
    });
    setFetchedDetail(null);
    setFetchedAddress(null);
    setInvoiceBundle(null);
    setLoadingDetails(true);

    const requests = [
      listTechnicians({ limit: 100 }).catch((error) => ({ data: [], requestError: error })),
      listOrderStatuses({ includeInactive: true }).catch((error) => ({ data: [], requestError: error })),
      targetOrderId ? getOrder(targetOrderId).catch(() => null) : Promise.resolve(null),
      targetOrderId && canReadInvoices ? getOrderInvoice(targetOrderId).catch(() => null) : Promise.resolve(null),
      canWrite ? listPaymentMethods().catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
    ];

    Promise.all(requests)
      .then(([techRes, statusRes, orderRes, invoiceRes, methodsRes]) => {
        if (!active) return;
        const technicianRows = Array.isArray(techRes?.data)
          ? techRes.data
          : Array.isArray(techRes?.items)
            ? techRes.items
            : [];
        setTechnicians(technicianRows);
        setTechnicianLoadError(
          techRes?.requestError
            ? techRes.requestError.message || "Unable to load technicians."
            : "",
        );
        const statuses = statusRes?.data || statusRes?.items || [];
        setOrderStatuses(statuses);
        setOrderStatusError(
          statusRes?.requestError
            ? statusRes.requestError.message || "Unable to load order statuses."
            : statuses.length
              ? ""
              : "No order statuses are configured in the backend.",
        );
        setPaymentMethods(methodsRes?.data || methodsRes || []);
        const raw = orderRes?.data || null;
        setFetchedDetail(raw);
        const resolvedOrder = raw?.order || raw;
        setConfirmValues({
          date: getScheduleDateInput(resolvedOrder, visit?.scheduledStart),
          slotKey: "",
          timeSlotId: "",
          startTime: "",
          endTime: "",
        });
        if (!statusSelectionTouched.current) {
          if (resolvedOrder?.status) {
            setSelectedStatus(resolvedOrder.status);
          } else if (statuses.length) {
            setSelectedStatus(statuses.find((status) => status.isInitial)?.code || "");
          }
        }
        if (resolvedOrder?.technicianId && !visit?.technician) {
          setSelectedTechId(refId(resolvedOrder.technicianId));
        }
        if (invoiceRes?.data) setInvoiceBundle(invoiceRes.data);
      })
      .finally(() => {
        if (active) setLoadingDetails(false);
      });

    return () => {
      active = false;
    };
  }, [open, visit, directOrder, targetOrderId, canReadInvoices, canWrite]);

  const order = useMemo(() => {
    const rawOrder = fetchedDetail?.order || fetchedDetail || directOrder || visit?.order || visit?.subscription || {};
    return rawOrder || {};
  }, [fetchedDetail, directOrder, visit]);

  const addressId = useMemo(
    () => refId(visit?.address || order?.address || order?.addressId),
    [visit?.address, order?.address, order?.addressId],
  );

  useEffect(() => {
    const rawAddress = visit?.address || order?.address || order?.addressId;
    if (!open || !addressId || (rawAddress && typeof rawAddress === "object")) {
      setFetchedAddress(null);
      return undefined;
    }

    let active = true;
    getAddress(addressId)
      .then((response) => {
        if (active) setFetchedAddress(response?.data || response || null);
      })
      .catch(() => {
        if (active) setFetchedAddress(null);
      });

    return () => {
      active = false;
    };
  }, [open, addressId, visit?.address, order?.address, order?.addressId]);

  useEffect(() => {
    const quotedAmount = order?.siteVisitReport?.quotedAmount;
    setSiteVisitQuoteInput(quotedAmount == null ? "" : String(quotedAmount));
  }, [order?._id, order?.siteVisitReport?.quotedAmount]);

  useEffect(() => {
    if (open && order?._id) {
      setDiscountAmount(String(order.discountAmount || 0));
    }
  }, [open, order?._id]);

  const visitsList = useMemo(() => {
    if (Array.isArray(fetchedDetail?.visits) && fetchedDetail.visits.length) return fetchedDetail.visits;
    if (visit) return [visit];
    return [];
  }, [fetchedDetail, visit]);

  const primaryVisit = visit || visitsList[0] || null;

  // Load availability for the current schedule date, excluding this order's existing booking.
  useEffect(() => {
    const product = order?.product || order?.items?.[0]?.productId;
    const productId = refId(product);
    const siteVisitGroup = order?.fulfillmentGroups?.find((group) => group.type === "SITE_VISIT");
    const scheduleStatus = String(
      (siteVisitGroup
        ? getFulfillmentGroupStatus(order, siteVisitGroup, orderStatuses)
        : order?.siteVisitStatus) ||
        order?.status ||
        visit?.status ||
        "",
    ).toUpperCase();
    if (!open || !["DRAFT", "QUOTED"].includes(scheduleStatus) || !productId || !confirmValues.date) {
      setSlots([]);
      setSlotsError(null);
      setIsLoadingSlots(false);
      return undefined;
    }

    let isCurrent = true;
    setSlots([]);
    setSlotsError(null);
    setIsLoadingSlots(true);
    getAvailableSlots({
      date: confirmValues.date,
      productId,
      variantId: refId(order.variant || order?.items?.[0]?.variantId) || undefined,
      duration: ORDER_DURATION_MINUTES,
      addressId: refId(order.address || order.addressId) || undefined,
      visitType:
        order?.requiresSiteVisit ||
        product?.requiresSiteVisit ||
        siteVisitGroup ||
        order?.items?.some((item) => item.scheduleGroupKey === "SITE_VISIT") ||
        visit?.visitType === "SITE_VISIT"
          ? "SITE_VISIT"
          : "SERVICE",
      excludeOrderId: targetOrderId || undefined,
    })
      .then((slotRes) => {
        if (!isCurrent) return;
        const availableSlots = (slotRes.data || []).filter((slot) => slot.available);
        setSlots(availableSlots);

        const currentScheduleGroup =
          siteVisitGroup ||
          order?.fulfillmentGroups?.find((group) => group.type === "DELIVERY") ||
          order?.fulfillmentGroups?.[0];
        const currentTimeSlotId = refId(
          currentScheduleGroup?.timeSlotId ||
            order?.siteVisitTimeSlotId ||
            order?.preferredTimeSlotId ||
            order?.installationTimeSlotId,
        );
        const currentStartTime =
          currentScheduleGroup?.startTime ||
          order?.siteVisitStartTime ||
          order?.preferredStartTime ||
          order?.installationStartTime;
        const currentEndTime =
          currentScheduleGroup?.endTime ||
          order?.siteVisitEndTime ||
          order?.preferredEndTime ||
          order?.installationEndTime;
        const currentScheduleDate = getScheduleDateInput(order, visit?.scheduledStart);
        const currentSlot =
          currentScheduleDate === confirmValues.date && currentStartTime
            ? availableSlots.find(
                (slot) =>
                  slot.startTime === currentStartTime &&
                  (!currentEndTime || slot.endTime === currentEndTime) &&
                  (!currentTimeSlotId || refId(slot.timeSlotId || slot._id) === currentTimeSlotId),
              )
            : null;
        if (currentSlot) {
          setConfirmValues((current) =>
            current.slotKey
              ? current
              : {
                  ...current,
                  slotKey: currentSlot.slotKey,
                  timeSlotId: currentSlot.timeSlotId || currentSlot._id,
                  startTime: currentSlot.startTime,
                  endTime: currentSlot.endTime,
                },
          );
        }
      })
      .catch((err) => {
        if (isCurrent) setSlotsError(err);
      })
      .finally(() => {
        if (isCurrent) setIsLoadingSlots(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [
    open,
    order?.status,
    order?.siteVisitStatus,
    order?.requiresSiteVisit,
    order?.fulfillmentGroups,
    order?.product,
    order?.items,
    order?.variant,
    order?.address,
    order?.addressId,
    orderStatuses,
    visit?.status,
    visit?.visitType,
    visit?.scheduledStart,
    targetOrderId,
    confirmValues.date,
  ]);

  const resolvedCustomer = useMemo(() => {
    const raw = visit?.customer || order?.customer || order?.customerId;
    if (raw && typeof raw === "object" && raw.fullName) return raw;
    return customers[refId(raw)] || raw || null;
  }, [visit, order, customers]);

  const resolvedAddress = useMemo(() => {
    const raw = visit?.address || order?.address || order?.addressId;
    if (raw && typeof raw === "object" && (raw.city || raw.street || raw.doorNo)) return raw;
    return fetchedAddress || addresses[refId(raw)] || raw || null;
  }, [visit, order, addresses, fetchedAddress]);

  const orderNumber =
    order?.orderNumber ||
    visit?.order?.orderNumber ||
    visit?.subscription?.subscriptionNumber ||
    visit?.serviceNumber ||
    "—";

  const allFulfillmentGroups = Array.isArray(order?.fulfillmentGroups) ? order.fulfillmentGroups : [];
  const siteVisitGroup = allFulfillmentGroups.find((group) => group.type === "SITE_VISIT");
  const hasSiteVisitFlow = Boolean(
    order?.requiresSiteVisit ||
    siteVisitGroup ||
    order?.items?.some((item) => item.scheduleGroupKey === "SITE_VISIT") ||
    primaryVisit?.visitType === "SITE_VISIT",
  );
  const fulfillmentGroups =
    order?.requiresSiteVisit || siteVisitGroup
      ? allFulfillmentGroups.filter((group) => group.type !== "DELIVERY")
      : allFulfillmentGroups;
  const hasFulfillmentGroupCards = fulfillmentGroups.length > 0;
  const scheduleGroup =
    siteVisitGroup || fulfillmentGroups.find((group) => group.type === "DELIVERY");
  const scheduleIsConfirmed =
    scheduleGroup?.status === "SCHEDULED" || String(order?.status || "").toUpperCase() === "CONFIRMED";
  const confirmedScheduleDate =
    scheduleGroup?.date ||
    (hasSiteVisitFlow
      ? order?.siteVisitDate
      : order?.preferredDeliveryDate || order?.installationDate);
  const confirmedScheduleStart =
    scheduleGroup?.startTime ||
    (hasSiteVisitFlow
      ? order?.siteVisitStartTime
      : order?.preferredStartTime || order?.installationStartTime);
  const confirmedScheduleEnd =
    scheduleGroup?.endTime ||
    (hasSiteVisitFlow
      ? order?.siteVisitEndTime
      : order?.preferredEndTime || order?.installationEndTime);
  const confirmedScheduleTime =
    formatSlotTimeLabel({ startTime: confirmedScheduleStart, endTime: confirmedScheduleEnd }) ||
    "Time not assigned";
  const trackingFlow = hasSiteVisitFlow ? "SITE_VISIT" : "ORDER";
  const initialTrackingStatus =
    orderStatuses.find((status) =>
      status.trackingSteps?.some((step) => step.flow === trackingFlow && step.sequence === 0),
    )?.code || orderStatuses.find((status) => status.isInitial)?.code;
  const trackingStatus = String(
    (hasSiteVisitFlow
      ? siteVisitGroup
        ? getFulfillmentGroupStatus(order, siteVisitGroup, orderStatuses)
        : order?.siteVisitStatus
      : order?.status) ||
      visit?.status ||
      order?.status ||
      initialTrackingStatus ||
      "",
  ).toUpperCase();
  const currentStatusConfig = orderStatuses.find((status) => status.code === trackingStatus);
  const activeStatuses = orderStatuses.filter((status) => status.isActive !== false);
  const allowedStatusCodes = currentStatusConfig?.allowedTransitions?.length
    ? [trackingStatus, ...currentStatusConfig.allowedTransitions]
    : activeStatuses.map((status) => status.code);
  const visibleStatuses = orderStatuses.filter(
    (status) =>
      allowedStatusCodes.includes(status.code) &&
      (status.isActive !== false || status.code === trackingStatus),
  );
  const currentStatusIsListed = visibleStatuses.some((status) => status.code === trackingStatus);
  const statusMeta = getStatusThemeMeta(theme, trackingStatus, orderStatuses);
  const StatusIcon = statusMeta.Icon;
  const orderProgress = useMemo(
    () => computeOrderProgress(order, primaryVisit, hasSiteVisitFlow, orderStatuses),
    [order, primaryVisit, hasSiteVisitFlow, orderStatuses]
  );

  const items = useMemo(() => {
    if (Array.isArray(order?.items) && order.items.length > 0) {
      const orderItems = order.items.map((item, idx) => {
        const pRaw = item.productId;
        const prod =
          pRaw && typeof pRaw === "object" && (pRaw.productName || pRaw.name)
            ? pRaw
            : products[refId(pRaw)] || visit?.product;

        const title =
          prod?.productName ||
          prod?.name ||
          (order?.requiresSiteVisit ? "Site Inspection Product" : "Product Order");

        return {
          id: item._id || idx,
          title,
          imageUrl: prod?.imageUrl || null,
          code: prod?.productCode || `ITEM-${idx + 1}`,
          quantity: item.quantity || 1,
          unitPrice: item.unitPrice ?? item.totalAmount ?? 0,
          totalPrice: item.totalAmount ?? item.unitPrice ?? 0,
          taxAmount: item.taxAmount ?? 0,
          pricePending: Boolean(item.pricePending),
          scheduleGroupKey: item.scheduleGroupKey,
          requiresSiteVisit: Boolean(prod?.requiresSiteVisit || item.scheduleGroupKey === "SITE_VISIT"),
          variantSkillIds: Array.isArray(item.variantId?.skillIds)
            ? item.variantId.skillIds.map(refId).filter(Boolean)
            : [],
        };
      });
      if (
        hasFulfillmentGroupCards ||
        (primaryVisit?.visitType !== "SITE_VISIT" && primaryVisit?.type !== "SITE_VISIT")
      ) {
        return orderItems;
      }
      const siteVisitGroupKey =
        primaryVisit.scheduleGroupKey ||
        order?.fulfillmentGroups?.find((group) => group.type === "SITE_VISIT")?.key ||
        "SITE_VISIT";
      return orderItems.filter(
        (item) =>
          item.scheduleGroupKey === siteVisitGroupKey ||
          (!item.scheduleGroupKey && item.requiresSiteVisit),
      );
    }

    const pRaw = order?.product || visit?.product;
    const prod =
      pRaw && typeof pRaw === "object" && (pRaw.productName || pRaw.name)
        ? pRaw
        : products[refId(pRaw)] || pRaw;

    const fallbackTitle =
      prod?.productName ||
      prod?.name ||
      (primaryVisit?.visitType === "SITE_VISIT" ? "Site Inspection & Measurement" : "Product / Service");

    return [
      {
        id: primaryVisit?._id || order?._id || "primary-item",
        title: fallbackTitle,
        imageUrl: prod?.imageUrl || null,
        code: prod?.productCode || orderNumber,
        quantity: order?.quantity || 1,
        unitPrice: order?.unitPrice ?? order?.subtotal ?? order?.totalAmount ?? 0,
        totalPrice: order?.totalAmount ?? order?.unitPrice ?? 0,
        taxAmount: order?.taxAmount ?? 0,
        pricePending: Boolean(order?.requiresSiteVisit && !order?.totalAmount),
        requiresSiteVisit: Boolean(prod?.requiresSiteVisit || order?.requiresSiteVisit),
      },
    ];
  }, [order, products, visit, primaryVisit, orderNumber, hasFulfillmentGroupCards]);

  const hasSiteVisitProduct = items.some((item) => item.requiresSiteVisit);
  const scheduledDateValue =
    primaryVisit?.scheduledStart ||
    order?.installationDate ||
    order?.preferredDeliveryDate ||
    order?.siteVisitDate ||
    order?.fulfillmentGroups?.[0]?.date ||
    null;

  const totalItemCount = items.reduce((sum, item) => sum + Number(item.quantity || 1), 0);
  const subtotal = Number(order?.subtotal ?? order?.unitPrice ?? 0);
  const taxAmount = Number(
    order?.taxAmount ?? (Number(order?.cgstAmount || 0) + Number(order?.sgstAmount || 0))
  );
  const totalAmount = Number(order?.totalAmount ?? subtotal + taxAmount);
  const discountValue = Number(discountAmount) || 0;
  const adjustmentsDirty = discountValue !== Number(order?.discountAmount || 0);
  const adjustedTotal = Math.max(0, Math.round(totalAmount - discountValue));
  const siteVisitStatus = siteVisitGroup
    ? getFulfillmentGroupStatus(order, siteVisitGroup, orderStatuses)
    : String(order?.siteVisitStatus || trackingStatus).toUpperCase();
  const siteVisitStatusSequence = orderStatuses
    .flatMap((status) =>
      (status.trackingSteps || [])
        .filter((step) => step.flow === "SITE_VISIT")
        .map((step) => ({ code: status.code, sequence: step.sequence })),
    )
    .find((step) => step.code === siteVisitStatus)?.sequence;
  const quoteStageReached = Number.isFinite(siteVisitStatusSequence) && siteVisitStatusSequence >= 2;
  const siteVisitQuoteAmount = Number(order?.siteVisitReport?.quotedAmount || 0);
  const hasSavedSiteVisitQuote = siteVisitQuoteAmount > 0;
  const showFinancialSummary = !hasSiteVisitFlow || hasSavedSiteVisitQuote;
  const canEnterSiteVisitQuote =
    hasSiteVisitFlow && quoteStageReached && !hasSavedSiteVisitQuote && canWrite && Boolean(targetOrderId);
  const showOrderActions =
    !hasFulfillmentGroupCards &&
    (Boolean(visit) ||
      (canWrite && Boolean(targetOrderId) && !isTerminalOrderStatus(trackingStatus, orderStatuses)));
  const showPaymentSummary = showFinancialSummary || (hasSiteVisitFlow && quoteStageReached);
  const hasPendingSiteVisitQuote =
    items.some((item) => item.requiresSiteVisit && item.pricePending) && !hasSavedSiteVisitQuote;
  const invoiceObj = invoiceBundle?.invoice || null;
  const payments = invoiceBundle?.payments || order?.payments || [];
  const installmentPaidAmount = payments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0,
  );
  const paidAmount = Math.max(
    Number(invoiceObj?.amountPaid || 0),
    Number(order?.paidAmount || order?.amountReceived || 0),
    installmentPaidAmount,
  );
  const isFullyPaid =
    String(order?.paymentStatus || "").toUpperCase() === "PAID" ||
    String(invoiceObj?.status || "").toUpperCase() === "PAID" ||
    paidAmount >= adjustedTotal;
  const balanceDue = isFullyPaid ? 0 : Math.max(0, adjustedTotal - paidAmount);
  const resolvedPaymentStatus = isFullyPaid
    ? "PAID"
    : paidAmount > 0
      ? "PARTIAL"
      : "PENDING";
  const isCancelledOrder = String(order?.status || trackingStatus).toUpperCase() === "CANCELLED";
  const refundStatus = String(order?.refundStatus || "").toUpperCase();
  const displayPaymentStatus =
    isCancelledOrder && refundStatus === "PROCESSED" ? "REFUNDED" : resolvedPaymentStatus;
  const showRefundStatus = isCancelledOrder && paidAmount > 0 && Boolean(refundStatus);
  const showRefundStep = isCancelledOrder && isFullyPaid && paidAmount > 0 && Boolean(refundStatus);
  const displayProgress = showRefundStep
    ? addRefundStep(orderProgress, refundStatus, order?.updatedAt)
    : orderProgress;
  const { steps, activeIndex, isCancelled, progressPercent } = displayProgress;
  const canCollectPayment =
    Boolean(invoiceObj || hasSavedSiteVisitQuote || (!hasSiteVisitFlow && items.length > 0));
  const showQuantityColumn = items.some((item) => !item.requiresSiteVisit);

  const handleRecordPayment = async () => {
    if (!targetOrderId || !installmentMethod || Number(installmentAmount) <= 0) return;
    try {
      setRecordingPayment(true);
      await recordOrderPayment(targetOrderId, {
        paymentMethod: installmentMethod,
        amount: Number(installmentAmount),
        transactionReference: installmentReference.trim() || undefined,
      });
      const refreshed = await getOrderInvoice(targetOrderId);
      setInvoiceBundle(refreshed?.data || refreshed);
      setInstallmentAmount("");
      setInstallmentReference("");
      notify("Payment recorded successfully.", "success");
      refresh?.();
    } catch (error) {
      notify(error?.response?.data?.message || error?.message || "Unable to record payment.", "error");
    } finally {
      setRecordingPayment(false);
    }
  };

  const handleSaveAdjustments = async () => {
    if (!targetOrderId || !canWrite || savingAdjustments || isFullyPaid || isCancelledOrder) return;
    try {
      setSavingAdjustments(true);
      const response = await updateOrderPaymentAdjustments(targetOrderId, {
        discountAmount: discountValue,
      });
      const updatedOrder = response?.data || response;
      if (updatedOrder?._id) {
        setFetchedDetail((previous) => (previous?.order ? { ...previous, order: updatedOrder } : updatedOrder));
      }
      notify("Payment adjustments saved successfully.", "success");
      refresh?.();
    } catch (error) {
      notify(error?.response?.data?.message || error?.message || "Unable to save payment adjustments.", "error");
    } finally {
      setSavingAdjustments(false);
    }
  };

  const handleRefundStatusChange = async (event) => {
    const nextRefundStatus = event.target.value;
    if (!targetOrderId || !canWrite || savingRefundStatus) return;
    try {
      setSavingRefundStatus(true);
      const response = await updateOrder(targetOrderId, { refundStatus: nextRefundStatus });
      const updatedOrder = response?.data || response;
      if (!updatedOrder?._id) {
        throw new Error("The backend did not return the updated order.");
      }
      setFetchedDetail((previous) =>
        previous?.order ? { ...previous, order: updatedOrder } : updatedOrder,
      );
      notify("Refund status updated.", "success");
      refresh?.();
    } catch (error) {
      notify(error?.response?.data?.message || error?.message || "Unable to update refund status.", "error");
    } finally {
      setSavingRefundStatus(false);
    }
  };

  const handleSaveSiteVisitQuote = async () => {
    const quotedAmount = Number(siteVisitQuoteInput);
    if (!targetOrderId || !Number.isFinite(quotedAmount) || quotedAmount <= 0) {
      notify("Enter a quote amount greater than zero.", "error");
      return;
    }

    try {
      setSavingSiteVisitQuote(true);
      const response = await updateOrderSiteVisitQuote(targetOrderId, { quotedAmount });
      const updatedOrder = response?.data || response?.order || response;
      if (!updatedOrder?._id) {
        throw new Error("The backend did not return the updated order.");
      }
      setFetchedDetail((previous) =>
        previous?.order ? { ...previous, order: updatedOrder } : updatedOrder,
      );
      setInvoiceBundle(null);
      setSiteVisitQuoteInput(String(updatedOrder.siteVisitReport?.quotedAmount ?? quotedAmount));
      notify("Site-visit quote saved.", "success");
      refresh?.();
    } catch (error) {
      notify(error?.response?.data?.message || error?.message || "Unable to save site-visit quote.", "error");
    } finally {
      setSavingSiteVisitQuote(false);
    }
  };

  const handleAssignTechnician = async () => {
    if (!selectedTechId) return;
    setTechnicianMenuOpen(false);
    try {
      setAssigning(true);
      if (visit?._id && !targetOrderId) {
        await allocateVisit(visit._id, { technicianId: selectedTechId });
      } else if (targetOrderId) {
        const res = await assignOrderTechnician(targetOrderId, { technicianId: selectedTechId });
        const updatedOrder = res?.data;
        if (updatedOrder) {
          setFetchedDetail((prev) => (prev?.order ? { ...prev, order: updatedOrder } : updatedOrder));
          if (updatedOrder.status) setSelectedStatus(updatedOrder.status);
        }
      }
      notify("Technician assigned successfully.", "success");
      refresh?.();
    } catch (error) {
      notify(error?.response?.data?.message || error?.message || "Failed to assign technician.", "error");
    } finally {
      setAssigning(false);
    }
  };

  const handleFulfillmentGroupUpdate = async (groupKey, payload, actionLabel, groupType) => {
    if (!targetOrderId || !groupKey) return;
    try {
      if (payload.technicianId) setAssigning(true);
      if (payload.status) setStatusUpdating(true);
      const response = await updateOrderFulfillmentGroup(targetOrderId, groupKey, payload, groupType);
      const updatedOrder = response?.data;
      if (!updatedOrder?._id) {
        throw new Error("The backend did not return the updated order.");
      }
      if (payload.status) {
        const updatedGroup = (updatedOrder.fulfillmentGroups || []).find(
          (group) =>
            (group.key && String(group.key).toUpperCase() === String(groupKey).toUpperCase()) ||
            (group.type && String(group.type).toUpperCase() === String(groupType).toUpperCase()),
        );
        const persistedStatus =
          String(groupType).toUpperCase() === "SITE_VISIT"
            ? updatedOrder.siteVisitStatus || updatedGroup?.status || updatedOrder.status
            : updatedGroup?.status || updatedOrder.status;
        if (String(persistedStatus || "").toUpperCase() !== String(payload.status).toUpperCase()) {
          throw new Error("The backend did not persist the requested fulfillment status.");
        }
      }
      setFetchedDetail((previous) =>
        previous?.order ? { ...previous, order: updatedOrder } : updatedOrder,
      );
      if (
        (String(groupType).toUpperCase() === "SITE_VISIT" ||
          updatedOrder.fulfillmentGroups?.length === 1) &&
        updatedOrder.status
      ) {
        setSelectedStatus(updatedOrder.status);
      }
      notify(`${actionLabel} successfully.`, "success");
      refresh?.();
    } catch (error) {
      notify(
        error?.response?.data?.message || error?.message || `Failed to ${actionLabel.toLowerCase()}.`,
        "error",
      );
    } finally {
      setAssigning(false);
      setStatusUpdating(false);
    }
  };

  const handleAssignFulfillmentGroup = (groupKey, technicianId, groupType) =>
    handleFulfillmentGroupUpdate(groupKey, { technicianId }, "Technician assigned", groupType);

  const handleUpdateFulfillmentGroupStatus = (groupKey, status, groupType) =>
    handleFulfillmentGroupUpdate(groupKey, { status }, "Fulfillment status updated", groupType);

  const handleStatusUpdate = async () => {
    const targetId = order?._id || targetOrderId;
    if (!targetId || !selectedStatus || selectedStatus === trackingStatus) return;
    setStatusMenuOpen(false);
    try {
      setStatusUpdating(true);
      setStatusSaveError("");
      const statusToSave = String(selectedStatus).trim().toUpperCase();
      const response = await patchOrderStatus(targetId, { status: statusToSave });
      const savedOrder = response?.data || response;
      const savedStatus = savedOrder?.status;
      const completionHeldForPayment =
        statusToSave === "COMPLETED" && savedStatus === "PAYMENT_PENDING";
      if (!savedStatus || (savedStatus !== statusToSave && !completionHeldForPayment)) {
        throw new Error("The backend did not confirm the requested order status.");
      }
      setSelectedStatus(savedStatus);
      statusSelectionTouched.current = false;
      notify(
        completionHeldForPayment
          ? "Fulfillment is complete. The order will be marked completed after payment."
          : "Order status updated.",
        "success",
      );
      setFetchedDetail((prev) => {
        if (!prev) return { ...order, ...savedOrder, status: savedStatus };
        return prev.order
          ? { ...prev, order: { ...prev.order, ...savedOrder, status: savedStatus } }
          : { ...prev, ...savedOrder, status: savedStatus };
      });
      refresh?.();
    } catch (error) {
      const message =
        error?.response?.data?.message || error?.message || "Failed to update order status.";
      setStatusSaveError(message);
      notify(message, "error");
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleConfirmOrder = async () => {
    const targetId = order?._id || targetOrderId;
    if (!targetId || !confirmValues.slotKey || !confirmValues.timeSlotId || !confirmValues.startTime || !confirmValues.endTime) return;
    try {
      setConfirming(true);
      const { slotKey, ...schedule } = confirmValues;
      const response = await confirmOrder(targetId, schedule);
      const savedOrder =
        response?.data?.data ||
        response?.data?.order ||
        response?.data ||
        response?.order ||
        response;
      if (savedOrder && typeof savedOrder === "object") {
        const confirmedOrder = { ...savedOrder, status: savedOrder.status || "CONFIRMED" };
        setFetchedDetail((previous) =>
          previous?.order
            ? { ...previous, order: { ...previous.order, ...confirmedOrder } }
            : { ...(previous || order), ...confirmedOrder },
        );
        setSelectedStatus(confirmedOrder.status);
      }
      notify({ severity: "success", message: COMMON.SUCCESS });
      refresh?.();
    } catch (error) {
      notify({ severity: "error", message: error?.message || "Failed to confirm order." });
    } finally {
      setConfirming(false);
    }
  };

  const handleGenerateInvoice = async () => {
    const targetId = order?._id || targetOrderId;
    if (!targetId) return;
    try {
      setGeneratingInvoice(true);
      const result = await generateOrderInvoice(targetId, order);
      setInvoiceBundle(
        result?.data?.invoice
          ? result.data
          : { invoice: result?.data || null, payments: [] }
      );
      notify("Invoice is ready.", "success");
    } catch (error) {
      notify(error?.message || "Unable to generate invoice.", "error");
    } finally {
      setGeneratingInvoice(false);
    }
  };

  if (!visit && !directOrder) return null;

  return (
    <>
      <Drawer
        open={open}
        onClose={onClose}
        anchor="right"
        slotProps={{
          backdrop: {
            sx: {
              backdropFilter: "blur(5px)",
              backgroundColor: alpha(theme.palette.common.black, 0.42),
            },
          },
        }}
        PaperProps={{
          sx: {
            width: { xs: "100%", sm: 760, md: 880 },
            maxWidth: "100vw",
            height: "100%",
            borderRadius: { xs: 0, sm: "16px 0 0 16px" },
            bgcolor: "background.paper",
            border: `1px solid ${theme.palette.divider}`,
            boxShadow: theme.palette.shadows?.card || "0 20px 56px rgba(0, 0, 0, 0.16)",
            overflow: "hidden",
            overflowY: "auto",
          },
        }}
      >
        {/* Top Drawer Close Bar */}
        <Box
          sx={{
            px: { xs: 2.5, sm: 4 },
            pt: 2.25,
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
          }}
        >
          <IconButton
            onClick={onClose}
            size="small"
            aria-label="Close order tracking"
            sx={{
              bgcolor: alpha(theme.palette.primary.main, 0.08),
              color: "text.secondary",
              transition: "transform 180ms ease, background-color 180ms ease, color 180ms ease",
              "&:hover": {
                transform: "rotate(90deg)",
                bgcolor: alpha(theme.palette.primary.main, 0.16),
                color: "primary.main",
              },
            }}
          >
            <Close fontSize="small" />
          </IconButton>
        </Box>

        <Box sx={{ px: { xs: 2.5, sm: 4.5 }, pb: 4 }}>
          <Box sx={{ textAlign: "left", mb: 3.25 }}>
            <Typography
              variant="h4"
              sx={{
                fontWeight: 800,
                letterSpacing: "-0.02em",
                color: "text.primary",
              }}
            >
              Order Tracking
            </Typography>
          </Box>

          {/* Order Details Header + Invoice Preview CTA */}
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 1.5,
              mb: 2,
            }}
          >
            <Stack direction="row" spacing={1.25} alignItems="center">
              <Typography variant="h6" sx={{ fontWeight: 750, color: "text.primary" }}>
                Order Details
              </Typography>
              {loadingDetails ? <CircularProgress size={16} /> : null}
            </Stack>

            <Stack direction="row" spacing={1} alignItems="center">
              {canWrite && onCancelOrder && !isTerminalOrderStatus(trackingStatus, orderStatuses) ? (
                <Button
                  variant="outlined"
                  color="error"
                  onClick={() => onCancelOrder(order)}
                  sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 700 }}
                >
                  {ORDERS.CANCEL}
                </Button>
              ) : null}
              <Button
                variant="contained"
                startIcon={<VisibilityOutlined />}
                onClick={() => setInvoicePreviewOpen(true)}
                sx={{
                  borderRadius: "10px",
                  px: 2.5,
                  py: 0.95,
                  fontWeight: 700,
                  textTransform: "none",
                  background: theme.palette.gradients?.brand || theme.palette.primary.main,
                  boxShadow: `0 6px 18px ${alpha(theme.palette.primary.main, 0.28)}`,
                  transition: "transform 180ms ease, box-shadow 180ms ease",
                  "&:hover": {
                    transform: "translateY(-1px)",
                    boxShadow: `0 10px 24px ${alpha(theme.palette.primary.main, 0.36)}`,
                  },
                }}
              >
                Preview Invoice
              </Button>
            </Stack>
          </Box>

          {/* 5-Column Metadata Strip */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(5, 1fr)" },
              gap: 2,
              py: 2.25,
              px: 0.5,
              borderTop: `1px solid ${theme.palette.divider}`,
              borderBottom: `1px solid ${theme.palette.divider}`,
              mb: 3.5,
            }}
          >
            <Box>
              <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mb: 0.5 }}>
                Order Number
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 750, color: "text.primary" }}>
                #{orderNumber}
              </Typography>
            </Box>

            <Box>
              <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mb: 0.5 }}>
                Order Placed
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 750, color: "text.primary" }}>
                {formatShortDate(order?.createdAt || primaryVisit?.createdAt)}
              </Typography>
            </Box>

            <Box>
              <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mb: 0.5 }}>
                {isTerminalOrderStatus(trackingStatus, orderStatuses) ? statusMeta.label : "Scheduled Date"}
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 750, color: "text.primary" }}>
                {formatShortDate(order?.deliveredAt || primaryVisit?.completedAt || scheduledDateValue)}
              </Typography>
            </Box>

            <Box>
              <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mb: 0.5 }}>
                No of Items
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 750, color: "text.primary" }}>
                {totalItemCount} {totalItemCount === 1 ? "item" : "items"}
              </Typography>
            </Box>

            <Box>
              <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mb: 0.5 }}>
                Status
              </Typography>
              <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.6 }}>
                <StatusIcon sx={{ fontSize: 16, color: statusMeta.color }} />
                <Typography variant="body2" sx={{ fontWeight: 750, color: statusMeta.color }}>
                  {statusMeta.label}
                </Typography>
              </Box>
            </Box>
          </Box>

          <Box sx={{ display: "flex", flexDirection: "column" }}>
            <Box sx={{ order: 2 }}>
              {/* Order Tracking Stepper Section */}
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 1,
                  mb: 1.5,
                }}
              >
            <Typography variant="h6" sx={{ fontWeight: 750, color: "text.primary" }}>
              Order Tracking
            </Typography>
            <Typography variant="body2" sx={{ color: "text.secondary", fontWeight: 600 }}>
              Order ID: <Box component="span" sx={{ color: "primary.main", fontWeight: 750 }}>#{orderNumber}</Box>
            </Typography>
          </Box>

              {hasFulfillmentGroupCards ? (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr)",
                gap: 2,
                mb: 3.5,
              }}
            >
              {fulfillmentGroups.map((group) => (
                <FulfillmentGroupCard
                  key={group.key || group.type}
                  order={order}
                  group={group}
                  items={items}
                  technicians={technicians}
                  orderStatuses={orderStatuses}
                  orderStatusError={orderStatusError}
                  technicianLoadError={technicianLoadError}
                  showRefundStep={showRefundStep}
                  refundStatus={refundStatus}
                  refundDate={order?.updatedAt}
                  canWrite={canWrite && !isTerminalOrderStatus(getFulfillmentGroupStatus(order, group, orderStatuses), orderStatuses)}
                  assigning={assigning}
                  statusUpdating={statusUpdating}
                  onAssign={handleAssignFulfillmentGroup}
                  onStatusUpdate={handleUpdateFulfillmentGroupStatus}
                />
              ))}
            </Box>
          ) : (
          <Box
            sx={{
              p: { xs: 2.25, sm: 3.25 },
              mb: 3.5,
              borderRadius: "14px",
              border: `1px solid ${theme.palette.divider}`,
              bgcolor: theme.palette.surface?.subtle || "background.default",
              overflowX: hasSiteVisitFlow ? "auto" : undefined,
            }}
          >
            <Box
              sx={{
                position: "relative",
                px: { xs: 0, sm: 3 },
                minWidth: hasSiteVisitFlow ? { xs: 760, sm: 880 } : undefined,
              }}
            >
              <Box
                sx={{
                  display: hasSiteVisitFlow ? "block" : { xs: "none", sm: "block" },
                  position: "absolute",
                  top: 16,
                  left: `calc(${50 / steps.length}% + 12px)`,
                  right: `calc(${50 / steps.length}% + 12px)`,
                  height: 3,
                  borderRadius: 99,
                  bgcolor: theme.palette.divider,
                  zIndex: 0,
                }}
              >
                <Box
                  sx={{
                    height: "100%",
                    width: `${progressPercent}%`,
                    borderRadius: 99,
                    bgcolor: isCancelled ? "error.main" : "primary.main",
                    transition: "width 500ms cubic-bezier(0.4, 0, 0.2, 1)",
                  }}
                />
              </Box>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: hasSiteVisitFlow
                    ? `repeat(${steps.length}, minmax(88px, 1fr))`
                    : { xs: "repeat(2, 1fr)", sm: "repeat(4, 1fr)" },
                  gap: 2,
                  position: "relative",
                  zIndex: 1,
                }}
              >
                {steps.map((step, index) => {
                  const isDoneOrActive = index <= activeIndex;
                  const isCurrent = index === activeIndex;
                  const StepIcon = step.Icon;
                  const nodeBg = isCancelled && isDoneOrActive
                    ? theme.palette.error.main
                    : isDoneOrActive
                      ? theme.palette.primary.main
                      : theme.palette.background.paper;
                  const nodeBorder = isCancelled && isDoneOrActive
                    ? theme.palette.error.main
                    : isDoneOrActive
                      ? theme.palette.primary.main
                      : theme.palette.divider;

                  return (
                    <Tooltip key={step.key} title={`${step.label} · ${step.dateLabel || formatShortDate(step.date)}`} arrow>
                      <Box
                        sx={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          textAlign: "center",
                          transition: "transform 200ms ease",
                          "&:hover": { transform: "translateY(-2px)" },
                        }}
                      >
                        <Box
                          sx={{
                            width: 34,
                            height: 34,
                            borderRadius: "50%",
                            display: "grid",
                            placeItems: "center",
                            bgcolor: nodeBg,
                            color: isDoneOrActive
                              ? isCancelled
                                ? theme.palette.error.contrastText
                                : theme.palette.primary.contrastText
                              : "text.secondary",
                            border: `2px solid ${nodeBorder}`,
                            boxShadow: isCurrent
                              ? `0 0 0 4px ${alpha(
                                  isCancelled ? theme.palette.error.main : theme.palette.primary.main,
                                  0.18
                                )}`
                              : "none",
                            fontWeight: 800,
                            fontSize: "0.82rem",
                            mb: 1.25,
                            transition: "all 250ms ease",
                          }}
                        >
                          {isDoneOrActive && !isCurrent ? (
                            <CheckOutlined sx={{ fontSize: 17 }} />
                          ) : isCurrent ? (
                            <StepIcon sx={{ fontSize: 17 }} />
                          ) : (
                            step.stepNumber
                          )}
                        </Box>

                        <Typography
                          variant="body2"
                          sx={{
                            fontWeight: isDoneOrActive ? 750 : 600,
                            color: isCancelled && isDoneOrActive
                              ? "error.main"
                              : isDoneOrActive
                                ? "primary.main"
                                : "text.secondary",
                            lineHeight: 1.3,
                          }}
                        >
                          {step.label}
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{ color: "text.secondary", mt: 0.35, fontSize: "0.74rem" }}
                        >
                          {step.dateLabel || (step.date ? formatShortDate(step.date) : "Pending")}
                        </Typography>
                      </Box>
                    </Tooltip>
                  );
                })}
              </Box>
            </Box>
          </Box>
              )}
            </Box>
            <Box sx={{ order: 1 }}>

          <Box
            sx={{
              mb: 3,
              borderRadius: "14px",
              border: `1px solid ${theme.palette.divider}`,
              bgcolor: theme.palette.surface?.subtle || "background.default",
              overflow: "hidden",
            }}
          >
            <Box sx={{ px: 2.5, py: 1.75, borderBottom: `1px solid ${theme.palette.divider}` }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 750, color: "text.primary" }}>
                Customer details
              </Typography>
            </Box>
            <TableContainer>
              <Table size="small" aria-label="Customer and service address">
                <TableBody>
                  {[
                    ["Customer", resolvedCustomer?.fullName || "Customer"],
                    ["Phone", resolvedCustomer?.mobile || resolvedCustomer?.phone || "Not provided"],
                    ["Service address", formatAddress(resolvedAddress)],
                  ].map(([label, value]) => (
                    <TableRow key={label} sx={{ "&:last-child td, &:last-child th": { borderBottom: 0 } }}>
                      <TableCell
                        component="th"
                        scope="row"
                        sx={{
                          width: { xs: 120, sm: 180 },
                          py: 1.5,
                          px: 2.5,
                          color: "text.secondary",
                          fontWeight: 700,
                          verticalAlign: "top",
                        }}
                      >
                        {label}
                      </TableCell>
                      <TableCell
                        sx={{
                          py: 1.5,
                          px: 2.5,
                          color: "text.primary",
                          fontWeight: label === "Customer" ? 700 : 500,
                          wordBreak: "break-word",
                        }}
                      >
                        {value}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>

          {/* Items from the Order Table */}
          <Typography variant="h6" sx={{ fontWeight: 750, color: "text.primary", mb: 1.5 }}>
            Items from the order
          </Typography>

          <Box
            sx={{
              borderRadius: "14px",
              border: `1px solid ${theme.palette.divider}`,
              overflow: "hidden",
              mb: 3,
            }}
          >
            <Box
              sx={{
                display: { xs: "none", sm: "grid" },
                gridTemplateColumns: showQuantityColumn
                  ? "minmax(0, 2.4fr) 0.8fr 1fr"
                  : "minmax(0, 2.4fr) 1fr",
                gap: 2,
                px: 2.5,
                py: 1.4,
                bgcolor: theme.palette.surface?.subtle || "background.default",
                borderBottom: `1px solid ${theme.palette.divider}`,
              }}
            >
              <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary" }}>
                Product / Service
              </Typography>
              {showQuantityColumn ? (
                <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary", textAlign: "center" }}>
                  Quantity
                </Typography>
              ) : null}
              <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary", textAlign: "right" }}>
                Price
              </Typography>
            </Box>

            {items.map((item, idx) => {
              const visual = getProductVisual(item.title, theme, item.imageUrl);
              const ProductIcon = visual.Icon;
              return (
                <Box
                  key={item.id}
                  sx={{
                    display: "grid",
                    gridTemplateColumns: showQuantityColumn
                      ? { xs: "1fr", sm: "minmax(0, 2.4fr) 0.8fr 1fr" }
                      : { xs: "1fr", sm: "minmax(0, 2.4fr) 1fr" },
                    gap: 2,
                    alignItems: "center",
                    px: 2.5,
                    py: 2,
                    borderBottom: idx < items.length - 1 ? `1px solid ${theme.palette.divider}` : "none",
                    transition: "background-color 160ms ease",
                    "&:hover": {
                      bgcolor: alpha(theme.palette.primary.main, 0.04),
                    },
                  }}
                >
                  <Stack direction="row" spacing={1.75} alignItems="center">
                    <Box
                      sx={{
                        width: 54,
                        height: 54,
                        borderRadius: "10px",
                        overflow: "hidden",
                        flexShrink: 0,
                        bgcolor: visual.bg,
                        border: `1px solid ${theme.palette.divider}`,
                        display: "grid",
                        placeItems: "center",
                      }}
                    >
                      {visual.image ? (
                        <Box
                          component="img"
                          src={visual.image}
                          alt={item.title}
                          onError={(event) => handleProductImageError(event, visual.fallbackImage)}
                          sx={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      ) : (
                        <ProductIcon sx={{ color: visual.accent, fontSize: 26 }} />
                      )}
                    </Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 750, color: "text.primary" }} noWrap>
                        {item.title}
                      </Typography>
                      <Typography variant="caption" sx={{ color: "text.secondary" }}>
                        Code: {item.code}
                      </Typography>
                    </Box>
                  </Stack>

                  {showQuantityColumn ? (
                    <Box sx={{ display: "flex", justifyContent: { xs: "flex-start", sm: "center" } }}>
                      {item.requiresSiteVisit ? null : (
                        <Chip
                          label={`×${String(item.quantity).padStart(2, "0")}`}
                          size="small"
                          variant="outlined"
                          sx={{ fontWeight: 700, fontSize: "0.75rem", borderRadius: "99px" }}
                        />
                      )}
                    </Box>
                  ) : null}

                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 750,
                      color: "text.primary",
                      textAlign: { xs: "left", sm: "right" },
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {item.pricePending ? "Quote Pending" : formatCurrency(item.totalPrice)}
                  </Typography>
                </Box>
              );
            })}
          </Box>
            </Box>
          </Box>

          {scheduleIsConfirmed ? (
            <Box
              sx={{
                p: 2.5,
                mb: 3,
                borderRadius: "14px",
                border: `1px solid ${theme.palette.divider}`,
                bgcolor: theme.palette.surface?.subtle || "background.default",
              }}
            >
              <Typography variant="subtitle1" sx={{ fontWeight: 750, color: "text.primary" }}>
                {items[0]?.title || "Order"} · {hasSiteVisitFlow && quoteStageReached ? "Installation" : hasSiteVisitFlow ? "Site visit" : "Delivery"} schedule
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Confirmed appointment
              </Typography>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" },
                  gap: 1.5,
                  mt: 2,
                }}
              >
                <Box sx={{ p: 1.5, borderRadius: "10px", bgcolor: "background.paper", border: `1px solid ${theme.palette.divider}` }}>
                  <Typography variant="caption" color="text.secondary">Date</Typography>
                  <Typography variant="body2" sx={{ mt: 0.4, fontWeight: 700 }}>
                    {confirmedScheduleDate ? formatShortDate(confirmedScheduleDate) : "Date not assigned"}
                  </Typography>
                </Box>
                <Box sx={{ p: 1.5, borderRadius: "10px", bgcolor: "background.paper", border: `1px solid ${theme.palette.divider}` }}>
                  <Typography variant="caption" color="text.secondary">Time</Typography>
                  <Typography variant="body2" sx={{ mt: 0.4, fontWeight: 700 }}>
                    {confirmedScheduleTime}
                  </Typography>
                </Box>
              </Box>
            </Box>
          ) : canWrite &&
            ["DRAFT", "QUOTED"].includes(trackingStatus) &&
            targetOrderId ? (
            <SchedulePicker
              type={hasSiteVisitFlow ? "SITE_VISIT" : "DELIVERY"}
              title={
                hasSiteVisitFlow
                  ? `${items[0]?.title || "Site visit"} · ${quoteStageReached ? "Installation" : "Site visit"} schedule`
                  : undefined
              }
              itemNames={items.map((item) => item.title).filter(Boolean)}
              schedule={confirmValues}
              slots={slots}
              loading={isLoadingSlots}
              error={slotsError?.message}
              onDateChange={(date) =>
                setConfirmValues((current) => ({
                  ...current,
                  date,
                  slotKey: "",
                  timeSlotId: "",
                  startTime: "",
                  endTime: "",
                }))
              }
              onSlotChange={(slot) =>
                setConfirmValues((current) => ({
                  ...current,
                  slotKey: slot.slotKey,
                  timeSlotId: slot.timeSlotId || slot._id,
                  startTime: slot.startTime,
                  endTime: slot.endTime,
                }))
              }
              actionSection={
                <Button
                  size="small"
                  variant="contained"
                  fullWidth
                  onClick={handleConfirmOrder}
                  disabled={!confirmValues.slotKey || confirming}
                  sx={{ borderRadius: "8px", textTransform: "none", fontWeight: 700 }}
                >
                  {confirming ? "Scheduling…" : trackingStatus === "DRAFT" ? "Schedule Draft" : ORDERS.CONFIRM}
                </Button>
              }
            />
          ) : null}

          {/* Bottom Two-Column Summary Cards */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns:
                !hasSiteVisitFlow &&
                !hasSiteVisitProduct &&
                showOrderActions &&
                showPaymentSummary
                  ? { xs: "1fr", md: "1.15fr 0.85fr" }
                  : "minmax(0, 1fr)",
              alignItems: "stretch",
              gap: 2.5,
            }}
          >
            {showOrderActions ? (
              <Box
                sx={{
                  order: hasSiteVisitFlow ? 2 : 1,
                  p: 2.5,
                  borderRadius: "14px",
                  border: `1px solid ${theme.palette.divider}`,
                  bgcolor: theme.palette.surface?.subtle || "background.default",
                  display: "flex",
                  flexDirection: "column",
                  gap: 1.5,
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 750, color: "text.primary" }}>
                  Order actions
                </Typography>

                {/* Inline Technician Allocation (Orders & Calendar visits) */}
                {!hasFulfillmentGroupCards && (visit || (canWrite && targetOrderId && !isTerminalOrderStatus(trackingStatus, orderStatuses))) ? (
                <Stack spacing={0.75}>
                  <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 700 }}>
                    Technician allocation
                  </Typography>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ sm: "center" }}>
                    <TextField
                      select
                      size="small"
                      fullWidth
                      label="Assign technician"
                      value={selectedTechId}
                      onChange={(e) => setSelectedTechId(e.target.value)}
                      SelectProps={{
                        open: technicianMenuOpen,
                        onOpen: () => setTechnicianMenuOpen(true),
                        onClose: () => setTechnicianMenuOpen(false),
                      }}
                      InputProps={{
                        startAdornment: <EngineeringOutlined sx={{ fontSize: 17, color: "primary.main", mr: 1 }} />,
                      }}
                    >
                      <MenuItem value="" disabled>
                        Select available technician
                      </MenuItem>
                      {technicians.map((tech) => {
                        const unavailable = tech.isAvailable === false || tech.isActive === false;
                        return (
                          <MenuItem
                            key={tech._id}
                            value={tech._id}
                            disabled={unavailable}
                            onClick={() => setTechnicianMenuOpen(false)}
                          >
                            {tech.name}{unavailable ? " (Unavailable)" : ""}
                          </MenuItem>
                        );
                      })}
                    </TextField>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={handleAssignTechnician}
                      disabled={!selectedTechId || assigning || selectedTechId === refId(visit?.technician || order?.technicianId)}
                      sx={{ minWidth: 112, borderRadius: "8px", textTransform: "none", fontWeight: 700, py: 0.95 }}
                    >
                      {assigning ? "Saving…" : (visit?.technician || order?.technicianId) ? "Reassign" : "Assign"}
                    </Button>
                  </Stack>
                </Stack>
                ) : null}

                {/* Inline Order Status Update */}
                {!hasFulfillmentGroupCards && canWrite && targetOrderId && !isTerminalOrderStatus(trackingStatus, orderStatuses) ? (
                <>
                  {orderStatusError ? (
                    <Alert severity="error" variant="outlined" sx={{ mb: 1 }}>
                      {orderStatusError}
                    </Alert>
                  ) : null}
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ sm: "center" }}>
                    <TextField
                      select
                      size="small"
                      fullWidth
                      label={ORDERS.CHANGE_STATUS}
                      value={selectedStatus || trackingStatus}
                      onChange={(e) => {
                        statusSelectionTouched.current = true;
                        setSelectedStatus(e.target.value);
                        setStatusMenuOpen(false);
                        setStatusSaveError("");
                      }}
                      SelectProps={{
                        open: statusMenuOpen,
                        onOpen: () => setStatusMenuOpen(true),
                        onClose: () => setStatusMenuOpen(false),
                      }}
                      disabled={Boolean(orderStatusError) || !orderStatuses.length}
                      InputProps={{
                        startAdornment: <SyncOutlined sx={{ fontSize: 17, color: "primary.main", mr: 1 }} />,
                      }}
                    >
                      {!currentStatusIsListed && trackingStatus ? (
                        <MenuItem value={trackingStatus} disabled>
                          {statusMeta.label}
                        </MenuItem>
                      ) : null}
                      {visibleStatuses.map((status) => (
                        <MenuItem key={status.code} value={status.code}>
                          {status.label || humanize(status.code)}
                        </MenuItem>
                      ))}
                    </TextField>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={handleStatusUpdate}
                      disabled={
                        Boolean(orderStatusError) ||
                        !orderStatuses.length ||
                        !selectedStatus ||
                        selectedStatus === trackingStatus ||
                        statusUpdating
                      }
                      sx={{ minWidth: 112, borderRadius: "8px", textTransform: "none", fontWeight: 700, py: 0.95 }}
                    >
                      {statusUpdating ? "Updating…" : "Update"}
                    </Button>
                  </Stack>
                  {statusSaveError ? (
                    <Alert severity="error" variant="outlined" sx={{ mt: 1 }}>
                      {statusSaveError}
                    </Alert>
                  ) : null}
                </>
                ) : null}
              </Box>
            ) : null}

            {/* Payment and quote details */}
            {showPaymentSummary ? (
              <Box
                sx={{
                  order: hasSiteVisitFlow ? 1 : 2,
                  p: 2.5,
                  borderRadius: "14px",
                  border: `1px solid ${theme.palette.divider}`,
                  bgcolor: theme.palette.surface?.subtle || "background.default",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 1.25,
                }}
              >
                {hasSiteVisitFlow && !hasSavedSiteVisitQuote ? (
                  canEnterSiteVisitQuote ? (
                    <Stack spacing={1.25}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 750 }}>
                        Site-visit quote
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Enter the final quote amount to continue with payment tracking.
                      </Typography>
                      <TextField
                        label="Quote amount (₹)"
                        variant="outlined"
                        type="number"
                        size="small"
                        InputLabelProps={{ shrink: true }}
                        value={siteVisitQuoteInput}
                        onChange={(event) => setSiteVisitQuoteInput(event.target.value)}
                        inputProps={{
                          min: 0.01,
                          step: "0.01",
                          onWheel: (event) => event.currentTarget.blur(),
                        }}
                        sx={{
                          "& input[type=number]": { MozAppearance: "textfield" },
                          "& input[type=number]::-webkit-outer-spin-button, & input[type=number]::-webkit-inner-spin-button": {
                            WebkitAppearance: "none",
                            margin: 0,
                          },
                        }}
                      />
                      <Button
                        variant="contained"
                        size="small"
                        onClick={handleSaveSiteVisitQuote}
                        disabled={savingSiteVisitQuote || !Number.isFinite(Number(siteVisitQuoteInput)) || Number(siteVisitQuoteInput) <= 0}
                      >
                        {savingSiteVisitQuote ? "Saving…" : "Save quote"}
                      </Button>
                    </Stack>
                  ) : (
                    <Alert severity="info" variant="outlined">
                      The site-visit quote has not been recorded yet.
                    </Alert>
                  )
                ) : (
                  <>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="subtitle2" sx={{ fontWeight: 750, color: "text.primary" }}>
                  Payment Summary
                </Typography>
                {invoiceObj ? (
                  <Chip
                    label={invoiceObj.invoiceNumber}
                    size="small"
                    sx={{ fontSize: "0.7rem", fontWeight: 700, bgcolor: alpha(theme.palette.primary.main, 0.12), color: "primary.main" }}
                  />
                ) : canReadInvoices && canWriteInvoices && targetOrderId && totalAmount > 0 && !hasPendingSiteVisitQuote ? (
                  <Button
                    size="small"
                    onClick={handleGenerateInvoice}
                    disabled={generatingInvoice}
                    sx={{ textTransform: "none", fontWeight: 700, p: 0, minWidth: "auto" }}
                  >
                    {generatingInvoice ? "Generating…" : "Generate Invoice"}
                  </Button>
                ) : hasPendingSiteVisitQuote ? (
                  <Typography variant="caption" color="text.secondary">
                    Invoice available after the site-visit quote.
                  </Typography>
                ) : null}
              </Stack>

              <Stack spacing={1.25} sx={{ fontVariantNumeric: "tabular-nums" }}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">
                    Subtotal
                  </Typography>
                  <Typography variant="body2" fontWeight={700}>
                    {formatCurrency(subtotal)}
                  </Typography>
                </Stack>

                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">
                    Tax (CGST + SGST)
                  </Typography>
                  <Typography variant="body2" fontWeight={700}>
                    {formatCurrency(taxAmount)}
                  </Typography>
                </Stack>

                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">
                    Amount Paid
                  </Typography>
                  <Typography variant="body2" fontWeight={700} color="success.main">
                    {formatCurrency(paidAmount)}
                  </Typography>
                </Stack>

                {canWrite && targetOrderId && !isFullyPaid && !isCancelledOrder ? (
                  <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1 }}>
                    <TextField
                      label="Discount"
                      type="number"
                      size="small"
                      value={discountAmount}
                      onChange={(event) => setDiscountAmount(event.target.value)}
                      inputProps={{ min: 0, max: totalAmount, step: "0.01" }}
                    />
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={handleSaveAdjustments}
                      disabled={savingAdjustments || discountValue < 0 || discountValue > totalAmount}
                      sx={{ gridColumn: { xs: "auto", sm: "1 / -1" }, justifySelf: "start" }}
                    >
                      {savingAdjustments ? "Saving…" : "Apply"}
                    </Button>
                  </Box>
                ) : null}

                <Divider />

                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="subtitle1" fontWeight={800} color="text.primary">
                    Payable total
                  </Typography>
                  <Typography variant="subtitle1" fontWeight={800} color="primary.main">
                    {formatCurrency(adjustedTotal)}
                  </Typography>
                </Stack>

                {balanceDue > 0 && !isCancelledOrder ? (
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="caption" color="text.secondary">
                      Balance Due
                    </Typography>
                    <Typography variant="caption" fontWeight={750} color="warning.main">
                      {formatCurrency(balanceDue)}
                    </Typography>
                  </Stack>
                ) : null}
              </Stack>

              {showRefundStatus ? (
                <Box sx={{ p: 1.5, borderRadius: "10px", border: `1px solid ${theme.palette.divider}` }}>
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: { xs: "1fr", sm: "minmax(0, 1fr) minmax(0, 1fr)" },
                      alignItems: "center",
                      columnGap: 2,
                      rowGap: 1.5,
                      mt: 1,
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
                      <Typography variant="body2" color="text.secondary">
                        {refundStatus === "PROCESSED" ? "Refunded amount" : "Amount to refund"}
                      </Typography>
                      <Typography variant="body2" fontWeight={700} sx={{ whiteSpace: "nowrap" }}>
                        {formatCurrency(paidAmount)}
                      </Typography>
                    </Stack>
                    {canWrite && targetOrderId ? (
                      <TextField
                        select
                        label="Status"
                        size="small"
                        fullWidth
                        value={refundStatus}
                        onChange={handleRefundStatusChange}
                        disabled={savingRefundStatus}
                        sx={{ minWidth: 0 }}
                      >
                        <MenuItem value="PENDING">Pending</MenuItem>
                        <MenuItem value="PROCESSED">Refunded</MenuItem>
                      </TextField>
                    ) : (
                      <Chip
                        size="small"
                        label={refundStatus === "PROCESSED" ? "Refunded" : "Pending"}
                        color={refundStatus === "PROCESSED" ? "success" : "warning"}
                        variant="outlined"
                        sx={{ justifySelf: "start" }}
                      />
                    )}
                  </Box>
                </Box>
              ) : null}

              <Chip
                icon={<PaymentsOutlined />}
                label={`Payment status: ${displayPaymentStatus}`}
                color={isFullyPaid ? "success" : "warning"}
                variant="outlined"
                sx={{ alignSelf: "flex-start", fontWeight: 700 }}
              />

              {payments.length ? (
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>
                    Installment history
                  </Typography>
                  <Stack spacing={0.75} sx={{ mt: 0.75 }}>
                    {payments.map((payment, index) => (
                      <Stack key={payment._id || payment.paymentNumber || index} direction="row" justifyContent="space-between" gap={1}>
                        <Typography variant="caption">
                          #{payment.installmentNumber || index + 1} · {installmentLabel(index)}
                        </Typography>
                        <Typography variant="caption" fontWeight={700}>{formatCurrency(payment.amount)}</Typography>
                      </Stack>
                    ))}
                  </Stack>
                </Box>
              ) : null}

              {canCollectPayment && targetOrderId && balanceDue > 0 && canWrite && !isCancelledOrder ? (
                <Box sx={{ mt: 0.5, p: 1.5, borderRadius: "10px", border: `1px solid ${theme.palette.divider}` }}>
                  <Typography variant="caption" fontWeight={750}>Collect next installment</Typography>
                  <Stack spacing={1} sx={{ mt: 1 }}>
                    <TextField
                      label="Amount received (₹)"
                      type="number"
                      size="small"
                      value={installmentAmount}
                      onChange={(event) => {
                        const raw = event.target.value;
                        if (raw === "") {
                          setInstallmentAmount("");
                          return;
                        }
                        const amount = Number(raw);
                        setInstallmentAmount(
                          Number.isFinite(amount)
                            ? String(Math.min(Math.max(amount, 0), balanceDue))
                            : "",
                        );
                      }}
                      inputProps={{ min: 0.01, max: balanceDue, step: "0.01" }}
                      helperText={`Maximum payable: ${formatCurrency(balanceDue)}`}
                    />
                    <TextField select label="Payment method" size="small" value={installmentMethod} onChange={(event) => setInstallmentMethod(event.target.value)}>
                      {paymentMethods.map((method) => <MenuItem key={method._id} value={method.methodName}>{method.methodName}</MenuItem>)}
                    </TextField>
                    {!String(installmentMethod).toLowerCase().includes("cash") ? (
                      <TextField label="Transaction / reference no." size="small" value={installmentReference} onChange={(event) => setInstallmentReference(event.target.value)} />
                    ) : null}
                    <Button variant="contained" size="small" onClick={handleRecordPayment} disabled={recordingPayment || adjustmentsDirty || !installmentMethod || Number(installmentAmount) <= 0 || Number(installmentAmount) > balanceDue}>
                      {recordingPayment ? "Saving…" : "Record installment"}
                    </Button>
                  </Stack>
                </Box>
              ) : null}
                  </>
                )}
            </Box>
            ) : null}
          </Box>
          <Box sx={{ display: "flex", justifyContent: "center", mt: 2 }}>
            <Button
              variant="text"
              onClick={onClose}
              sx={{ borderRadius: "8px", textTransform: "none", fontWeight: 700, color: "primary.main" }}
            >
              Back to List
            </Button>
          </Box>
        </Box>
      </Drawer>

      {/* Printable Invoice Preview */}
      <Dialog
        open={invoicePreviewOpen}
        onClose={() => setInvoicePreviewOpen(false)}
        fullWidth
        maxWidth="md"
        scroll="paper"
        PaperProps={{ sx: { maxHeight: "calc(100% - 32px)", bgcolor: "background.default" } }}
      >
        <DialogTitle
          className="invoice-preview-no-print"
          sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, fontWeight: 800 }}
        >
          Invoice Preview
          <IconButton aria-label="Close invoice preview" onClick={() => setInvoicePreviewOpen(false)}>
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: { xs: 1, sm: 2 }, bgcolor: "grey.100" }}>
          <InvoicePreview
            order={{ ...order, orderNumber, status: trackingStatus }}
            invoice={invoiceObj}
            items={items}
            customer={resolvedCustomer}
            address={resolvedAddress}
          />
        </DialogContent>
        <DialogActions className="invoice-preview-no-print" sx={{ px: 2.5, py: 1.5 }}>
          <Button onClick={() => setInvoicePreviewOpen(false)}>Close</Button>
          <Button
            variant="contained"
            startIcon={<PrintOutlined />}
            onClick={() => window.print()}
          >
            Print / Download PDF
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
