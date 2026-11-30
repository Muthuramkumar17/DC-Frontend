/**
 * @file OrderDetailsDrawer.jsx
 * @description Unified right-side Order Tracking drawer used by OrderCalendar.jsx (visits)
 *   and Orders.jsx (orders list).
 */
import { useEffect, useMemo, useState } from "react";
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
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { alpha, useTheme } from "@mui/material/styles";

import AccessTimeOutlined from "@mui/icons-material/AccessTimeOutlined";
import CheckOutlined from "@mui/icons-material/CheckOutlined";
import Close from "@mui/icons-material/Close";
import EngineeringOutlined from "@mui/icons-material/EngineeringOutlined";
import LocationOnOutlined from "@mui/icons-material/LocationOnOutlined";
import PersonOutline from "@mui/icons-material/PersonOutline";
import PhoneOutlined from "@mui/icons-material/PhoneOutlined";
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
  recordOrderPayment,
  patchOrderStatus,
} from "../../services/api.js";
import { formatCurrency, humanize, todayIstDate } from "../../utils/format.js";
import InvoicePreview from "./InvoicePreview.jsx";
import {
  computeOrderProgress,
  formatShortDate,
  formatSlotTimeLabel,
  getProductVisual,
  getStatusThemeMeta,
  ORDER_DURATION_MINUTES,
  refId,
} from "./orderTrackingConfig.js";

const formatVariantLabel = (variant) => {
  if (!variant) return "Standard";
  if (Array.isArray(variant.variantCombination) && variant.variantCombination.length) {
    return variant.variantCombination
      .map((entry) => {
        const attribute = entry?.attributeId?.attributeName;
        const value = entry?.valueId?.value || entry?.valueId?.name || entry?.value;
        return attribute && value ? `${attribute}: ${value}` : value;
      })
      .filter(Boolean)
      .join(" · ");
  }
  return variant.variantName || variant.name || "Standard";
};

const formatTimeRange = (start, end) => {
  if (!start) return "";
  const fmt = (val) => {
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };
  const s = fmt(start);
  const e = end ? fmt(end) : "";
  if (!s) return "";
  return e ? `${s} – ${e}` : s;
};

const formatAddress = (address) => {
  if (!address || typeof address !== "object") return "Service address not specified";
  return [
    address.doorNo,
    address.apartmentName,
    address.street,
    address.area,
    address.city,
    address.pincode,
  ]
    .filter(Boolean)
    .join(", ") || "Service address not specified";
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
    customers = {},
    products = {},
    variants = {},
    timeSlots = {},
    addresses = {},
  } = lookups || {};

  const [fetchedDetail, setFetchedDetail] = useState(null);
  const [invoiceBundle, setInvoiceBundle] = useState(null);
  const [technicians, setTechnicians] = useState([]);
  const [orderStatuses, setOrderStatuses] = useState([]);
  const [orderStatusError, setOrderStatusError] = useState("");
  const [selectedTechId, setSelectedTechId] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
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
  const [confirming, setConfirming] = useState(false);
  const [generatingInvoice, setGeneratingInvoice] = useState(false);
  const [invoicePreviewOpen, setInvoicePreviewOpen] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [installmentAmount, setInstallmentAmount] = useState("");
  const [installmentMethod, setInstallmentMethod] = useState("");
  const [installmentReference, setInstallmentReference] = useState("");
  const [recordingPayment, setRecordingPayment] = useState(false);

  const targetOrderId =
    visit?.order?._id ||
    (typeof visit?.order === "string" ? visit.order : "") ||
    directOrder?._id ||
    "";

  useEffect(() => {
    if (!open || (!visit && !directOrder)) return undefined;
    let active = true;

    setSelectedTechId(
      visit?.technician?._id ||
        (typeof visit?.technician === "string" ? visit.technician : "") ||
        directOrder?.technicianId?._id ||
        (typeof directOrder?.technicianId === "string" ? directOrder.technicianId : "") ||
        ""
    );
    setSelectedStatus(directOrder?.status || visit?.order?.status || visit?.status || "");
    setOrderStatusError("");
    setConfirmValues({
      date: todayIstDate(),
      slotKey: "",
      timeSlotId: "",
      startTime: "",
      endTime: "",
    });
    setFetchedDetail(null);
    setInvoiceBundle(null);
    setLoadingDetails(true);

    const requests = [
      listTechnicians({ limit: 100 }).catch(() => ({ data: [] })),
      listOrderStatuses({ includeInactive: true }).catch((error) => ({ data: [], requestError: error })),
      targetOrderId ? getOrder(targetOrderId).catch(() => null) : Promise.resolve(null),
      targetOrderId && canReadInvoices ? getOrderInvoice(targetOrderId).catch(() => null) : Promise.resolve(null),
      canWrite ? listPaymentMethods().catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
    ];

    Promise.all(requests)
      .then(([techRes, statusRes, orderRes, invoiceRes, methodsRes]) => {
        if (!active) return;
        setTechnicians(techRes?.data || techRes?.items || []);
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
        if (resolvedOrder?.status) {
          setSelectedStatus(resolvedOrder.status);
        } else if (statuses.length) {
          setSelectedStatus(statuses.find((status) => status.isInitial)?.code || "");
        }
        if (resolvedOrder?.technicianId && !visit?.technician) {
          setSelectedTechId(refId(resolvedOrder.technicianId));
        }
        if (invoiceRes?.data) {
          setInvoiceBundle(
            invoiceRes.data?.invoice
              ? invoiceRes.data
              : { invoice: invoiceRes.data, payments: [] }
          );
        }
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

  const visitsList = useMemo(() => {
    if (Array.isArray(fetchedDetail?.visits) && fetchedDetail.visits.length) return fetchedDetail.visits;
    if (visit) return [visit];
    return [];
  }, [fetchedDetail, visit]);

  const primaryVisit = visit || visitsList[0] || null;

  // Slots loader when order is DRAFT / QUOTED
  useEffect(() => {
    const product = order?.product || order?.items?.[0]?.productId;
    const productId = refId(product);
    if (!open || !["DRAFT", "QUOTED"].includes(order?.status) || !productId || !confirmValues.date) {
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
      visitType: order.status === "DRAFT" && product?.requiresSiteVisit ? "SITE_VISIT" : "SERVICE",
    })
      .then((slotRes) => {
        if (isCurrent) setSlots((slotRes.data || []).filter((slot) => slot.available));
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
  }, [open, order?.status, order?.product, order?.items, order?.variant, order?.address, order?.addressId, confirmValues.date]);

  const resolvedCustomer = useMemo(() => {
    const raw = visit?.customer || order?.customer || order?.customerId;
    if (raw && typeof raw === "object" && raw.fullName) return raw;
    return customers[refId(raw)] || raw || null;
  }, [visit, order, customers]);

  const resolvedAddress = useMemo(() => {
    const raw = visit?.address || order?.address || order?.addressId;
    if (raw && typeof raw === "object" && (raw.city || raw.street || raw.doorNo)) return raw;
    return addresses[refId(raw)] || raw || null;
  }, [visit, order, addresses]);

  const orderNumber =
    order?.orderNumber ||
    visit?.order?.orderNumber ||
    visit?.subscription?.subscriptionNumber ||
    visit?.serviceNumber ||
    "—";

  const trackingStatus =
    order?.status ||
    visit?.status ||
    orderStatuses.find((status) => status.isInitial)?.code ||
    "PENDING";
  const statusMeta = getStatusThemeMeta(theme, trackingStatus, orderStatuses);
  const StatusIcon = statusMeta.Icon;

  const { steps, activeIndex, isCancelled, progressPercent } = useMemo(
    () => computeOrderProgress(order, primaryVisit),
    [order, primaryVisit]
  );

  const items = useMemo(() => {
    if (Array.isArray(order?.items) && order.items.length > 0) {
      const orderItems = order.items.map((item, idx) => {
        const pRaw = item.productId;
        const prod =
          pRaw && typeof pRaw === "object" && (pRaw.productName || pRaw.name)
            ? pRaw
            : products[refId(pRaw)] || visit?.product;

        const vRaw = item.variantId;
        const variant =
          vRaw && typeof vRaw === "object" && (vRaw.variantCombination || vRaw.variantName || vRaw.name)
            ? vRaw
            : variants[refId(vRaw)] || visit?.variant;

        const title =
          prod?.productName ||
          prod?.name ||
          (order?.requiresSiteVisit ? "Site Inspection Product" : "Product Order");

        return {
          id: item._id || idx,
          title,
          imageUrl: prod?.imageUrl || null,
          code: prod?.productCode || `ITEM-${idx + 1}`,
          variantLabel: formatVariantLabel(variant),
          quantity: item.quantity || 1,
          unitPrice: item.unitPrice ?? item.totalAmount ?? 0,
          totalPrice: item.totalAmount ?? item.unitPrice ?? 0,
          taxAmount: item.taxAmount ?? 0,
          pricePending: Boolean(item.pricePending),
          scheduleGroupKey: item.scheduleGroupKey,
          requiresSiteVisit: Boolean(prod?.requiresSiteVisit),
        };
      });
      if (primaryVisit?.visitType !== "SITE_VISIT" && primaryVisit?.type !== "SITE_VISIT") {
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
        variantLabel: formatVariantLabel(visit?.variant || order?.variant),
        quantity: order?.quantity || 1,
        unitPrice: order?.unitPrice ?? order?.subtotal ?? order?.totalAmount ?? 0,
        totalPrice: order?.totalAmount ?? order?.unitPrice ?? 0,
        taxAmount: order?.taxAmount ?? 0,
        pricePending: Boolean(order?.requiresSiteVisit && !order?.totalAmount),
      },
    ];
  }, [order, products, variants, visit, primaryVisit, orderNumber]);

  const scheduledDateValue =
    primaryVisit?.scheduledStart ||
    order?.installationDate ||
    order?.preferredDeliveryDate ||
    order?.siteVisitDate ||
    order?.fulfillmentGroups?.[0]?.date ||
    null;

  const scheduledTimeValue = useMemo(() => {
    const visitTime = formatTimeRange(primaryVisit?.scheduledStart, primaryVisit?.scheduledEnd);
    if (visitTime) return visitTime;
    const scheduleGroup =
      order?.fulfillmentGroups?.find((group) => group.type === (order?.requiresSiteVisit ? "SITE_VISIT" : "DELIVERY")) ||
      order?.fulfillmentGroups?.[0];
    const startTime =
      order?.installationStartTime ||
      order?.preferredStartTime ||
      order?.siteVisitStartTime ||
      scheduleGroup?.startTime;
    const endTime =
      order?.installationEndTime ||
      order?.preferredEndTime ||
      order?.siteVisitEndTime ||
      scheduleGroup?.endTime;
    if (startTime) return endTime ? `${startTime} – ${endTime}` : startTime;
    const slotRaw =
      order?.preferredTimeSlotId ||
      order?.siteVisitTimeSlotId ||
      order?.fulfillmentGroups?.[0]?.timeSlotId;
    const slot =
      slotRaw && typeof slotRaw === "object" && (slotRaw.name || slotRaw.startTime)
        ? slotRaw
        : timeSlots[refId(slotRaw)];
    return formatSlotTimeLabel(slot) || "Time not assigned";
  }, [primaryVisit, order, timeSlots]);

  const totalItemCount = items.reduce((sum, item) => sum + Number(item.quantity || 1), 0);
  const subtotal = Number(order?.subtotal ?? order?.unitPrice ?? 0);
  const taxAmount = Number(
    order?.taxAmount ?? (Number(order?.cgstAmount || 0) + Number(order?.sgstAmount || 0))
  );
  const totalAmount = Number(order?.totalAmount ?? subtotal + taxAmount);
  const invoiceObj = invoiceBundle?.invoice || null;
  const paidAmount = Number(invoiceObj?.amountPaid ?? order?.paidAmount ?? 0);
  const balanceDue = Math.max(0, totalAmount - paidAmount);
  const payments = invoiceBundle?.payments || order?.payments || [];

  const handleRecordPayment = async () => {
    if (!invoiceObj?._id || !installmentMethod || Number(installmentAmount) <= 0) return;
    try {
      setRecordingPayment(true);
      await recordOrderPayment(invoiceObj._id, {
        paymentMethod: installmentMethod,
        amount: Number(installmentAmount),
        purpose: paidAmount > 0 ? "PARTIAL_PAYMENT" : "BOOKING_ADVANCE",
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

  const handleAssignTechnician = async () => {
    if (!selectedTechId) return;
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

  const handleStatusUpdate = async () => {
    const targetId = order?._id || targetOrderId;
    if (!targetId || !selectedStatus || selectedStatus === trackingStatus) return;
    try {
      setStatusUpdating(true);
      const response = await patchOrderStatus(targetId, { status: selectedStatus });
      const savedOrder = response?.data;
      const savedStatus = savedOrder?.status || selectedStatus;
      setSelectedStatus(savedStatus);
      notify("Order status updated.", "success");
      setFetchedDetail((prev) => {
        if (!prev) return { ...order, ...savedOrder, status: savedStatus };
        return prev.order
          ? { ...prev, order: { ...prev.order, ...savedOrder, status: savedStatus } }
          : { ...prev, ...savedOrder, status: savedStatus };
      });
      refresh?.();
    } catch (error) {
      notify(error?.response?.data?.message || error?.message || "Failed to update order status.", "error");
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
      await confirmOrder(targetId, schedule);
      notify({ severity: "success", message: COMMON.SUCCESS });
      refresh?.();
      onClose?.();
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
      const result = await generateOrderInvoice(targetId);
      setInvoiceBundle({ invoice: result?.data || null, payments: [] });
      notify("Invoice check completed.", "success");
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
                mb: 0.75,
              }}
            >
              Order Tracking
            </Typography>
            <Typography
              variant="body2"
              sx={{
                color: "text.secondary",
                maxWidth: 520,
                mx: "auto",
                lineHeight: 1.55,
              }}
            >
              Track order milestones, scheduled date &amp; time, technician dispatch, and itemized product details.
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
              {canWrite && onCancelOrder && !["CANCELLED", "COMPLETED"].includes(trackingStatus) ? (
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
                {trackingStatus === "COMPLETED" ? "Order Completed" : "Scheduled Date"}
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

          <Box
            sx={{
              p: { xs: 2.25, sm: 3.25 },
              mb: 3.5,
              borderRadius: "14px",
              border: `1px solid ${theme.palette.divider}`,
              bgcolor: theme.palette.surface?.subtle || "background.default",
            }}
          >
            <Box sx={{ position: "relative", px: { xs: 0, sm: 3 } }}>
              <Box
                sx={{
                  display: { xs: "none", sm: "block" },
                  position: "absolute",
                  top: 16,
                  left: "calc(12.5% + 12px)",
                  right: "calc(12.5% + 12px)",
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
                  gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(4, 1fr)" },
                  gap: 2,
                  position: "relative",
                  zIndex: 1,
                }}
              >
                {steps.map((step, index) => {
                  const isDoneOrActive = index <= activeIndex;
                  const isCurrent = index === activeIndex;
                  const StepIcon = step.Icon;
                  const nodeBg = isCancelled && isCurrent
                    ? theme.palette.error.main
                    : isDoneOrActive
                      ? theme.palette.primary.main
                      : theme.palette.background.paper;
                  const nodeBorder = isCancelled && isCurrent
                    ? theme.palette.error.main
                    : isDoneOrActive
                      ? theme.palette.primary.main
                      : theme.palette.divider;

                  return (
                    <Tooltip key={step.key} title={`${step.label} · ${formatShortDate(step.date)}`} arrow>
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
                            color: isDoneOrActive ? theme.palette.primary.contrastText : "text.secondary",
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
                            color: isCancelled && isCurrent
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
                          {step.date ? formatShortDate(step.date) : "Pending"}
                        </Typography>
                      </Box>
                    </Tooltip>
                  );
                })}
              </Box>
            </Box>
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
                gridTemplateColumns: "2.2fr 1.2fr 1fr 0.9fr",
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
              <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary", textAlign: "center" }}>
                Variant / Specs
              </Typography>
              <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary", textAlign: "center" }}>
                Quantity
              </Typography>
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
                    gridTemplateColumns: { xs: "1fr", sm: "2.2fr 1.2fr 1fr 0.9fr" },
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

                  <Box sx={{ textAlign: { xs: "left", sm: "center" } }}>
                    <Typography variant="body2" sx={{ fontWeight: 650, color: "text.primary" }}>
                      {item.variantLabel}
                    </Typography>
                  </Box>

                  <Box sx={{ display: "flex", justifyContent: { xs: "flex-start", sm: "center" } }}>
                    <Chip
                      label={`×${String(item.quantity).padStart(2, "0")}`}
                      size="small"
                      variant="outlined"
                      sx={{ fontWeight: 700, fontSize: "0.75rem", borderRadius: "99px" }}
                    />
                  </Box>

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

          {/* Bottom Two-Column Summary Cards */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "1.15fr 0.85fr" },
              gap: 2.5,
            }}
          >
            {/* Left Card: Customer, Schedule, Dispatch & Status Controls */}
            <Box
              sx={{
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
                Customer, Schedule &amp; Actions
              </Typography>

              <Stack spacing={0.9}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <PersonOutline sx={{ fontSize: 17, color: "primary.main" }} />
                  <Typography variant="body2" sx={{ fontWeight: 700, color: "text.primary" }}>
                    {resolvedCustomer?.fullName || "Customer"}
                  </Typography>
                  {(resolvedCustomer?.mobile || resolvedCustomer?.phone) ? (
                    <Stack direction="row" spacing={0.4} alignItems="center" sx={{ color: "text.secondary" }}>
                      <PhoneOutlined sx={{ fontSize: 14 }} />
                      <Typography variant="caption">
                        {resolvedCustomer?.mobile || resolvedCustomer?.phone}
                      </Typography>
                    </Stack>
                  ) : null}
                </Stack>

                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <LocationOnOutlined sx={{ fontSize: 17, color: "primary.main", mt: 0.2 }} />
                  <Typography variant="caption" sx={{ color: "text.secondary", lineHeight: 1.45 }}>
                    {formatAddress(resolvedAddress)}
                  </Typography>
                </Stack>

                <Stack direction="row" spacing={1} alignItems="center">
                  <AccessTimeOutlined sx={{ fontSize: 17, color: "primary.main" }} />
                  <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 650 }}>
                    {formatShortDate(scheduledDateValue)} · {scheduledTimeValue}
                  </Typography>
                </Stack>
              </Stack>

              <Divider sx={{ my: 0.25 }} />

              {/* Confirm / Schedule Draft or Quoted Order */}
              {canWrite && ["DRAFT", "QUOTED"].includes(trackingStatus) && targetOrderId ? (
                <Stack spacing={1}>
                  <Typography variant="caption" color="text.secondary">
                    Order duration: {ORDER_DURATION_MINUTES} minutes
                  </Typography>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                    <TextField
                      type="date"
                      size="small"
                      fullWidth
                      label={ORDERS.SERVICE_DATE}
                      value={confirmValues.date}
                      onChange={(e) =>
                        setConfirmValues((cur) => ({
                          ...cur,
                          date: e.target.value,
                          slotKey: "",
                          timeSlotId: "",
                          startTime: "",
                          endTime: "",
                        }))
                      }
                      InputLabelProps={{ shrink: true }}
                    />
                    <TextField
                      select
                      size="small"
                      fullWidth
                      label={ORDERS.SERVICE_TIME}
                      value={confirmValues.slotKey}
                      onChange={(e) => {
                        const selectedSlot = slots.find((slot) => slot.slotKey === e.target.value);
                        if (!selectedSlot) return;
                        setConfirmValues((cur) => ({
                          ...cur,
                          slotKey: selectedSlot.slotKey,
                          timeSlotId: selectedSlot.timeSlotId || selectedSlot._id,
                          startTime: selectedSlot.startTime,
                          endTime: selectedSlot.endTime,
                        }));
                      }}
                      disabled={isLoadingSlots}
                      error={Boolean(slotsError)}
                      helperText={slotsError?.message}
                    >
                      <MenuItem value="" disabled>
                        {isLoadingSlots ? "Loading…" : slots.length ? "Select time" : "No slots"}
                      </MenuItem>
                      {slots.map((slot) => (
                        <MenuItem key={slot.slotKey} value={slot.slotKey}>
                          {slot.startTime} – {slot.endTime}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Stack>
                  <Button
                    size="small"
                    variant="contained"
                    onClick={handleConfirmOrder}
                    disabled={!confirmValues.slotKey || confirming}
                    sx={{ borderRadius: "8px", textTransform: "none", fontWeight: 700 }}
                  >
                    {confirming ? "Scheduling…" : trackingStatus === "DRAFT" ? "Schedule Draft" : ORDERS.CONFIRM}
                  </Button>
                </Stack>
              ) : null}

              {/* Inline Technician Allocation (Orders & Calendar visits) */}
              {(visit || (canWrite && targetOrderId && !["COMPLETED", "CANCELLED"].includes(trackingStatus))) ? (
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
                          <MenuItem key={tech._id} value={tech._id} disabled={unavailable}>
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
              {canWrite && targetOrderId && !["COMPLETED", "CANCELLED"].includes(trackingStatus) ? (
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
                      onChange={(e) => setSelectedStatus(e.target.value)}
                      disabled={Boolean(orderStatusError) || !orderStatuses.length}
                      InputProps={{
                        startAdornment: <SyncOutlined sx={{ fontSize: 17, color: "primary.main", mr: 1 }} />,
                      }}
                    >
                      {(() => {
                        const currentCfg = orderStatuses.find((status) => status.code === trackingStatus);
                        const activeStatuses = orderStatuses.filter((status) => status.isActive !== false);
                        const allowedCodes = currentCfg?.allowedTransitions?.length
                          ? [trackingStatus, ...currentCfg.allowedTransitions]
                          : activeStatuses.map((status) => status.code);
                        const visibleStatuses = orderStatuses.filter(
                          (status) =>
                            allowedCodes.includes(status.code) &&
                            (status.isActive !== false || status.code === trackingStatus),
                        );
                        const currentStatusIsListed = visibleStatuses.some((status) => status.code === trackingStatus);
                        return (
                          <>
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
                          </>
                        );
                      })()}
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
                </>
              ) : null}
            </Box>

            {/* Right Card: Financial Breakdown */}
            <Box
              sx={{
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
                ) : canReadInvoices && canWriteInvoices && targetOrderId ? (
                  <Button
                    size="small"
                    onClick={handleGenerateInvoice}
                    disabled={generatingInvoice}
                    sx={{ textTransform: "none", fontWeight: 700, p: 0, minWidth: "auto" }}
                  >
                    {generatingInvoice ? "Checking…" : "Generate Invoice"}
                  </Button>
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

                <Divider />

                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="subtitle1" fontWeight={800} color="text.primary">
                    Total
                  </Typography>
                  <Typography variant="subtitle1" fontWeight={800} color="primary.main">
                    {formatCurrency(totalAmount)}
                  </Typography>
                </Stack>

                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="caption" color="text.secondary">
                    Balance Due
                  </Typography>
                  <Typography variant="caption" fontWeight={750} color={balanceDue > 0 ? "warning.main" : "success.main"}>
                    {formatCurrency(balanceDue)}
                  </Typography>
                </Stack>
              </Stack>

              <Chip
                icon={<PaymentsOutlined />}
                label={`Payment status: ${order?.paymentStatus || (balanceDue <= 0 ? "PAID" : paidAmount > 0 ? "PENDING" : "PENDING")}`}
                color={balanceDue <= 0 ? "success" : "warning"}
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
                          #{payment.installmentNumber || index + 1} · {payment.purpose === "PARTIAL_PAYMENT" ? "Partial payment" : humanize(payment.purpose || "Advance payment")}
                        </Typography>
                        <Typography variant="caption" fontWeight={700}>{formatCurrency(payment.amount)}</Typography>
                      </Stack>
                    ))}
                  </Stack>
                </Box>
              ) : null}

              {invoiceObj && balanceDue > 0 && canWrite ? (
                <Box sx={{ mt: 0.5, p: 1.5, borderRadius: "10px", border: `1px solid ${theme.palette.divider}` }}>
                  <Typography variant="caption" fontWeight={750}>Collect next installment</Typography>
                  <Stack spacing={1} sx={{ mt: 1 }}>
                    <TextField label="Amount received (₹)" type="number" size="small" value={installmentAmount} onChange={(event) => setInstallmentAmount(event.target.value)} inputProps={{ min: 0.01, max: balanceDue, step: "0.01" }} />
                    <TextField select label="Payment method" size="small" value={installmentMethod} onChange={(event) => setInstallmentMethod(event.target.value)}>
                      {paymentMethods.map((method) => <MenuItem key={method._id} value={method._id}>{method.name}</MenuItem>)}
                    </TextField>
                    <TextField label="Transaction / reference no. (optional for Cash)" size="small" value={installmentReference} onChange={(event) => setInstallmentReference(event.target.value)} />
                    <Button variant="contained" size="small" onClick={handleRecordPayment} disabled={recordingPayment || !installmentMethod || Number(installmentAmount) <= 0 || Number(installmentAmount) > balanceDue}>
                      {recordingPayment ? "Saving…" : "Record installment"}
                    </Button>
                  </Stack>
                </Box>
              ) : null}

              <Button
                fullWidth
                variant="text"
                onClick={onClose}
                sx={{
                  mt: 1,
                  borderRadius: "8px",
                  textTransform: "none",
                  fontWeight: 700,
                  color: "primary.main",
                }}
              >
                Back to List
              </Button>
            </Box>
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
