/**
 * @file OrderBooking.jsx
 * @description Modern, minimalist 3-step order booking wizard:
 *   - Clean web form with sleek line text fields (bottom border only, no bulky card boxes)
 *   - Error messages rendered via non-intrusive floating tooltips
 *   - Strict grid alignment across all rows
 *   - Theme-based brand color for icons
 *   - Zero outer/inner card wrappers for a modern, airy layout
 *   - Returning customer live detection and autofill
 *   - 3-step flow (Customer & Address -> Service & Schedule -> Payment & Confirmation)
 */
import { Fragment, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Tooltip from "@mui/material/Tooltip";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import DialogTitle from "@mui/material/DialogTitle";
import Paper from "@mui/material/Paper";
import Divider from "@mui/material/Divider";
import InputBase from "@mui/material/InputBase";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import { alpha, useTheme } from "@mui/material/styles";

// Icons use the theme's primary color.
import PersonOutline from "@mui/icons-material/PersonOutline";
import LocationOnOutlined from "@mui/icons-material/LocationOnOutlined";
import LocalMallOutlined from "@mui/icons-material/LocalMallOutlined";
import PaymentOutlined from "@mui/icons-material/PaymentOutlined";
import CheckCircle from "@mui/icons-material/CheckCircle";
import RestartAlt from "@mui/icons-material/RestartAlt";
import ErrorOutline from "@mui/icons-material/ErrorOutline";
import VerifiedOutlined from "@mui/icons-material/VerifiedOutlined";

import { FEATURE_FLAGS } from "../../constants/Content.js";
import { ROUTES } from "../../constants/routes.js";
import {
  createOrderCheckout,
  getAvailableSlots,
  getCatalogOptions,
  listAddresses,
  listCustomers,
  listSkills,
  listTechnicians,
} from "../../services/api.js";
import { useNotifier } from "../../context/NotifierContext.jsx";
import { formatCurrency, idOf, todayIstDate } from "../../utils/format.js";
import BookingShell from "./BookingShell.jsx";
import ProductCatalog from "./ProductCatalog.jsx";
import ProductConfigDialog from "./ProductConfigDialog.jsx";
import ProductConfigurator from "./ProductConfigurator.jsx";
import CartPanel from "./CartPanel.jsx";
import SchedulePicker from "./SchedulePicker.jsx";
import ReviewStep from "./ReviewStep.jsx";
import { ORDER_DURATION_MINUTES } from "./orderTrackingConfig.js";

const ORDER_STEPS = [
  { label: "Customer & address", icon: PersonOutline },
  { label: "Select products", icon: LocalMallOutlined },
  { label: "Schedule & payment", icon: PaymentOutlined },
];
const isServiceProduct = (product) =>
  product?.bookingCategory === "SERVICE" ||
  product?.productType === "SUBSCRIPTION";

const sanitizeDigits = (value, maxLength) =>
  value.replace(/\D/g, "").slice(0, maxLength);
const sanitizeLetters = (value) =>
  value.replace(/[^\p{L}\s.'-]/gu, "");
const sanitizeAddressText = (value) =>
  value.replace(/[^\p{L}\p{N}\s.,\/#-]/gu, "");

/**
 * Modern minimalist line text field with bottom border and floating error tooltip.
 * Completely eliminates bulky card boxes and layout-shifting error messages.
 */
const LineTextField = ({
  label,
  value,
  onChange,
  error,
  required,
  type = "text",
  inputProps = {},
  select = false,
  children,
  renderValue,
  disabled = false,
  sx = {},
}) => {
  const theme = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const hasError = Boolean(error);
  const isFloating = isFocused || Boolean(value);

  return (
    <Box
      sx={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        width: "100%",
        minWidth: 0,
        pt: "16px",
        ...sx,
      }}
    >
      <Stack
        direction="row"
        spacing={0.75}
        alignItems="center"
        sx={{
          position: "absolute",
          left: 0,
          top: isFloating ? 0 : "22px",
          pointerEvents: "none",
          transition: "top 160ms ease, color 160ms ease, font-size 160ms ease",
          zIndex: 1,
        }}
      >
        <Typography
          component="label"
          sx={{
            fontSize: isFloating ? "11.5px" : "14px",
            fontWeight: 500,
            color: hasError
              ? theme.palette.error.main
              : isFloating
                ? theme.palette.primary.main
                : theme.palette.text.secondary,
            whiteSpace: "nowrap",
          }}
        >
          {label}
          {required ? (
            <Box
              component="span"
              sx={(theme) => ({
                color: theme.palette.error.main,
                marginLeft: theme.spacing(0.5),
              })}
            >
              *
            </Box>
          ) : null}
        </Typography>
        {hasError ? (
          <Tooltip
            title={error}
            arrow
            placement="top"
            componentsProps={{ tooltip: { sx: { fontSize: "16px" } } }}
          >
            <Box
              component="span"
              role="img"
              aria-label={`Validation error: ${error}`}
              tabIndex={0}
              sx={{
                display: "inline-flex",
                cursor: "help",
                pointerEvents: "auto",
              }}
            >
              <ErrorOutline
                sx={{ color: theme.palette.error.main, fontSize: 16 }}
              />
            </Box>
          </Tooltip>
        ) : null}
      </Stack>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          bgcolor: "transparent",
          borderBottom: hasError || isFocused ? "2px solid" : "1.5px solid",
          borderColor: hasError
            ? theme.palette.error.main
            : isFocused
              ? theme.palette.primary.main
              : theme.palette.divider,
          py: 0.5,
          minHeight: 36,
          transition: "border-color 160ms ease",
        }}
      >
        {select ? (
          <Select
            value={value}
            onChange={onChange}
            renderValue={renderValue}
            onOpen={() => setIsFocused(true)}
            onClose={() => setIsFocused(false)}
            disabled={disabled}
            variant="standard"
            disableUnderline
            inputProps={{ "aria-label": label }}
            MenuProps={{
              PaperProps: {
                sx: { "& .MuiMenuItem-root": { fontSize: "16px" } },
              },
            }}
            sx={{
              flex: 1,
              fontSize: "16px",
              fontWeight: 400,
              color: "text.primary",
              "& .MuiSelect-select": { p: 0, py: 0.25 },
              "& .MuiSvgIcon-root": { color: theme.palette.primary.main },
            }}
          >
            {children}
          </Select>
        ) : (
          <InputBase
            type={type}
            value={value}
            onChange={onChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            disabled={disabled}
            inputProps={{ ...inputProps, "aria-label": label }}
            sx={{
              flex: 1,
              fontSize: "16px",
              fontWeight: 400,
              color: "text.primary",
              "& input": { p: 0, py: 0.25 },
            }}
          />
        )}
      </Box>
    </Box>
  );
};

const CustomerSuggestions = ({ customers, onSelect }) => (
  <Paper
    role="listbox"
    aria-label="Matching customers"
    elevation={8}
    sx={{
      position: "absolute",
      top: "calc(100% + 6px)",
      left: 0,
      right: 0,
      zIndex: (theme) => theme.zIndex.modal + 1,
      overflow: "hidden",
      border: "1px solid",
      borderColor: "divider",
    }}
  >
    {customers.map((customer) => (
      <MenuItem
        key={idOf(customer)}
        role="option"
        onClick={() => onSelect(customer)}
        sx={{ alignItems: "flex-start", py: 1 }}
      >
        <Stack spacing={0.25} sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: "16px", fontWeight: 600 }}>
            {customer.fullName}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {customer.mobile}
          </Typography>
        </Stack>
      </MenuItem>
    ))}
  </Paper>
);

export const OrderBooking = ({ onOrderCompleted, onCancel }) => {
  const theme = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const { notify } = useNotifier();

  // Wizard active step (0: Customer & Address, 1: Service & Schedule, 2: Review & Payment)
  const [activeStep, setActiveStep] = useState(0);

  // Raw dependency lists
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [optionsByProduct, setOptionsByProduct] = useState({});
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);

  // Step 1: Customer Details
  const [customerDetails, setCustomerDetails] = useState({
    fullName: "",
    mobile: "",
    alternateMobile: "",
    email: "",
    notes: "",
    customerId: null,
  });

  // Step 1: Address Details
  const [addressDetails, setAddressDetails] = useState({
    doorNo: "",
    apartmentName: "",
    street: "",
    area: "",
    city: "",
    state: "",
    pincode: "",
    label: "",
    addressId: null,
  });

  const [customerSavedAddresses, setCustomerSavedAddresses] = useState([]);
  const [step1Errors, setStep1Errors] = useState({});

  // Step 2: Product Popup & Cart State
  const [bookingType, setBookingType] = useState("PRODUCT");
  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [productConfigured, setProductConfigured] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [cartItems, setCartItems] = useState([]);
  const [scheduleDetails, setScheduleDetails] = useState({
    DELIVERY: { date: todayIstDate(), timeSlotId: "", slotKey: "", startTime: "", endTime: "", preferredStartTime: "" },
    SITE_VISIT: { date: todayIstDate(), timeSlotId: "", slotKey: "", startTime: "", endTime: "", preferredStartTime: "" },
  });
  const [availableSlotsByType, setAvailableSlotsByType] = useState({});
  const [scheduleLoadingByType, setScheduleLoadingByType] = useState({});
  const [scheduleErrorsByType, setScheduleErrorsByType] = useState({});
  const [technicians, setTechnicians] = useState([]);
  const [skills, setSkills] = useState([]);
  const [techniciansLoading, setTechniciansLoading] = useState(false);
  const [technicianLoadError, setTechnicianLoadError] = useState("");
  const [technicianSkillsError, setTechnicianSkillsError] = useState("");
  const [selectedTechniciansByType, setSelectedTechniciansByType] = useState({});

  // Step 3: Payment State
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [paymentStatus, setPaymentStatus] = useState("UNPAID");
  const [amountReceived, setAmountReceived] = useState("");
  const [transactionRef, setTransactionRef] = useState("");
  const [discountAmount, setDiscountAmount] = useState("0");
  const [discountDraft, setDiscountDraft] = useState("0");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [siteVisitNoticeCount, setSiteVisitNoticeCount] = useState(0);
  const [showSiteVisitNotice, setShowSiteVisitNotice] = useState(false);

  // Success Confirmation Popup
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const [createdOrderData, setCreatedOrderData] = useState(null);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const createdOrders = createdOrderData?.orders ||
    (createdOrderData?._id ? [createdOrderData] : []);
  const hasSiteVisitOrder =
    cartItems.some((item) => item.product?.requiresSiteVisit) ||
    createdOrders.some((order) =>
      order.requiresSiteVisit ||
      order.fulfillmentGroups?.some((group) => group.type === "SITE_VISIT"),
    );

  useEffect(() => {
    const warnBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, []);

  const selectedProduct = products.find((row) => idOf(row) === productId);
  const needsSiteVisit = Boolean(selectedProduct?.requiresSiteVisit);
  const selectableProducts = products.filter(
    (product) =>
      !isServiceProduct(product) ||
      FEATURE_FLAGS.oneTimeServices ||
      FEATURE_FLAGS.subscriptions,
  );
  const scheduleGroupTypes = useMemo(
    () => [...new Set(cartItems.map((item) => item.scheduleGroupKey))],
    [cartItems],
  );
  const requiredSkillIdsByType = useMemo(
    () => Object.fromEntries(scheduleGroupTypes.map((key) => [
      key,
      [...new Set(
        [
          ...cartItems
            .filter((item) => item.scheduleGroupKey === key)
            .flatMap((item) => Array.isArray(item.variant?.skillIds) ? item.variant.skillIds.map(idOf) : []),
        ].filter(Boolean),
      )],
    ])),
    [cartItems, scheduleGroupTypes],
  );
  const skillsById = useMemo(
    () => new Map(skills.map((skill) => [idOf(skill), skill.skillName]).filter(([skillId]) => skillId)),
    [skills],
  );
  const eligibleTechniciansByType = useMemo(
    () => Object.fromEntries(scheduleGroupTypes.map((key) => {
      const requiredSkillIds = requiredSkillIdsByType[key] || [];
      return [
        key,
        technicians.filter((technician) => {
          if (technician.isActive === false || technician.isAvailable === false) return false;
          const technicianSkillIds = new Set((technician.skillIds || []).map(idOf));
          return requiredSkillIds.length
            ? requiredSkillIds.every((skillId) => technicianSkillIds.has(skillId))
            : technicianSkillIds.size > 0;
        }),
      ];
    })),
    [technicians, requiredSkillIdsByType, scheduleGroupTypes],
  );

  useEffect(() => {
    setSelectedTechniciansByType((current) => {
      let changed = false;
      const next = {};
      Object.entries(current).forEach(([key, technicianId]) => {
        if (!scheduleGroupTypes.includes(key)) {
          changed = true;
          return;
        }
        const eligibleTechnicians = eligibleTechniciansByType[key] || [];
        if (technicianId && !eligibleTechnicians.some((technician) => idOf(technician) === technicianId)) {
          changed = true;
          return;
        }
        next[key] = technicianId;
      });
      return changed ? next : current;
    });
  }, [eligibleTechniciansByType, scheduleGroupTypes]);
  const scheduleRequestKey = useMemo(
    () =>
      scheduleGroupTypes
        .map((key) => {
          const item = cartItems.find((line) => line.scheduleGroupKey === key);
          return `${key}:${item?.productId}:${item?.variantId}:${scheduleDetails[key]?.date}`;
        })
        .join("|"),
    [cartItems, scheduleDetails, scheduleGroupTypes],
  );

  // Load catalog options & customers independently so neither blocks the other
  useEffect(() => {
    let active = true;
    setIsLoadingProducts(true);

    getCatalogOptions()
      .then((res) => {
        if (!active) return;
        const catalog = res.data || {};
        setProducts(
          (catalog.products || []).filter((row) =>
            ["RETAIL", "BOTH"].includes(row.productType || "RETAIL"),
          ),
        );
        setOptionsByProduct(catalog.optionsByProduct || {});
      })
      .catch(() => {
        if (active) {
          notify({ severity: "error", message: "Failed to load product catalog." });
        }
      })
      .finally(() => {
        if (active) setIsLoadingProducts(false);
      });

    listCustomers({ limit: 200 })
      .then((customerRes) => {
        if (!active) return;
        setCustomers(customerRes.data || customerRes.items || []);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Pre-populate if state passed
  useEffect(() => {
    if (location.state?.customerId) {
      const found = customers.find(
        (c) => idOf(c) === location.state.customerId,
      );
      if (found) selectExistingCustomer(found);
    }
    if (location.state?.productId && products.length) {
      const requestedProduct = products.find(
        (product) => idOf(product) === location.state.productId,
      );
      if (requestedProduct && (location.state?.serviceDate || location.state?.startTime)) {
        const scheduleKey = requestedProduct?.requiresSiteVisit ? "SITE_VISIT" : "DELIVERY";
        setScheduleDetails((current) => ({
          ...current,
          [scheduleKey]: {
            ...current[scheduleKey],
            date: location.state.serviceDate || current[scheduleKey].date,
            preferredStartTime: location.state.startTime || "",
          },
        }));
      }
    }
  }, [location.state, customers, products]);

  // Customer matching logic: detect previous customer when typing name or phone
  const matchedCustomers = useMemo(() => {
    if (customerDetails.customerId) return [];

    const nameQuery = customerDetails.fullName.trim().toLowerCase();
    const phoneQuery = customerDetails.mobile.trim();

    if (nameQuery.length < 2 && phoneQuery.length < 3) return [];

    return customers
      .filter((c) => {
        const nameMatch =
          nameQuery.length >= 2 &&
          c.fullName?.toLowerCase().includes(nameQuery);
        const phoneMatch =
          phoneQuery.length >= 3 &&
          (c.mobile?.includes(phoneQuery) ||
            c.alternateMobile?.includes(phoneQuery));
        return nameMatch || phoneMatch;
      })
      .slice(0, 3);
  }, [
    customerDetails.fullName,
    customerDetails.mobile,
    customerDetails.customerId,
    customers,
  ]);
  const customerSuggestionAnchor =
    customerDetails.mobile.trim().length >= 3 ? "mobile" : "fullName";

  // Select existing customer
  const selectExistingCustomer = async (cust) => {
    setStep1Errors({});
    setCustomerDetails({
      fullName: cust.fullName || "",
      mobile: cust.mobile || "",
      alternateMobile: cust.alternateMobile || "",
      email: cust.email || "",
      notes: cust.notes || "",
      customerId: cust._id,
    });

    try {
      const addressRes = await listAddresses(cust._id);
      const addrList = addressRes.data || [];
      setCustomerSavedAddresses(addrList);
      if (addrList.length > 0) {
        const defaultAddr = addrList.find((a) => a.isDefault) || addrList[0];
        setStep1Errors({});
        setAddressDetails({
          doorNo: defaultAddr.doorNo || "",
          apartmentName: defaultAddr.apartmentName || "",
          street: defaultAddr.street || "",
          area: defaultAddr.area || "",
          city: defaultAddr.city || "",
          state: defaultAddr.state || "",
          pincode: defaultAddr.pincode || "",
          label: defaultAddr.label || "",
          addressId: defaultAddr._id,
        });
      }
    } catch {
      // Keep manual if not loaded
    }
    notify({
      severity: "success",
      message: `Autofilled saved profile for ${cust.fullName}`,
    });
  };

  const handleClearCustomer = () => {
    setStep1Errors({});
    setCustomerDetails({
      fullName: "",
      mobile: "",
      alternateMobile: "",
      email: "",
      notes: "",
      customerId: null,
    });
    setAddressDetails({
      doorNo: "",
      apartmentName: "",
      street: "",
      area: "",
      city: "",
      state: "",
      pincode: "",
      label: "",
      addressId: null,
    });
    setCustomerSavedAddresses([]);
  };

  // Step 1 Validation & Proceed
  const handleProceedToStep2 = () => {
    const errors = {};
    // Only fields marked required in the form are validated here. Optional
    // fields (alternate mobile, email, address type, apartment, and area)
    // must never block moving to the next booking step.
    if (!customerDetails.fullName.trim())
      errors.fullName = "Full name is required";
    const mobileDigits = customerDetails.mobile.trim().replace(/\D/g, "");
    if (!mobileDigits || mobileDigits.length !== 10)
      errors.mobile = "10-digit mobile number required";
    const alternateMobileDigits = customerDetails.alternateMobile.trim().replace(/\D/g, "");
    if (alternateMobileDigits && alternateMobileDigits.length !== 10)
      errors.alternateMobile = "Alternate mobile must contain 10 digits";
    const email = customerDetails.email.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
      errors.email = "Enter a valid email address";
    if (!addressDetails.doorNo.trim())
      errors.doorNo = "House/Flat number is required";
    if (!addressDetails.street.trim())
      errors.street = "Street address is required";
    if (!addressDetails.city.trim()) errors.city = "City is required";
    if (!addressDetails.state.trim()) errors.state = "State is required";
    if (
      !addressDetails.pincode.trim() ||
      addressDetails.pincode.trim().length !== 6
    )
      errors.pincode = "6-digit pincode required";

    if (Object.keys(errors).length > 0) {
      setStep1Errors(errors);
      notify({
        severity: "warning",
        message: "Please resolve the highlighted fields.",
      });
      return;
    }

    setStep1Errors({});
    setActiveStep(1);
  };

  // Load one schedule per fulfillment type; delivery lines share a slot.
  useEffect(() => {
    let active = true;
    if (!scheduleGroupTypes.length) {
      setAvailableSlotsByType({});
      setScheduleLoadingByType({});
      setScheduleErrorsByType({});
      return () => { active = false; };
    }

    scheduleGroupTypes.forEach((key) => {
      const itemsInGroup = cartItems.filter((line) => line.scheduleGroupKey === key);
      const item = itemsInGroup[0];
      const schedule = scheduleDetails[key];
      if (!item || !schedule?.date) return;

      setScheduleLoadingByType((current) => ({ ...current, [key]: true }));
      setScheduleErrorsByType((current) => ({ ...current, [key]: "" }));
      getAvailableSlots({
        date: schedule.date,
        productId: item.productId,
        variantId: item.variantId || undefined,
        duration: ORDER_DURATION_MINUTES,
        addressId: addressDetails.addressId || undefined,
        visitType: key,
      })
        .then((result) => {
          if (active) {
            const validSlots = (result.data || []).filter((slot) => slot.available);
            setAvailableSlotsByType((current) => ({
              ...current,
              [key]: validSlots,
            }));
            const initialSlot =
              validSlots.find((slot) => slot.startTime === schedule.preferredStartTime) ||
              validSlots[0];
            if (initialSlot && !schedule.slotKey) {
              setScheduleDetails((current) => ({
                ...current,
                [key]: {
                  ...current[key],
                  timeSlotId: initialSlot.timeSlotId || initialSlot._id,
                  slotKey: initialSlot.slotKey,
                  startTime: initialSlot.startTime,
                  endTime: initialSlot.endTime,
                },
              }));
            }
          }
        })
        .catch((error) => {
          if (active) {
            setAvailableSlotsByType((current) => ({ ...current, [key]: [] }));
            setScheduleErrorsByType((current) => ({
              ...current,
              [key]: error.message || "Unable to load time slots.",
            }));
          }
        })
        .finally(() => {
          if (active) {
            setScheduleLoadingByType((current) => ({ ...current, [key]: false }));
          }
        });
    });

    return () => { active = false; };
  }, [scheduleRequestKey, addressDetails.addressId]);

  useEffect(() => {
    if (activeStep !== 2) return undefined;
    let active = true;
    setTechniciansLoading(true);
    setTechnicianLoadError("");
    setTechnicianSkillsError("");

    Promise.allSettled([listTechnicians({ limit: 200 }), listSkills()])
      .then(([technicianResult, skillResult]) => {
        if (!active) return;
        if (technicianResult.status === "fulfilled") {
          setTechnicians(technicianResult.value.data || technicianResult.value.items || []);
        } else {
          setTechnicians([]);
          setTechnicianLoadError(technicianResult.reason?.message || "Unable to load technicians.");
        }
        if (skillResult.status === "fulfilled") {
          setSkills((skillResult.value.data || skillResult.value.items || []).filter((skill) => skill.isActive !== false));
        } else {
          setSkills([]);
          setTechnicianSkillsError(skillResult.reason?.message || "Unable to load skill names.");
        }
      })
      .finally(() => {
        if (active) setTechniciansLoading(false);
      });

    return () => { active = false; };
  }, [activeStep]);

  const orderTotals = useMemo(
    () => cartItems.reduce(
      (totals, item) => ({
        subtotal: totals.subtotal + Number(item.unitPrice || 0) * item.quantity,
        taxAmount: totals.taxAmount + Number(item.taxAmount || 0),
        totalAmount: totals.totalAmount + Number(item.totalAmount || 0),
      }),
      { subtotal: 0, taxAmount: 0, totalAmount: 0 },
    ),
    [cartItems],
  );

  // Instant local quote from preloaded catalog options (zero network latency)
  const quote = useMemo(() => {
    if (needsSiteVisit || !productId || !selectedVariant) return null;
    const roundMoney = (val) => Math.round((Number(val) + Number.EPSILON) * 100) / 100;
    const qty = Number(quantity) || 1;
    const unitPrice = Number(selectedVariant.unitPrice || 0);
    const cgstRate = Number(selectedVariant.cgstRate || 0);
    const sgstRate = Number(selectedVariant.sgstRate || 0);
    const subtotal = roundMoney(unitPrice * qty);
    const cgstAmount = roundMoney((subtotal * cgstRate) / 100);
    const sgstAmount = roundMoney((subtotal * sgstRate) / 100);
    const taxAmount = roundMoney(cgstAmount + sgstAmount);
    return {
      unitPrice,
      quantity: qty,
      subtotal,
      cgstRate,
      sgstRate,
      cgstAmount,
      sgstAmount,
      taxAmount,
      totalAmount: roundMoney(subtotal + taxAmount),
    };
  }, [needsSiteVisit, productId, selectedVariant, quantity]);

  const handleAddToCart = () => {
    const optionlessSiteVisit = needsSiteVisit && !variantId && !selectedVariant && productConfigured;
    if (!selectedProduct || (!variantId && !optionlessSiteVisit) || !productConfigured) return false;
    if (needsSiteVisit && cartItems.some((item) => !item.product?.requiresSiteVisit)) {
      return false;
    }
    if (!needsSiteVisit && cartItems.some((item) => item.product?.requiresSiteVisit)) {
      return false;
    }
    const scheduleGroupKey = needsSiteVisit ? "SITE_VISIT" : "DELIVERY";
    const unitPrice = Number(quote?.unitPrice ?? selectedVariant?.unitPrice ?? 0);
    const taxRate = Number(selectedVariant?.taxRate ?? (Number(quote?.cgstRate || 0) + Number(quote?.sgstRate || 0)));
    const line = {
      id: `${productId}:${variantId || "no-options"}:${scheduleGroupKey}`,
      productId,
      product: selectedProduct,
      variantId: variantId || null,
      variant: selectedVariant,
      scheduleGroupKey,
      quantity: needsSiteVisit ? 1 : Number(quantity) || 1,
      unitPrice,
      taxRate,
      taxAmount: Number(quote?.taxAmount || 0),
      totalAmount: Number(quote?.totalAmount || 0),
      pricePending: needsSiteVisit,
    };

    setCartItems((current) => {
      if (needsSiteVisit) return [line];
      const existing = current.find((item) => item.id === line.id);
      if (!existing) return [...current, line];
      const nextQuantity = line.product?.requiresSiteVisit
        ? 1
        : Math.min(10, existing.quantity + line.quantity);
      const subtotal = existing.unitPrice * nextQuantity;
      const taxAmount = Math.round(subtotal * existing.taxRate) / 100;
      return current.map((item) =>
        item.id === line.id
          ? {
              ...item,
              quantity: nextQuantity,
              taxAmount,
              totalAmount: item.pricePending ? 0 : subtotal + taxAmount,
            }
          : item,
      );
    });

    setProductId("");
    setVariantId("");
    setSelectedVariant(null);
    setProductConfigured(true);
    setQuantity(1);
    if (needsSiteVisit) {
      setPaymentStatus("UNPAID");
      setPaymentMethod("CASH");
      setAmountReceived("");
      setTransactionRef("");
      setDiscountAmount("0");
      setDiscountDraft("0");
      setActiveStep(2);
    }
    return true;
  };

  const hasSiteVisitCartItem = cartItems.some((item) => item.product?.requiresSiteVisit);
  const hasRegularCartItem = cartItems.some((item) => !item.product?.requiresSiteVisit);
  const hasStandaloneSiteVisitConflict = hasSiteVisitCartItem && cartItems.length > 1;

  const canPlaceOrder =
    cartItems.length > 0 &&
    !hasStandaloneSiteVisitConflict &&
    scheduleGroupTypes.every((key) =>
      scheduleDetails[key]?.date &&
      scheduleDetails[key]?.timeSlotId &&
      scheduleDetails[key]?.slotKey &&
      scheduleDetails[key]?.startTime &&
      scheduleDetails[key]?.endTime &&
      availableSlotsByType[key]?.some((slot) => slot.slotKey === scheduleDetails[key]?.slotKey) &&
      !scheduleLoadingByType[key] &&
      !scheduleErrorsByType[key]
    ) &&
    scheduleGroupTypes.every((key) => {
      const technicianId = selectedTechniciansByType[key];
      return !technicianId ||
        (eligibleTechniciansByType[key] || []).some((technician) => idOf(technician) === technicianId);
    }) &&
    // PAID orders: also need method + positive amount
    (paymentStatus === "UNPAID" || (Boolean(paymentMethod) && Number(amountReceived) > 0));

  const applyDiscount = (value) => {
    const requestedDiscount = Number(value);
    if (!Number.isFinite(requestedDiscount) || requestedDiscount < 0) {
      setDiscountAmount("0");
      setDiscountDraft("0");
      return;
    }
    const cappedDiscount = Math.min(requestedDiscount, Number(orderTotals.totalAmount || 0));
    setDiscountAmount(String(cappedDiscount));
    setDiscountDraft(String(cappedDiscount));
    if (Number(amountReceived) > Math.max(0, Number(orderTotals.totalAmount || 0) - cappedDiscount)) {
      setAmountReceived("");
    }
  };

  // Step 3: Final Order Creation
  const handleFinalOrderSubmit = async () => {
    if (hasStandaloneSiteVisitConflict) {
      return;
    }
    if (!canPlaceOrder) return;
    setIsSubmitting(true);
    try {
      const orderPayload = {
        customer: customerDetails.customerId
          ? { customerId: customerDetails.customerId }
          : {
              fullName: customerDetails.fullName.trim(),
              mobile: customerDetails.mobile.trim(),
              alternateMobile: customerDetails.alternateMobile?.trim() || undefined,
              email: customerDetails.email?.trim() || undefined,
              notes: customerDetails.notes?.trim() || undefined,
            },
        address: addressDetails.addressId
          ? { addressId: addressDetails.addressId }
          : {
              label: addressDetails.label || undefined,
              doorNo: addressDetails.doorNo.trim(),
              apartmentName: addressDetails.apartmentName?.trim() || undefined,
              street: addressDetails.street.trim(),
              area: addressDetails.area?.trim() || undefined,
              city: addressDetails.city.trim(),
              state: addressDetails.state.trim(),
              pincode: addressDetails.pincode.trim(),
            },
        items: cartItems.map((item) => ({
          productId: item.productId,
          ...(item.variantId ? { variantId: item.variantId } : {}),
          quantity: item.quantity,
          scheduleGroupKey: item.scheduleGroupKey,
        })),
        scheduleGroups: scheduleGroupTypes.map((key) => ({
          key,
          type: key,
          date: scheduleDetails[key].date,
          timeSlotId: scheduleDetails[key].timeSlotId,
          startTime: scheduleDetails[key].startTime,
          endTime: scheduleDetails[key].endTime,
          technicianId: selectedTechniciansByType[key] || undefined,
        })),
        paymentMethod: hasSiteVisitCartItem ? undefined : paymentMethod,
        paymentStatus: hasSiteVisitCartItem ? "UNPAID" : paymentStatus,
        amountReceived: !hasSiteVisitCartItem && (paymentStatus === "PAID" || paymentStatus === "PARTIAL") ? Number(amountReceived) || 0 : 0,
        discountAmount:
          !hasSiteVisitCartItem && (paymentStatus === "PAID" || paymentStatus === "PARTIAL")
            ? Number(discountAmount) || 0
            : 0,
        transactionRef:
          !hasSiteVisitCartItem && paymentStatus === "PAID" && transactionRef.trim()
            ? transactionRef.trim()
            : undefined,
      };

      const result = await createOrderCheckout(orderPayload);
      setCreatedOrderData(result.data || result);
      setSuccessDialogOpen(true);
    } catch (err) {
      notify({
        severity: "error",
        message: err.response?.data?.message || err.message || "Failed to create order.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetForNewOrder = () => {
    setSuccessDialogOpen(false);
    setCreatedOrderData(null);
    setActiveStep(0);
    handleClearCustomer();
    setCartItems([]);
    setSiteVisitNoticeCount(0);
    setShowSiteVisitNotice(false);
    setSelectedTechnicianId("");
    setPaymentStatus("UNPAID");
    setPaymentMethod("CASH");
    setAmountReceived("");
    setTransactionRef("");
    setDiscountAmount("0");
    setDiscountDraft("0");
    setScheduleDetails({
      DELIVERY: { date: todayIstDate(), timeSlotId: "", slotKey: "", startTime: "", endTime: "", preferredStartTime: "" },
      SITE_VISIT: { date: todayIstDate(), timeSlotId: "", slotKey: "", startTime: "", endTime: "", preferredStartTime: "" },
    });
  };

  const requestClose = () => setLeaveConfirmOpen(true);
  const leaveBooking = () => {
    setLeaveConfirmOpen(false);
    if (onCancel) onCancel();
    else navigate(ROUTES.ORDERS);
  };

  // ---- Popup product configurator handlers -------------------------------
  const handleSelectProduct = (product) => {
    if (product.requiresSiteVisit && hasRegularCartItem) {
      return;
    }
    if (hasSiteVisitCartItem && !product.requiresSiteVisit) {
      return;
    }
    const shouldShowSiteVisitNotice =
      Boolean(product.requiresSiteVisit) && siteVisitNoticeCount < 1;
    setShowSiteVisitNotice(shouldShowSiteVisitNotice);
    if (shouldShowSiteVisitNotice) setSiteVisitNoticeCount(1);
    setBookingType(isServiceProduct(product) ? "SERVICE" : "PRODUCT");
    setProductId(idOf(product));
    setVariantId("");
    setSelectedVariant(null);
    setProductConfigured(false);
    setQuantity(1);
  };

  const handleCloseConfig = () => {
    setShowSiteVisitNotice(false);
    setProductId("");
    setVariantId("");
    setSelectedVariant(null);
    setProductConfigured(true);
    setQuantity(1);
  };

  const canAddToCart = Boolean(
    selectedProduct &&
      productConfigured &&
      (variantId || (needsSiteVisit && !selectedVariant)) &&
      (needsSiteVisit || quote),
  );

  const handleCartQuantity = (lineId, nextQuantity) => {
    setCartItems((current) =>
      current.map((item) => {
        if (item.id !== lineId) return item;
        const qty = Math.min(10, Math.max(1, Number(nextQuantity) || 1));
        const subtotal = item.unitPrice * qty;
        const taxAmount = Math.round(subtotal * item.taxRate) / 100;
        return { ...item, quantity: qty, taxAmount, totalAmount: item.pricePending ? 0 : subtotal + taxAmount };
      }),
    );
  };

  const handleRemoveCartItem = (lineId) =>
    setCartItems((current) => current.filter((line) => line.id !== lineId));

  const cartQtyByProduct = cartItems.reduce(
    (map, item) => ({ ...map, [item.productId]: (map[item.productId] || 0) + item.quantity }),
    {},
  );
  const cartPanel = (
    <CartPanel
      items={cartItems}
      totals={orderTotals}
      onQtyChange={handleCartQuantity}
      onRemove={handleRemoveCartItem}
      hidePendingPrice
    />
  );

  return (
    <>
      <BookingShell
        steps={
          hasSiteVisitCartItem
            ? ORDER_STEPS.map((step, index) =>
                index === 2 ? { ...step, label: "Site visit schedule" } : step,
              )
            : ORDER_STEPS
        }
        activeStep={activeStep}
        onStepClick={setActiveStep}
        onClose={requestClose}
        title="New order"
        subtitle="Enter customer and delivery details."
        aside={activeStep === 1 ? cartPanel : null}
        total={null}
        backLabel={activeStep === 0 ? "Cancel" : "Back"}
        onBack={activeStep === 0 ? onCancel || (() => navigate(ROUTES.ORDERS)) : () => setActiveStep(activeStep - 1)}
        nextLabel={activeStep === 0 ? "Continue to products" : activeStep === 1 ? "Schedule & review" : isSubmitting ? "Placing order…" : "Place order"}
        onNext={activeStep === 0 ? handleProceedToStep2 : activeStep === 1 ? () => setActiveStep(2) : handleFinalOrderSubmit}
        nextDisabled={activeStep === 1 ? !cartItems.length : activeStep === 2 ? !canPlaceOrder : false}
        nextLoading={isSubmitting}
        nextIcon={activeStep === 2 && !isSubmitting ? <CheckCircle /> : undefined}
        isFinal={activeStep === 2}
        overlay={
          <ProductConfigDialog
            open={Boolean(productId)}
            product={selectedProduct}
            quote={quote}
            quoteLoading={false}
            quantity={quantity}
            needsSiteVisit={needsSiteVisit}
            showSiteVisitNotice={showSiteVisitNotice}
            canAdd={canAddToCart}
            onClose={handleCloseConfig}
            onAdd={() => {
              const replacingOtherProducts =
                needsSiteVisit && cartItems.some((item) => !item.product?.requiresSiteVisit);
              if (!handleAddToCart()) return;
              const showSeparateOrderMessage = replacingOtherProducts && showSiteVisitNotice;
              notify({
                severity: showSeparateOrderMessage ? "info" : "success",
                message: showSeparateOrderMessage
                  ? "This item needs a site visit and will be booked separately."
                  : "Added to cart",
              });
            }}
          >
            <ProductConfigurator
              display="chips"
              products={selectableProducts}
              productId={productId}
              variantId={variantId}
              bookingType={bookingType === "PRODUCT" ? "RETAIL" : "SUBSCRIPTION"}
              quantity={quantity}
              onQuantityChange={setQuantity}
              onChange={({ productId: nextId, variantId: nextVariantId, variant: nextVariant, variantLabel }) => {
                setProductId(nextId);
                setVariantId(nextVariantId);
                setSelectedVariant(
                  nextVariant ? { ...nextVariant, displayName: variantLabel || "Standard variant" } : null,
                );
              }}
              onValidityChange={setProductConfigured}
            />
          </ProductConfigDialog>
        }
      >
        {/* STEP 1: Customer & address (existing form, unchanged fields and validation) */}
        {activeStep === 0 && (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            {/* Saved Profile Banner Card */}
            {customerDetails.customerId && (
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  px: 2,
                  py: 1.25,
                  borderRadius: "10px",
                  border: "1px solid",
                  borderColor: "primary.main",
                  bgcolor: alpha(theme.palette.primary.main, 0.06),
                }}
              >
                <Stack direction="row" alignItems="center" gap="8px" sx={{ minWidth: 0 }}>
                  <VerifiedOutlined
                    sx={{ fontSize: 18, color: "primary.main", flexShrink: 0 }}
                  />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      variant="body2"
                      fontWeight={700}
                      color="text.primary"
                      noWrap
                    >
                      {customerDetails.fullName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" noWrap>
                      Saved profile · {customerDetails.mobile}
                    </Typography>
                  </Box>
                </Stack>
                <Button
                  size="small"
                  variant="text"
                  color="inherit"
                  onClick={handleClearCustomer}
                  sx={{
                    flexShrink: 0,
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "text.secondary",
                    minWidth: "auto",
                    px: 1,
                  }}
                >
                  Clear
                </Button>
              </Box>
            )}

            {/* SECTION 1: Contact Information */}
            <Box
              sx={{
                bgcolor: "background.paper",
                border: "1px solid",
                borderColor: "divider",
                borderRadius: "12px",
                p: { xs: 2, sm: 2.5 },
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  mb: "16px",
                }}
              >
                <PersonOutline
                  sx={{ color: theme.palette.primary.main, fontSize: 20 }}
                />
                <Typography
                  sx={{
                    fontSize: "15px",
                    fontWeight: 700,
                    color: "text.primary",
                    lineHeight: 1.3,
                  }}
                >
                  Contact information
                </Typography>
              </Box>

              {/* Well-Aligned 2-Column Grid */}
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                  columnGap: "16px",
                  rowGap: "8px",
                }}
              >
                    <Box sx={{ position: "relative", minWidth: 0 }}>
                      <LineTextField
                        label="Full name"
                        value={customerDetails.fullName}
                        onChange={(e) => {
                          setCustomerDetails((prev) => ({
                            ...prev,
                            fullName: sanitizeLetters(e.target.value),
                          }));
                          if (step1Errors.fullName)
                            setStep1Errors((prev) => ({
                              ...prev,
                              fullName: null,
                            }));
                        }}
                        error={step1Errors.fullName}
                        required
                      />
                      {customerSuggestionAnchor === "fullName" &&
                      matchedCustomers.length ? (
                        <CustomerSuggestions
                          customers={matchedCustomers}
                          onSelect={selectExistingCustomer}
                        />
                      ) : null}
                    </Box>

                    <Box sx={{ position: "relative", minWidth: 0 }}>
                      <LineTextField
                        label="Mobile"
                        value={customerDetails.mobile}
                        onChange={(e) => {
                          const digits = sanitizeDigits(e.target.value, 10);
                          setCustomerDetails((prev) => ({
                            ...prev,
                            mobile: digits,
                          }));
                          if (step1Errors.mobile)
                            setStep1Errors((prev) => ({
                              ...prev,
                              mobile: null,
                            }));
                        }}
                        error={step1Errors.mobile}
                        required
                        inputProps={{ maxLength: 10, inputMode: "numeric" }}
                      />
                      {customerSuggestionAnchor === "mobile" &&
                      matchedCustomers.length ? (
                        <CustomerSuggestions
                          customers={matchedCustomers}
                          onSelect={selectExistingCustomer}
                        />
                      ) : null}
                    </Box>

                    <LineTextField
                      label="Alternate mobile"
                      value={customerDetails.alternateMobile}
                      onChange={(e) => {
                        const digits = sanitizeDigits(e.target.value, 10);
                        setCustomerDetails((prev) => ({
                          ...prev,
                          alternateMobile: digits,
                        }));
                        if (step1Errors.alternateMobile)
                          setStep1Errors((prev) => ({ ...prev, alternateMobile: null }));
                      }}
                      error={step1Errors.alternateMobile}
                        inputProps={{ maxLength: 10, inputMode: "numeric" }}
                    />

                    <LineTextField
                      label="Email"
                      type="email"
                      value={customerDetails.email}
                      onChange={(e) => {
                        setCustomerDetails((prev) => ({
                          ...prev,
                          email: e.target.value,
                        }));
                        if (step1Errors.email)
                          setStep1Errors((prev) => ({ ...prev, email: null }));
                      }}
                      error={step1Errors.email}
                    />
                  </Box>
                </Box>

                {/* SECTION 2: Service Delivery Location */}
                <Box
                  sx={{
                    bgcolor: "background.paper",
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: "12px",
                    p: { xs: 2, sm: 2.5 },
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      mb: "16px",
                    }}
                  >
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <LocationOnOutlined
                        sx={{ color: theme.palette.primary.main, fontSize: 20 }}
                      />
                      <Typography
                        sx={{
                          fontSize: "15px",
                          fontWeight: 700,
                          color: "text.primary",
                          lineHeight: 1.3,
                        }}
                      >
                        Delivery location address
                      </Typography>
                    </Box>
                  </Box>

                  {/* Compact Selectable Saved Address Cards */}
                  {customerSavedAddresses.length > 0 && (
                    <Box sx={{ mb: "16px" }}>
                      <Typography
                        variant="caption"
                        sx={{
                          display: "block",
                          fontWeight: 600,
                          color: "text.secondary",
                          mb: "8px",
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                        }}
                      >
                        Saved addresses
                      </Typography>
                      <Box
                        sx={{
                          display: "grid",
                          gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                          gap: "8px",
                        }}
                      >
                        {customerSavedAddresses.map((addr) => {
                          const isSelected = addressDetails.addressId === addr._id;
                          return (
                            <Box
                              key={addr._id}
                              component="button"
                              type="button"
                              onClick={() => {
                                setAddressDetails({
                                  doorNo: addr.doorNo || "",
                                  apartmentName: addr.apartmentName || "",
                                  street: addr.street || "",
                                  area: addr.area || "",
                                  city: addr.city || "",
                                  state: addr.state || "",
                                  pincode: addr.pincode || "",
                                  label: addr.label || "",
                                  addressId: addr._id,
                                });
                                setStep1Errors({});
                              }}
                              sx={{
                                display: "flex",
                                alignItems: "flex-start",
                                justifyContent: "space-between",
                                gap: "8px",
                                p: "10px 12px",
                                borderRadius: "8px",
                                border: "1px solid",
                                borderColor: isSelected ? "primary.main" : "divider",
                                bgcolor: isSelected
                                  ? alpha(theme.palette.primary.main, 0.06)
                                  : "background.default",
                                textAlign: "left",
                                cursor: "pointer",
                                transition: "all 150ms ease",
                                "&:hover": {
                                  borderColor: isSelected
                                    ? "primary.main"
                                    : "text.secondary",
                                  bgcolor: isSelected
                                    ? alpha(theme.palette.primary.main, 0.08)
                                    : "action.hover",
                                },
                              }}
                            >
                              <Box sx={{ minWidth: 0, flex: 1 }}>
                                <Typography
                                  variant="caption"
                                  sx={{
                                    display: "inline-block",
                                    fontWeight: 700,
                                    color: isSelected
                                      ? "primary.main"
                                      : "text.primary",
                                    lineHeight: 1.2,
                                  }}
                                >
                                  {addr.label || "SAVED"}
                                </Typography>
                                <Typography
                                  variant="caption"
                                  color="text.secondary"
                                  noWrap
                                  sx={{ display: "block", mt: "2px" }}
                                >
                                  {[addr.doorNo, addr.street, addr.city]
                                    .filter(Boolean)
                                    .join(", ")}
                                </Typography>
                              </Box>
                              {isSelected && (
                                <CheckCircle
                                  sx={{
                                    fontSize: 16,
                                    color: "primary.main",
                                    flexShrink: 0,
                                    mt: "2px",
                                  }}
                                />
                              )}
                            </Box>
                          );
                        })}
                      </Box>
                    </Box>
                  )}

                  {/* Well-Aligned 2-Column Grid */}
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                      columnGap: "16px",
                      rowGap: "8px",
                    }}
                  >
                    <LineTextField
                      label="Address type"
                      select
                      value={addressDetails.label}
                      onChange={(e) =>
                        setAddressDetails((prev) => ({
                          ...prev,
                          label: e.target.value,
                        }))
                      }
                    >
                      <MenuItem value="" disabled sx={{ fontSize: "16px" }}>
                        Select address type
                      </MenuItem>
                      {["HOME", "OFFICE", "BILLING", "SERVICE"].map((label) => (
                        <MenuItem
                          key={label}
                          value={label}
                          sx={{ fontSize: "16px" }}
                        >
                          {label}
                        </MenuItem>
                      ))}
                    </LineTextField>

                    <LineTextField
                      label="Door no."
                      value={addressDetails.doorNo}
                      onChange={(e) => {
                        setAddressDetails((prev) => ({
                          ...prev,
                          doorNo: sanitizeAddressText(e.target.value),
                        }));
                        if (step1Errors.doorNo)
                          setStep1Errors((prev) => ({ ...prev, doorNo: null }));
                      }}
                      error={step1Errors.doorNo}
                      required
                    />

                    <LineTextField
                      label="Apartment"
                      value={addressDetails.apartmentName}
                      onChange={(e) =>
                        setAddressDetails((prev) => ({
                          ...prev,
                          apartmentName: sanitizeAddressText(e.target.value),
                        }))
                      }
                    />

                    <LineTextField
                      label="Street"
                      value={addressDetails.street}
                      onChange={(e) => {
                        setAddressDetails((prev) => ({
                          ...prev,
                          street: sanitizeAddressText(e.target.value),
                        }));
                        if (step1Errors.street)
                          setStep1Errors((prev) => ({ ...prev, street: null }));
                      }}
                      error={step1Errors.street}
                      required
                    />

                    <LineTextField
                      label="Area"
                      value={addressDetails.area}
                      onChange={(e) =>
                        setAddressDetails((prev) => ({
                          ...prev,
                          area: sanitizeAddressText(e.target.value),
                        }))
                      }
                    />

                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        columnGap: "16px",
                      }}
                    >
                      <LineTextField
                        label="City"
                        value={addressDetails.city}
                        onChange={(e) => {
                          setAddressDetails((prev) => ({
                            ...prev,
                            city: sanitizeLetters(e.target.value),
                          }));
                          if (step1Errors.city)
                            setStep1Errors((prev) => ({ ...prev, city: null }));
                        }}
                        error={step1Errors.city}
                        required
                      />

                      <LineTextField
                        label="State"
                        value={addressDetails.state}
                        onChange={(e) => {
                          setAddressDetails((prev) => ({
                            ...prev,
                            state: sanitizeLetters(e.target.value),
                          }));
                          if (step1Errors.state)
                            setStep1Errors((prev) => ({ ...prev, state: null }));
                        }}
                        error={step1Errors.state}
                        required
                      />
                    </Box>

                    <LineTextField
                      label="Pincode"
                      value={addressDetails.pincode}
                      onChange={(e) => {
                        const digits = sanitizeDigits(e.target.value, 6);
                        setAddressDetails((prev) => ({
                          ...prev,
                          pincode: digits,
                        }));
                        if (step1Errors.pincode)
                          setStep1Errors((prev) => ({
                            ...prev,
                            pincode: null,
                          }));
                      }}
                      error={step1Errors.pincode}
                      required
                      inputProps={{ maxLength: 6, inputMode: "numeric" }}
                    />
                  </Box>
                </Box>

          </Box>
        )}

        {/* STEP 2: Shop-style products & inline cart options */}
        {activeStep === 1 && (
          <Stack spacing={3}>
            <ProductCatalog
              products={selectableProducts}
              cartQtyByProduct={cartQtyByProduct}
              onSelect={handleSelectProduct}
              loading={isLoadingProducts}
              siteVisitProductsDisabled={hasRegularCartItem}
            />
            <Box sx={{ display: { xs: "block", md: "none" }, p: 2, borderRadius: (t) => `${t.shape.borderRadiusLg}px`, border: 1, borderColor: "divider", bgcolor: "background.paper" }}>
              {cartPanel}
            </Box>
          </Stack>
        )}

        {/* STEP 3: Schedule, review & payment */}
        {activeStep === 2 && (
          <ReviewStep
            customer={customerDetails}
            address={addressDetails}
            items={cartItems}
            scheduleSection={
              <Stack spacing={2}>
                {scheduleGroupTypes.map((key) => {
                  const requiredSkillIds = requiredSkillIdsByType[key] || [];
                  const requiredSkillLabels = requiredSkillIds.map((skillId) => skillsById.get(skillId)).filter(Boolean);
                  const eligibleTechnicians = eligibleTechniciansByType[key] || [];
                  const selectedTechnicianId = selectedTechniciansByType[key] || "";
                  const typeLabel = key === "SITE_VISIT" ? "Site visit" : "Delivery";

                  return (
                    <SchedulePicker
                      key={key}
                      type={key}
                      itemNames={cartItems
                        .filter((item) => item.scheduleGroupKey === key)
                        .map((item) => item.product.productName || item.product.name)}
                      schedule={scheduleDetails[key]}
                      slots={availableSlotsByType[key] || []}
                      loading={Boolean(scheduleLoadingByType[key])}
                      error={scheduleErrorsByType[key]}
                      technicianSection={
                        <Box>
                          <LineTextField
                            label={`${typeLabel} technician (optional)`}
                            value={selectedTechnicianId || "__none__"}
                            select
                            renderValue={(value) =>
                              value === "__none__"
                                ? "Leave unassigned"
                                : eligibleTechnicians.find((technician) => idOf(technician) === value)?.name || ""
                            }
                            disabled={techniciansLoading || Boolean(technicianLoadError)}
                            onChange={(event) =>
                              setSelectedTechniciansByType((current) => ({
                                ...current,
                                [key]: event.target.value === "__none__" ? "" : event.target.value,
                              }))
                            }
                            sx={{ mt: 0.5 }}
                          >
                            <MenuItem value="__none__">Leave unassigned</MenuItem>
                            {eligibleTechnicians.map((technician) => {
                              const listedSkills = (technician.skillIds || [])
                                .map(idOf)
                                .map((skillId) => skillsById.get(skillId))
                                .filter(Boolean);
                              const skillSummary = requiredSkillIds.length
                                ? requiredSkillLabels.join(", ") || `${requiredSkillIds.length} required skills`
                                : listedSkills.join(", ");
                              return (
                                <MenuItem key={idOf(technician)} value={idOf(technician)}>
                                  <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between" sx={{ width: "100%" }}>
                                    <Box sx={{ minWidth: 0 }}>
                                      <Typography variant="body2" noWrap>{technician.name}</Typography>
                                      <Typography variant="caption" color="text.secondary" noWrap>{skillSummary}</Typography>
                                    </Box>
                                    <Chip
                                      size="small"
                                      variant="outlined"
                                      color="success"
                                      label={requiredSkillIds.length ? "Qualified" : "Skilled"}
                                    />
                                  </Stack>
                                </MenuItem>
                              );
                            })}
                            {!eligibleTechnicians.length && !techniciansLoading && !technicianLoadError ? (
                              <MenuItem value="__unavailable__" disabled>No eligible technicians available</MenuItem>
                            ) : null}
                          </LineTextField>

                          {techniciansLoading ? (
                            <Typography variant="caption" color="text.secondary">Loading technicians and skills…</Typography>
                          ) : null}
                          {technicianLoadError ? (
                            <Alert severity="error" variant="outlined" sx={{ mt: 1 }}>
                              {technicianLoadError} You can continue without assigning a technician.
                            </Alert>
                          ) : null}
                          {technicianSkillsError && !technicianLoadError ? (
                            <Alert severity="warning" variant="outlined" sx={{ mt: 1 }}>
                              Skill names could not be loaded; qualification is still checked using skill IDs.
                            </Alert>
                          ) : null}
                          {!techniciansLoading && !technicianLoadError && !eligibleTechnicians.length ? (
                            <Alert severity="warning" variant="outlined" sx={{ mt: 1 }}>
                              {requiredSkillIds.length
                                ? "No active technician matches all required skills."
                                : "No active, available skilled technicians were found."} You can continue without an assignment.
                            </Alert>
                          ) : null}
                        </Box>
                      }
                      onDateChange={(date) =>
                        setScheduleDetails((current) => ({
                          ...current,
                          [key]: { ...current[key], date, timeSlotId: "", slotKey: "", startTime: "", endTime: "", preferredStartTime: "" },
                        }))
                      }
                      onSlotChange={(slot) =>
                        setScheduleDetails((current) => ({
                          ...current,
                          [key]: {
                            ...current[key],
                            timeSlotId: slot.timeSlotId || slot._id,
                            slotKey: slot.slotKey,
                            startTime: slot.startTime,
                            endTime: slot.endTime,
                          },
                        }))
                      }
                    />
                  );
                })}
              </Stack>
            }
            totals={orderTotals}
            paymentMethod={paymentMethod}
            paymentStatus={paymentStatus}
            amountReceived={amountReceived}
            transactionRef={transactionRef}
            discountAmount={discountAmount}
            discountDraft={discountDraft}
            onMethodChange={(method) => {
              setPaymentMethod(method);
              if (method === "CASH") setTransactionRef("");
            }}
            onStatusChange={(status) => {
              setPaymentStatus(status);
              // Reset amount/ref when switching to Pay Later
              if (status === "UNPAID") {
                setAmountReceived("");
                setTransactionRef("");
              }
            }}
            onAmountChange={setAmountReceived}
            onTransactionRefChange={setTransactionRef}
            onDiscountDraftChange={setDiscountDraft}
            onApplyDiscount={applyDiscount}
            onEditCustomer={() => setActiveStep(0)}
            onEditItems={() => setActiveStep(1)}
          />
        )}
      </BookingShell>

      <Dialog
        open={leaveConfirmOpen}
        onClose={() => setLeaveConfirmOpen(false)}
        aria-labelledby="leave-order-booking-title"
      >
        <DialogTitle id="leave-order-booking-title">
          Leave order booking?
        </DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            Your order details may be lost if you leave this page.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setLeaveConfirmOpen(false)}>Stay</Button>
          <Button color="error" variant="contained" onClick={leaveBooking}>
            Leave
          </Button>
        </DialogActions>
      </Dialog>

      {/* PAYMENT & ORDER SUCCESS POPUP MODAL */}
      <Dialog
        open={successDialogOpen}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: "16px",
            p: 2,
            textAlign: "center",
          },
        }}
      >
        <DialogContent sx={{ pt: 3, pb: 2 }}>
          {/* Success Icon */}
          <Box
            sx={{
              width: 72,
              height: 72,
              marginInline: "auto",
              marginBottom: theme.spacing(2.5),
              borderRadius: "50%",
              bgcolor: alpha(theme.palette.primary.main, 0.1),
              display: "grid",
              placeItems: "center",
            }}
          >
            <CheckCircle
              sx={{ fontSize: 44, color: theme.palette.primary.main }}
            />
          </Box>

          <Typography
            variant="h5"
            fontWeight={800}
            color="text.primary"
            sx={{ marginBottom: theme.spacing(2.5) }}
          >
            Order Placed Successfully!
          </Typography>
          {/* Summary Box */}
          <Box
            sx={{
              p: 2.5,
              borderRadius: "10px",
              bgcolor: theme.palette.surface.lane,
              border: `1px solid ${theme.palette.divider}`,
              textAlign: "left",
              marginBottom: theme.spacing(2),
            }}
          >
            <Stack spacing={1.25}>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography variant="body2" color="text.secondary">
                  Customer
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {customerDetails.fullName}
                </Typography>
              </Box>
              <Divider sx={{ my: 1 }} />
              <Stack spacing={1.25}>
                {createdOrders.map((createdOrder) => {
                  const isSiteVisit =
                    createdOrder.requiresSiteVisit ||
                    createdOrder.fulfillmentGroups?.some((group) => group.type === "SITE_VISIT");
                  const schedule = createdOrder.fulfillmentGroups?.[0];
                  const quotePending = isSiteVisit && Number(createdOrder.totalAmount) === 0;
                  return (
                    <Box
                      key={createdOrder._id || createdOrder.orderNumber}
                      sx={{
                        p: 1.25,
                        border: `1px solid ${theme.palette.divider}`,
                        borderRadius: "8px",
                      }}
                    >
                      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                        <Box>
                          <Typography variant="body2" fontWeight={750}>
                            {isSiteVisit ? "Mosquito Net · Site Visit" : "Product Installation"}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {schedule?.date
                              ? `${new Date(schedule.date).toLocaleDateString("en-IN")} · ${schedule.startTime || "Time pending"}`
                              : "Schedule saved"}
                          </Typography>
                        </Box>
                        <Chip
                          label={createdOrder.orderNumber || "ORD-CONFIRMED"}
                          color="primary"
                          size="small"
                          sx={{ fontWeight: 800, borderRadius: "6px" }}
                        />
                      </Stack>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 0.75 }}>
                        <Chip
                          label={quotePending ? "QUOTE PENDING" : createdOrder.paymentStatus || "PENDING"}
                          color={quotePending ? "warning" : createdOrder.paymentStatus === "PAID" ? "success" : "default"}
                          size="small"
                          variant="outlined"
                          sx={{ fontWeight: 700 }}
                        />
                        <Typography variant="body2" fontWeight={700}>
                          {quotePending ? "Quote Pending" : formatCurrency(createdOrder.totalAmount)}
                        </Typography>
                      </Stack>
                    </Box>
                  );
                })}
              </Stack>
              {!hasSiteVisitOrder ? (
                <>
                  <Divider sx={{ margin: theme.spacing(0.5, 0) }} />
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Typography variant="subtitle2" fontWeight={800}>
                      Total Amount
                    </Typography>
                    <Typography
                      variant="subtitle1"
                      fontWeight={800}
                      color={theme.palette.primary.main}
                    >
                      {formatCurrency(
                        createdOrders.length
                          ? createdOrders.reduce((sum, createdOrder) => sum + Number(createdOrder.totalAmount || 0), 0)
                          : orderTotals.totalAmount,
                      )}
                    </Typography>
                  </Box>
                </>
              ) : null}
              {!hasSiteVisitOrder && cartItems.some((item) => item.pricePending) ? (
                <Typography variant="caption" color="text.secondary">
                  Site-visit pricing will be confirmed after measurement.
                </Typography>
              ) : null}
            </Stack>
          </Box>
        </DialogContent>

        <DialogActions
          sx={{ p: 2, justifyContent: "center", gap: 1.5, flexWrap: "wrap" }}
        >
          <Button
            variant="outlined"
            startIcon={<RestartAlt />}
            onClick={handleResetForNewOrder}
            sx={{
              borderRadius: "8px",
              fontWeight: 700,
              borderColor: theme.palette.divider,
            }}
          >
            Create Another Order
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              setSuccessDialogOpen(false);
              if (onOrderCompleted) onOrderCompleted();
              else navigate(ROUTES.ORDERS);
            }}
            sx={{
              borderRadius: "8px",
              px: 3,
              fontWeight: 750,
              bgcolor: theme.palette.primary.main,
              "&:hover": { bgcolor: theme.palette.primary.dark },
            }}
          >
            View Orders List
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default OrderBooking;
