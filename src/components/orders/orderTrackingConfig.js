/**
 * @file orderTrackingConfig.js
 * @description Shared theme-aligned status metadata, product visual mapping,
 *   lookup helpers, and order progress computation for Orders.jsx & OrderDetailsDrawer.jsx.
 */
import CancelOutlined from "@mui/icons-material/CancelOutlined";
import CheckCircleOutlined from "@mui/icons-material/CheckCircleOutlined";
import CleaningServicesOutlined from "@mui/icons-material/CleaningServicesOutlined";
import DescriptionOutlined from "@mui/icons-material/DescriptionOutlined";
import EditNoteOutlined from "@mui/icons-material/EditNoteOutlined";
import EngineeringOutlined from "@mui/icons-material/EngineeringOutlined";
import HandymanOutlined from "@mui/icons-material/HandymanOutlined";
import HourglassTopOutlined from "@mui/icons-material/HourglassTopOutlined";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import LocalShippingOutlined from "@mui/icons-material/LocalShippingOutlined";
import LocationSearchingOutlined from "@mui/icons-material/LocationSearchingOutlined";
import ReceiptLongOutlined from "@mui/icons-material/ReceiptLongOutlined";
import RequestQuoteOutlined from "@mui/icons-material/RequestQuoteOutlined";
import VerifiedOutlined from "@mui/icons-material/VerifiedOutlined";

import hangerImg from "../../assets/Products/Hanger.jpg";
import shoeRackImg from "../../assets/Products/Shoe_Rack.jpg";
import mosquitoNetImg from "../../assets/Products/Mosquito_Net.jpg";
import deepCleaningImg from "../../assets/Products/Deep_cleaning.jpg";
import { resolveApiAssetUrl } from "../../services/api.js";

export const ORDER_DURATION_MINUTES = 120;

const STATUS_ICONS = {
  document: DescriptionOutlined,
  receipt: ReceiptLongOutlined,
  pending: HourglassTopOutlined,
  location: LocationSearchingOutlined,
  quote: RequestQuoteOutlined,
  verified: VerifiedOutlined,
  technician: EngineeringOutlined,
  progress: LocalShippingOutlined,
  completed: CheckCircleOutlined,
  cancelled: CancelOutlined,
};

/** Resolves status labels from backend definitions and colors from the active theme. */
export const getStatusThemeMeta = (theme, status, statusDefinitions = []) => {
  const key = String(status || "").toUpperCase();
  const definition = statusDefinitions.find((item) => item.code === key);
  const tones = theme?.palette?.statusTones || {};
  const tone = tones[key] || tones.DEFAULT || {
    bg: "#f1f5f9",
    color: "#475569",
    border: "#cbd5e1",
  };
  return {
    label: definition?.label || (key ? key.replace(/_/g, " ") : "Unknown status"),
    bg: tone.bg,
    color: tone.color,
    border: tone.border,
    Icon: STATUS_ICONS[definition?.icon] || EditNoteOutlined,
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
    return { image: uploadedImage || hangerImg, fallbackImage: hangerImg, Icon: Inventory2Outlined, accent: primary, bg: "rgba(14,138,126, 0.1)" };
  }
  if (lower.includes("shoe")) {
    return { image: uploadedImage || shoeRackImg, fallbackImage: shoeRackImg, Icon: Inventory2Outlined, accent: secondary, bg: "rgba(255, 152, 0, 0.12)" };
  }
  if (lower.includes("mosquito")) {
    return { image: uploadedImage || mosquitoNetImg, fallbackImage: mosquitoNetImg, Icon: HandymanOutlined, accent: info, bg: "rgba(2, 119, 189, 0.1)" };
  }
  if (lower.includes("clean")) {
    return { image: uploadedImage || deepCleaningImg, fallbackImage: deepCleaningImg, Icon: CleaningServicesOutlined, accent: primary, bg: "rgba(14,138,126, 0.1)" };
  }
  return { image: uploadedImage, fallbackImage: null, Icon: Inventory2Outlined, accent: primary, bg: "rgba(14,138,126, 0.1)" };
};

export const handleProductImageError = (event, fallbackImage) => {
  const image = event.currentTarget;
  if (fallbackImage && image.getAttribute("src") !== fallbackImage) {
    image.setAttribute("src", fallbackImage);
    return;
  }
  image.style.visibility = "hidden";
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

export const formatVariantLabel = (variant, attributes = {}, attributeValues = {}) => {
  if (!variant) return "Standard";
  if (Array.isArray(variant.variantCombination) && variant.variantCombination.length) {
    const label = variant.variantCombination
      .map((entry) => {
        const attributeRef = entry?.attributeId;
        const valueRef = entry?.valueId;
        const attribute =
          attributeRef && typeof attributeRef === "object"
            ? attributeRef
            : attributes[refId(attributeRef)];
        const value =
          valueRef && typeof valueRef === "object"
            ? valueRef
            : attributeValues[refId(valueRef)];
        const attributeName = attribute?.attributeName || entry?.attributeName;
        const valueName = value?.value || value?.name || entry?.value;
        if (attributeName && valueName) return `${attributeName}: ${valueName}`;
        return valueName || "";
      })
      .filter(Boolean)
      .join(" · ");
    return label || variant.displayName || variant.variantName || variant.name || "Standard";
  }
  return variant.displayName || variant.variantName || variant.name || "Standard";
};

const findHistoryDate = (history = [], statuses = []) => {
  const statusCodes = new Set(statuses.map((status) => String(status).toUpperCase()));
  const match = (history || []).find((entry) => statusCodes.has(String(entry?.status || "").toUpperCase()));
  return match?.changedAt || null;
};

export const getFulfillmentGroupStatus = (order = {}, group = {}, statusDefinitions = []) => {
  const storedStatus = String(group.status || "").toUpperCase();
  if (storedStatus && storedStatus !== "SCHEDULED") return storedStatus;
  if (group.type === "SITE_VISIT") {
    const siteVisitStatus = String(order.siteVisitStatus || "").toUpperCase();
    const definition = statusDefinitions.find((status) => status.code === siteVisitStatus);
    const startsSiteVisitFlow = definition?.trackingSteps?.some(
      (step) => step.flow === "SITE_VISIT" && step.sequence === 0,
    );
    if (siteVisitStatus && definition && !startsSiteVisitFlow) return siteVisitStatus;
    const firstSiteVisitStatus = statusDefinitions
      .flatMap((status) =>
        (status.trackingSteps || [])
          .filter((step) => step.flow === "SITE_VISIT" && step.sequence > 0)
          .map((step) => ({ status, step })),
      )
      .sort((left, right) => left.step.sequence - right.step.sequence)[0]?.status.code;
    return firstSiteVisitStatus || order.status || "";
  }
  return (
    order.status ||
    statusDefinitions.find((status) =>
      status.trackingSteps?.some((step) => step.flow === "ORDER" && step.sequence === 0),
    )?.code ||
    ""
  );
};

export const isTerminalOrderStatus = (status, statusDefinitions = []) => {
  const code = String(status || "").toUpperCase();
  return Boolean(statusDefinitions.find((definition) => definition.code === code)?.isTerminal);
};

export const computeOrderProgress = (
  order = {},
  visit = null,
  includeSiteVisitStages = false,
  orderStatuses = [],
) => {
  const statusDefinitions = Array.isArray(orderStatuses) ? orderStatuses : [];
  const flow = includeSiteVisitStages ? "SITE_VISIT" : "ORDER";
  const initialStatus =
    statusDefinitions.find((definition) =>
      definition.trackingSteps?.some((step) => step.flow === flow && step.sequence === 0),
    )?.code || statusDefinitions.find((definition) => definition.isInitial)?.code;
  const siteVisitGroup = order?.fulfillmentGroups?.find((group) => group.type === "SITE_VISIT");
  const flowStatus = includeSiteVisitStages
    ? (siteVisitGroup
        ? getFulfillmentGroupStatus(order, siteVisitGroup, statusDefinitions)
        : order?.siteVisitStatus) || visit?.status
    : order?.status || visit?.status;
  const status = String(
    flowStatus || (includeSiteVisitStages ? initialStatus : order?.status || initialStatus) || "",
  ).toUpperCase();
  // A fulfillment group usually contains technician/in-progress transitions,
  // while the order contains the earlier confirmation transition. Reading only
  // the first non-empty history makes completed steps such as Confirmed appear
  // as Pending even though the stepper has already passed them.
  const historySources = includeSiteVisitStages
    ? [siteVisitGroup?.statusHistory, order?.statusHistory, visit?.statusHistory]
    : [order?.statusHistory, visit?.statusHistory];
  const history = historySources.flatMap((entries) => (Array.isArray(entries) ? entries : []));
  const currentDefinition = statusDefinitions.find((definition) => definition.code === status);
  const isCancelled = Boolean(currentDefinition?.isCancellation);

  const timeline = statusDefinitions
    .flatMap((definition) =>
      (definition.trackingSteps || [])
        .filter((step) => step.flow === flow)
        .map((step) => ({ definition, step })),
    )
    .filter(({ definition }) =>
      isCancelled
        ? definition.isCancellation || !definition.isTerminal
        : !definition.isCancellation,
    )
    .sort(
      (left, right) =>
        left.step.sequence - right.step.sequence ||
        Number(left.definition.displayOrder || 0) - Number(right.definition.displayOrder || 0),
    );

  const currentStep = timeline.find(({ definition: stepDefinition }) => stepDefinition.code === status);
  const completedStepFallbackDate =
    findHistoryDate(history, [status]) ||
    order?.updatedAt ||
    order?.createdAt ||
    visit?.createdAt ||
    null;

  const steps = timeline.map(({ definition, step }, index) => {
    const historyDate = findHistoryDate(history, [definition.code]);
    let date = historyDate;
    if (!date && step.sequence === 0) {
      date = order?.createdAt || visit?.createdAt || null;
    }
    if (!date && flow === "SITE_VISIT" && step.sequence === 1) {
      date = visit?.scheduledStart || siteVisitGroup?.date || order?.siteVisitDate || null;
    }
    if (!date && definition.code === status) {
      date = order?.deliveredAt || visit?.completedAt || order?.createdAt || null;
    }
    // If a legacy order has no explicit history row for an earlier status,
    // keep the completed step dated instead of incorrectly showing Pending.
    if (!date && currentStep && step.sequence < currentStep.step.sequence) {
      date = completedStepFallbackDate;
    }

    return {
      key: definition.code,
      stepNumber: index + 1,
      label: step.label || definition.label || definition.code,
      shortLabel: step.shortLabel || step.label || definition.label || definition.code,
      date,
      Icon: STATUS_ICONS[definition.icon] || EditNoteOutlined,
    };
  });

  let activeIndex = steps.findIndex((step) => step.key === status);
  if (activeIndex < 0) {
    const lastKnownStatus = [...history].reverse().find((entry) =>
      steps.some((step) => step.key === entry?.status),
    );
    activeIndex = lastKnownStatus
      ? steps.findIndex((step) => step.key === lastKnownStatus.status)
      : 0;
  }

  const progressPercent = steps.length > 1
    ? (activeIndex / (steps.length - 1)) * 100
    : 0;
  return { steps, activeIndex: Math.max(0, activeIndex), isCancelled, progressPercent, status };
};
