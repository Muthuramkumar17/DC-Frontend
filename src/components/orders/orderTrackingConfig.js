/**
 * @file orderTrackingConfig.js
 * @description Shared theme-aligned status metadata, product visual mapping,
 *   lookup helpers, and 4-step tracking progress computation for Orders.jsx & OrderDetailsDrawer.jsx.
 */
import CancelOutlined from "@mui/icons-material/CancelOutlined";
import CheckCircleOutlined from "@mui/icons-material/CheckCircleOutlined";
import CleaningServicesOutlined from "@mui/icons-material/CleaningServicesOutlined";
import DescriptionOutlined from "@mui/icons-material/DescriptionOutlined";
import EditNoteOutlined from "@mui/icons-material/EditNoteOutlined";
import EngineeringOutlined from "@mui/icons-material/EngineeringOutlined";
import EventAvailableOutlined from "@mui/icons-material/EventAvailableOutlined";
import HandymanOutlined from "@mui/icons-material/HandymanOutlined";
import HourglassTopOutlined from "@mui/icons-material/HourglassTopOutlined";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import LocalShippingOutlined from "@mui/icons-material/LocalShippingOutlined";
import LocationSearchingOutlined from "@mui/icons-material/LocationSearchingOutlined";
import ReceiptLongOutlined from "@mui/icons-material/ReceiptLongOutlined";
import RequestQuoteOutlined from "@mui/icons-material/RequestQuoteOutlined";
import SyncOutlined from "@mui/icons-material/SyncOutlined";
import VerifiedOutlined from "@mui/icons-material/VerifiedOutlined";

import hangerImg from "../../assets/Products/Hanger.jpg";
import shoeRackImg from "../../assets/Products/Shoe_Rack.jpg";
import mosquitoNetImg from "../../assets/Products/Mosquito_Net.jpg";
import deepCleaningImg from "../../assets/Products/Deep_cleaning.jpg";
import { resolveApiAssetUrl } from "../../services/api.js";

export const ORDER_DURATION_MINUTES = 120;

export const ORDER_STATUS_ICONS = {
  DRAFT: DescriptionOutlined,
  PENDING: HourglassTopOutlined,
  SITE_VISIT_PENDING: LocationSearchingOutlined,
  QUOTED: RequestQuoteOutlined,
  CONFIRMED: VerifiedOutlined,
  ASSIGNED: EngineeringOutlined,
  IN_PROGRESS: SyncOutlined,
  COMPLETED: CheckCircleOutlined,
  CANCELLED: CancelOutlined,
};

/** Resolves status labels from backend definitions and colors from the active theme. */
export const getStatusThemeMeta = (theme, status, statusDefinitions = []) => {
  const key = status || "PENDING";
  const definition = statusDefinitions.find((item) => item.code === key);
  const tones = theme?.palette?.statusTones || {};
  const tone = tones[key] || tones.DEFAULT || {
    bg: "#f1f5f9",
    color: "#475569",
    border: "#cbd5e1",
  };
  return {
    label: definition?.label || (status ? String(status).replace(/_/g, " ") : "Unknown status"),
    bg: tone.bg,
    color: tone.color,
    border: tone.border,
    Icon: ORDER_STATUS_ICONS[key] || EditNoteOutlined,
  };
};

/** Maps product metadata to its uploaded image or a local fallback thumbnail. */
export const getProductVisual = (productName = "", theme = null, imageUrl = null) => {
  const lower = String(productName).toLowerCase();
  const uploadedImage = resolveApiAssetUrl(imageUrl);
  const primary = theme?.palette?.primary?.main || "#0E8A7E";
  const secondary = theme?.palette?.secondary?.dark || "#f57c00";
  const info = theme?.palette?.info?.main || "#0277bd";

  if (lower.includes("hanger")) {
    return { image: uploadedImage || hangerImg, Icon: Inventory2Outlined, accent: primary, bg: "rgba(14,138,126, 0.1)" };
  }
  if (lower.includes("shoe")) {
    return { image: uploadedImage || shoeRackImg, Icon: Inventory2Outlined, accent: secondary, bg: "rgba(255, 152, 0, 0.12)" };
  }
  if (lower.includes("mosquito")) {
    return { image: uploadedImage || mosquitoNetImg, Icon: HandymanOutlined, accent: info, bg: "rgba(2, 119, 189, 0.1)" };
  }
  if (lower.includes("clean")) {
    return { image: uploadedImage || deepCleaningImg, Icon: CleaningServicesOutlined, accent: primary, bg: "rgba(14,138,126, 0.1)" };
  }
  return { image: uploadedImage, Icon: Inventory2Outlined, accent: primary, bg: "rgba(14,138,126, 0.1)" };
};

export const formatShortDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const formatSlotTimeLabel = (slot) => {
  if (!slot) return "";
  if (slot.name) return slot.name;
  if (slot.startTime && slot.endTime) return `${slot.startTime} – ${slot.endTime}`;
  return slot.startTime || "";
};

export const refId = (val) => {
  if (!val) return "";
  if (typeof val === "string") return val;
  return String(val._id || val.id || "");
};

const findHistoryDate = (history = [], statuses = []) => {
  const match = (history || []).find((entry) => statuses.includes(entry?.status));
  return match?.changedAt || null;
};

/**
 * Computes the 4-stage tracking model for both the compact Orders table Order Event column
 * and the full Order Tracking modal view.
 */
export const computeOrderProgress = (order = {}, visit = null) => {
  const status = visit?.status && (!order?.status || order?.status === "CONFIRMED")
    ? visit.status
    : order?.status || visit?.status || "PENDING";
  const history = order?.statusHistory || visit?.statusHistory || [];
  const isCancelled = status === "CANCELLED";

  let activeIndex = 0;
  if (status === "COMPLETED") {
    activeIndex = 3;
  } else if (status === "IN_PROGRESS") {
    activeIndex = 2;
  } else if (["CONFIRMED", "ASSIGNED", "QUOTED", "SITE_VISIT_PENDING"].includes(status) || visit?.technician) {
    activeIndex = 1;
  } else if (status === "CANCELLED") {
    activeIndex = Math.max(0, Math.min(3, (history.length || 1) - 1));
  } else {
    activeIndex = 0;
  }

  const placedDate = order?.createdAt || visit?.createdAt || null;
  const scheduledDate =
    visit?.scheduledStart ||
    order?.installationDate ||
    order?.preferredDeliveryDate ||
    order?.siteVisitDate ||
    order?.fulfillmentGroups?.[0]?.date ||
    findHistoryDate(history, ["SITE_VISIT_PENDING", "QUOTED", "CONFIRMED", "ASSIGNED"]) ||
    null;
  const inProgressDate =
    visit?.startedAt ||
    findHistoryDate(history, ["IN_PROGRESS"]) ||
    (activeIndex >= 2 ? scheduledDate : null);
  const completedDate =
    order?.deliveredAt ||
    visit?.completedAt ||
    findHistoryDate(history, ["COMPLETED"]) ||
    null;

  const steps = [
    {
      key: "PLACED",
      stepNumber: 1,
      label: "Order Placed",
      shortLabel: "Placed",
      date: placedDate,
      Icon: ReceiptLongOutlined,
    },
    {
      key: "SCHEDULED",
      stepNumber: 2,
      label: visit?.technician ? "Tech Assigned" : "Scheduled",
      shortLabel: "Scheduled",
      date: scheduledDate,
      Icon: visit?.technician ? EngineeringOutlined : EventAvailableOutlined,
    },
    {
      key: "IN_PROGRESS",
      stepNumber: 3,
      label: "In Progress",
      shortLabel: "In Progress",
      date: inProgressDate,
      Icon: LocalShippingOutlined,
    },
    {
      key: "COMPLETED",
      stepNumber: 4,
      label: isCancelled ? "Cancelled" : "Completed",
      shortLabel: isCancelled ? "Cancelled" : "Completed",
      date: isCancelled ? findHistoryDate(history, ["CANCELLED"]) : completedDate,
      Icon: isCancelled ? CancelOutlined : CheckCircleOutlined,
    },
  ];

  const progressPercent = (activeIndex / 3) * 100;
  return { steps, activeIndex, isCancelled, progressPercent, status };
};
