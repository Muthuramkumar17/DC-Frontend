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
  const tone = tones[definition?.tone] || tones.DEFAULT || {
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

/** Adapts the backend workflow snapshot for presentation without deriving state. */
export const renderBackendWorkflowProgress = (workflow) => {
  if (!workflow || !Array.isArray(workflow.steps)) {
    return null;
  }
  return {
    steps: workflow.steps.map((step, index) => ({
      key: step.code,
      stepNumber: index + 1,
      label: step.label,
      shortLabel: step.shortLabel,
      date: step.date,
      isCompleted: Boolean(step.isCompleted),
      isCurrent: Boolean(step.isCurrent),
      isPending: Boolean(step.isPending),
      Icon: STATUS_ICONS[step.icon] || EditNoteOutlined,
    })),
    isCancelled: Boolean(workflow.isCancelled),
    progressPercent: workflow.progressPercent,
    status: workflow.currentStatus,
  };
};
