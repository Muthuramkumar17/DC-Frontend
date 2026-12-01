import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";

import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import EngineeringOutlined from "@mui/icons-material/EngineeringOutlined";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import PersonOutline from "@mui/icons-material/PersonOutline";
import ReceiptLongOutlined from "@mui/icons-material/ReceiptLongOutlined";

import { QRCodeSVG } from "qrcode.react";

import { formatCurrency } from "../../utils/format.js";

const COMPANY_NAME = "Jolly Home Needs";
const EMPTY_VALUE = "Not provided";

const tabularNumberStyles = {
  fontVariantNumeric: "tabular-nums",
};

const formatDate = (value) => {
  if (!value) return EMPTY_VALUE;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return EMPTY_VALUE;
  }

  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
};

const formatTime = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return `${new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date)}`;
};

const formatStatus = (value, fallback = "") =>
  String(value || fallback)
    .replace(/_/g, " ")
    .trim()
    .toUpperCase();

const hasValue = (value) =>
  value !== null &&
  value !== undefined &&
  (typeof value !== "string" || value.trim() !== "");

const displayValue = (value, emptyText = EMPTY_VALUE) =>
  hasValue(value) ? value : emptyText;

const getStatusStyles = (theme, status) => {
  const normalizedStatus = formatStatus(status);

  if (
    normalizedStatus.includes("CANCEL") ||
    normalizedStatus.includes("REJECT") ||
    normalizedStatus.includes("FAILED")
  ) {
    return {
      color: theme.palette.error.dark,
      bgcolor: alpha(theme.palette.error.main, 0.1),
      borderColor: alpha(theme.palette.error.main, 0.2),
    };
  }

  if (
    normalizedStatus.includes("COMPLETE") ||
    normalizedStatus.includes("DELIVER") ||
    normalizedStatus.includes("CLOSED")
  ) {
    return {
      color: theme.palette.success.dark,
      bgcolor: alpha(theme.palette.success.main, 0.1),
      borderColor: alpha(theme.palette.success.main, 0.2),
    };
  }

  if (
    normalizedStatus.includes("PENDING") ||
    normalizedStatus.includes("DRAFT") ||
    normalizedStatus.includes("WAITING")
  ) {
    return {
      color: theme.palette.warning.dark,
      bgcolor: alpha(theme.palette.warning.main, 0.1),
      borderColor: alpha(theme.palette.warning.main, 0.22),
    };
  }

  return {
    color: theme.palette.primary.dark,
    bgcolor: alpha(theme.palette.primary.main, 0.09),
    borderColor: alpha(theme.palette.primary.main, 0.18),
  };
};

const StatusChip = ({ status, fallback = "DRAFT" }) => {
  const label = formatStatus(status, fallback);

  if (!label) return null;

  return (
    <Chip
      size="small"
      label={label}
      sx={(theme) => ({
        height: 26,
        maxWidth: 160,
        color: getStatusStyles(theme, status).color,
        bgcolor: getStatusStyles(theme, status).bgcolor,
        border: "1px solid",
        borderColor: getStatusStyles(theme, status).borderColor,
        borderRadius: 1.5,
        fontSize: 9.5,
        fontWeight: 900,
        letterSpacing: "0.045em",
        "& .MuiChip-label": {
          px: 1.1,
          overflow: "hidden",
          textOverflow: "ellipsis",
        },
      })}
    />
  );
};

const SectionHeader = ({
  icon: Icon,
  title,
  action = null,
}) => (
  <Stack
    direction="row"
    alignItems="center"
    justifyContent="space-between"
    spacing={1.5}
  >
    <Stack
      direction="row"
      alignItems="center"
      spacing={1.15}
      sx={{ minWidth: 0 }}
    >
      <Box
        sx={(theme) => ({
          width: 34,
          height: 34,
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
          color: theme.palette.primary.dark,
          bgcolor: alpha(theme.palette.primary.main, 0.08),
          border: `1px solid ${alpha(
            theme.palette.primary.main,
            0.11
          )}`,
          borderRadius: 2,
        })}
      >
        <Icon sx={{ fontSize: 18 }} />
      </Box>

      <Typography
        variant="subtitle2"
        sx={{
          minWidth: 0,
          fontSize: 15,
          fontWeight: 900,
          lineHeight: 1.25,
          letterSpacing: "-0.015em",
        }}
      >
        {title}
      </Typography>
    </Stack>

    {action}
  </Stack>
);

const DetailItem = ({
  label,
  value,
  secondary,
  strong = false,
  align = "left",
  emptyText = EMPTY_VALUE,
}) => (
  <Box sx={{ minWidth: 0 }}>
    <Typography
      variant="caption"
      color="text.secondary"
      sx={{
        display: "block",
        mb: 0.4,
        fontSize: 10.5,
        fontWeight: 700,
        letterSpacing: "0.025em",
      }}
    >
      {label}
    </Typography>

    <Typography
      variant="body2"
      data-empty-value={!hasValue(value) ? "true" : undefined}
      sx={{
        fontWeight: strong ? 850 : 650,
        lineHeight: 1.5,
        textAlign: align,
        overflowWrap: "anywhere",
        ...tabularNumberStyles,
      }}
    >
      {displayValue(value, emptyText)}
    </Typography>

    {secondary ? (
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{
          display: "block",
          mt: 0.35,
          lineHeight: 1.45,
          overflowWrap: "anywhere",
        }}
      >
        {secondary}
      </Typography>
    ) : null}
  </Box>
);

const AmountRow = ({
  label,
  value,
  muted = false,
}) => (
  <Stack
    direction="row"
    alignItems="baseline"
    justifyContent="space-between"
    spacing={2}
    sx={{ py: 0.6 }}
  >
    <Typography
      variant="body2"
      color={muted ? "text.disabled" : "text.secondary"}
      sx={{ fontWeight: 550 }}
    >
      {label}
    </Typography>

    <Typography
      variant="body2"
      data-empty-value={muted ? "true" : undefined}
      color={muted ? "text.disabled" : "text.primary"}
      sx={{
        fontWeight: 800,
        textAlign: "right",
        ...tabularNumberStyles,
      }}
    >
      {value}
    </Typography>
  </Stack>
);

const ContentSection = ({
  children,
  divider = true,
}) => (
  <>
    <Box sx={{ py: 2.5 }}>{children}</Box>
    {divider ? <Divider /> : null}
  </>
);

export const buildOrderAcknowledgement = ({
  order,
  visits = [],
}) => {
  const serviceVisit =
    visits.find(
      (row) =>
        String(row?.visitType || "").toUpperCase() ===
        "SERVICE"
    ) || visits[0];

  const address = order?.address || {};
  const firstItem = order?.items?.[0] || {};

  const quantity = Number(
    firstItem.quantity ?? order?.quantity ?? 1
  );

  const unitPrice = Number(
    firstItem.unitPrice ?? order?.unitPrice ?? 0
  );

  const cgstAmount = Number(order?.cgstAmount || 0);
  const sgstAmount = Number(order?.sgstAmount || 0);
  const subtotal = unitPrice * quantity;

  const orderId =
    order?.orderNumber ||
    order?._id ||
    "";

  const quotedAmount = Number(order?.quotedAmount || 0);

  const pendingPrice = Boolean(
    order?.product?.requiresSiteVisit &&
      !quotedAmount &&
      !unitPrice
  );

  const addressLine = [
    address.doorNo,
    address.street,
    address.area,
    address.city,
    address.state,
    address.pincode,
  ]
    .filter(Boolean)
    .join(", ");

  const technician = serviceVisit?.technician || {};

  const productName =
    firstItem?.product?.productName ||
    firstItem?.product?.name ||
    order?.product?.productName ||
    order?.product?.name ||
    "";

  const variantSku =
    firstItem?.variant?.sku ||
    order?.variant?.sku ||
    "";

  return {
    orderId,
    qrValue: orderId
      ? `JOLLY-ORDER:${orderId}`
      : "",

    status: order?.status || "DRAFT",
    createdAt: order?.createdAt,

    customer: {
      name:
        order?.customer?.fullName ||
        order?.customer?.name ||
        "",
      phone:
        order?.customer?.mobile ||
        order?.customer?.phone ||
        "",
      email: order?.customer?.email || "",
      address:
        addressLine ||
        address.label ||
        "",
    },

    product: {
      name: productName,
      attributes: variantSku
        ? `SKU: ${variantSku}`
        : "",
      quantity,
      unitPrice: pendingPrice
        ? null
        : unitPrice,
      lineTotal: pendingPrice
        ? null
        : subtotal,
    },

    schedule: {
      date: serviceVisit?.scheduledStart
        ? formatDate(serviceVisit.scheduledStart)
        : "",
      time: serviceVisit?.scheduledStart
        ? `${formatTime(
            serviceVisit.scheduledStart
          )}${
            serviceVisit.scheduledEnd
              ? ` – ${formatTime(
                  serviceVisit.scheduledEnd
                )}`
              : ""
          }`
        : "",
      status: serviceVisit?.status || "",
    },

    technician: {
      name:
        technician?.name ||
        technician?.fullName ||
        "",
      phone:
        technician?.mobile ||
        technician?.phone ||
        "",
    },

    pricing: {
      quantity,
      subtotal,
      cgstRate: Number(order?.cgstRate || 0),
      cgstAmount,
      sgstRate: Number(order?.sgstRate || 0),
      sgstAmount,
      totalTax: cgstAmount + sgstAmount,
      total: Number(
        order?.totalAmount ??
          subtotal + cgstAmount + sgstAmount
      ),
      pending: pendingPrice,
    },
  };
};

const AcknowledgementSlip = ({
  data,
  mode = "preview",
}) => {
  const isDocument = mode === "document";

  const customer = data?.customer || {};
  const product = data?.product || {};
  const schedule = data?.schedule || {};
  const technician = data?.technician || {};
  const pricing = data?.pricing || {};

  const orderId =
    data?.orderId ||
    data?.bookingId ||
    "";

  const qrValue =
    data?.qrValue ||
    (orderId
      ? `JOLLY-ORDER:${orderId}`
      : "");

  const hasCustomerContact =
    hasValue(customer.phone) ||
    hasValue(customer.email);

  const hasTechnicianContact =
    hasValue(technician.phone);

  const hasScheduleStatus =
    hasValue(schedule.status);

  const hasTax =
    Number(pricing.totalTax || 0) > 0;

  const hasCgst =
    Number(pricing.cgstAmount || 0) > 0;

  const hasSgst =
    Number(pricing.sgstAmount || 0) > 0;

  const isPricePending =
    Boolean(pricing.pending);

  const subtotalValue = isPricePending
    ? "Price"
    : formatCurrency(pricing.subtotal || 0);

  const totalValue = isPricePending
    ? "Price"
    : formatCurrency(pricing.total || 0);

  const lineTotal = Number(product.lineTotal);
  const unitPrice = Number(product.unitPrice);
  const quantity = Number(product.quantity);
  const calculatedAmount = unitPrice * quantity;
  const productAmount =
    hasValue(product.lineTotal) && Number.isFinite(lineTotal)
      ? lineTotal
      : hasValue(product.unitPrice) && Number.isFinite(unitPrice)
        ? quantity > 0 && Number.isFinite(calculatedAmount)
          ? calculatedAmount
          : unitPrice
        : null;

  return (
    <Box
      component={isDocument ? "article" : "aside"}
      className={
        isDocument
          ? "ack-slip-document"
          : "ack-slip-preview"
      }
      sx={(theme) => ({
        boxSizing: "border-box",
        width: "100%",
        maxWidth: isDocument
          ? "210mm"
          : "100%",
        minHeight: isDocument
          ? "297mm"
          : "auto",
        mx: "auto",
        color: isDocument
          ? "text.primary"
          : "common.white",
        bgcolor: isDocument
          ? "background.paper"
          : theme.palette.primary.dark,
        overflow: "hidden",

        ...(isDocument
          ? {}
          : {
              "& .MuiTypography-root": {
                color: "inherit",
              },
              "& .MuiTypography-root[data-empty-value='true']": {
                color: "rgba(255,255,255,0.62)",
              },
              "& .MuiDivider-root": {
                borderColor: "rgba(255,255,255,0.22)",
              },
              "& .MuiSvgIcon-root": {
                color: "rgba(255,255,255,0.92)",
              },
            }),

        ...(isDocument
          ? {
              p: {
                xs: 2.5,
                sm: 4,
                md: "14mm",
              },
            }
          : {
              borderLeft: {
                xs: "none",
                sm: `1px solid ${theme.palette.divider}`,
              },
            }),
      })}
    >
      <Box
        sx={(theme) => ({
          position: "relative",
          overflow: "hidden",
          ...(isDocument
            ? {
                p: { xs: 2.5, sm: 3 },
              }
            : {
                px: { xs: 2.25, sm: 2.75 },
                pt: { xs: 1.5, md: 4 },
                pb: { xs: 1.5, sm: 2 },
              }),
          color: "common.white",
          bgcolor: theme.palette.primary.dark,
          backgroundImage: "none",
          borderRadius: isDocument ? 3 : 0,
          mb: isDocument ? 3 : 0,
        })}
      >
        <Stack
          direction="row"
          alignItems="flex-start"
          justifyContent="space-between"
          spacing={2}
          sx={{
            position: "relative",
            zIndex: 1,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            {isDocument ? (
              <Typography
                variant="caption"
                sx={{
                  display: "block",
                  mb: 0.7,
                  color: "rgba(255,255,255,0.7)",
                  fontSize: 10,
                  fontWeight: 850,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                }}
              >
                {COMPANY_NAME}
              </Typography>
            ) : null}

            <Typography
              variant={isDocument ? "h4" : "h5"}
              sx={{
                fontSize: isDocument
                  ? 27
                  : 22,
                fontWeight: 950,
                lineHeight: 1.15,
                letterSpacing: "-0.035em",
              }}
            >
              Order Summary
            </Typography>

            {isDocument && hasValue(data?.createdAt) ? (
              <Typography
                variant="caption"
                sx={{
                  display: "block",
                  mt: 0.75,
                  color:
                    "rgba(255,255,255,0.7)",
                }}
              >
                {formatDate(data.createdAt)}
              </Typography>
            ) : null}
          </Box>

          {qrValue ? (
            <Box
              sx={{
                display: "grid",
                placeItems: "center",
                flexShrink: 0,
                p: 0.7,
                bgcolor: "common.white",
                borderRadius: 2,
                boxShadow:
                  "0 10px 24px rgba(0,0,0,0.16)",
              }}
            >
              <QRCodeSVG
                value={qrValue}
                size={isDocument ? 70 : 54}
                level="M"
                title={`Order ${orderId}`}
                bgColor="#ffffff"
                fgColor="#075f57"
              />
            </Box>
          ) : null}
        </Stack>

      </Box>

      <Stack
        spacing={0}
        sx={{
          px: isDocument
            ? 0
            : { xs: 2.25, sm: 2.75 },
          pb: isDocument
            ? 0
            : { xs: 2.5, sm: 3 },
        }}
      >
        <ContentSection>
          <SectionHeader
            icon={PersonOutline}
            title="Customer Details"
          />

          <Box
            sx={{ mt: 1.75 }}
          >
            <DetailItem
              label="Name"
              value={customer.name}
              strong
              emptyText={isDocument ? EMPTY_VALUE : "Choose a customer"}
            />

            {hasCustomerContact ? (
              <Stack spacing={1.75} sx={{ mt: 1.75 }}>
                {hasValue(customer.phone) ? (
                  <DetailItem
                    label="Phone"
                    value={customer.phone}
                  />
                ) : null}

                {hasValue(customer.email) ? (
                  <DetailItem
                    label="Email"
                    value={customer.email}
                  />
                ) : null}
              </Stack>
            ) : null}

            <Box sx={{ mt: 1.75 }}>
              <DetailItem
                label="Address"
                value={customer.address}
                emptyText={isDocument ? EMPTY_VALUE : "Add a location"}
              />
            </Box>
          </Box>
        </ContentSection>

        <ContentSection>
          <SectionHeader
            icon={Inventory2Outlined}
            title="Product"
          />

          <Box
            sx={{ mt: 1.75 }}
          >
            <Box
              sx={(theme) => ({
                display: "grid",
                gridTemplateColumns:
                  "minmax(0, 1fr) 78px 90px",
                gap: 0.75,
                px: 0.5,
                py: 1,
                bgcolor: alpha(
                  theme.palette.text.primary,
                  0.018
                ),
              })}
            >
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  fontSize: 9.5,
                  fontWeight: 850,
                  letterSpacing: "0.05em",
                }}
              >
                PRODUCT
              </Typography>

              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  fontSize: 9.5,
                  fontWeight: 850,
                  whiteSpace: "nowrap",
                  textAlign: "center",
                  letterSpacing: "0.05em",
                }}
              >
                QUANTITY
              </Typography>

              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  fontSize: 9.5,
                  fontWeight: 850,
                  textAlign: "right",
                  letterSpacing: "0.05em",
                }}
              >
                AMOUNT
              </Typography>
            </Box>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns:
                  "minmax(0, 1fr) 78px 90px",
                alignItems: "start",
                gap: 0.75,
                px: 0.5,
                py: 1.6,
              }}
            >
              <Stack spacing={1.1} sx={{ minWidth: 0 }}>
                {hasValue(product.name) ? (
                  <DetailItem
                    label="Product name"
                    value={product.name}
                    strong
                  />
                ) : (
                  <Typography
                    variant="body2"
                    data-empty-value="true"
                    sx={{ fontWeight: 650, lineHeight: 1.5 }}
                  >
                    {isDocument ? EMPTY_VALUE : "Choose a product"}
                  </Typography>
                )}

                {Array.isArray(product.attributes) && product.attributes.length ? (
                  <>
                    <DetailItem
                      label="Product attribute"
                      value={product.attributes.map((attribute) => attribute.name).filter(Boolean).join(" · ")}
                    />
                    <DetailItem
                      label="Attribute value"
                      value={product.attributes.map((attribute) => attribute.value).filter(Boolean).join(" · ")}
                    />
                  </>
                ) : hasValue(product.attributes) ? (
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{
                      display: "block",
                      mt: 0.35,
                      overflowWrap: "anywhere",
                    }}
                  >
                    {product.attributes}
                  </Typography>
                ) : null}
              </Stack>

              <Typography
                variant="body2"
                data-empty-value={
                  Number(product.quantity) > 0 ? undefined : "true"
                }
                sx={{
                  minWidth: 0,
                  textAlign: "center",
                  fontWeight: 750,
                  overflowWrap: "anywhere",
                  ...tabularNumberStyles,
                }}
              >
                {Number(product.quantity) > 0
                  ? product.quantity
                  : isDocument
                    ? EMPTY_VALUE
                    : "Choose quantity"}
              </Typography>

              <Typography
                variant="body2"
                data-empty-value={productAmount === null ? "true" : undefined}
                sx={{
                  minWidth: 0,
                  textAlign: "right",
                  fontWeight: 900,
                  overflowWrap: "break-word",
                  ...tabularNumberStyles,
                }}
              >
                {productAmount === null
                  ? "Price"
                  : formatCurrency(productAmount)}
              </Typography>
            </Box>
          </Box>
        </ContentSection>

        <ContentSection>
          <SectionHeader
            icon={CalendarMonthOutlined}
            title="Schedule"
            action={
              hasScheduleStatus ? (
                <StatusChip
                  status={schedule.status}
                  fallback=""
                />
              ) : null
            }
          />

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: 1.5,
              mt: 1.75,
            }}
          >
            <DetailItem
              label="Date"
              value={schedule.date}
              strong={hasValue(schedule.date)}
              emptyText={isDocument ? EMPTY_VALUE : "Choose a date"}
            />

            <DetailItem
              label="Preferred time"
              value={schedule.time}
              emptyText={isDocument ? EMPTY_VALUE : "Choose a time"}
            />
          </Box>
        </ContentSection>

        <ContentSection>
          <SectionHeader
            icon={EngineeringOutlined}
            title="Technician"
          />

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns:
                hasTechnicianContact
                  ? "repeat(2, minmax(0, 1fr))"
                  : "1fr",
              gap: 2,
              mt: 1.75,
            }}
          >
            <DetailItem
              label="Name"
              value={technician.name}
              strong={hasValue(
                technician.name
              )}
              emptyText={isDocument ? EMPTY_VALUE : "Not assigned"}
            />

            {hasTechnicianContact ? (
              <DetailItem
                label="Phone"
                value={technician.phone}
              />
            ) : null}
          </Box>
        </ContentSection>

        <ContentSection divider={false}>
          <Box
            sx={(theme) => ({
              position: "relative",
              overflow: "hidden",
              p: 2.25,
              color: isDocument
                ? theme.palette.primary.dark
                : theme.palette.common.white,
              bgcolor: isDocument
                ? alpha(theme.palette.primary.main, 0.055)
                : alpha(theme.palette.common.white, 0.1),
              border: `1px solid ${alpha(
                isDocument
                  ? theme.palette.primary.main
                  : theme.palette.common.white,
                isDocument ? 0.13 : 0.2
              )}`,
              borderRadius: 2.75,
            })}
          >
            <Box
              aria-hidden="true"
              sx={(theme) => ({
                position: "absolute",
                top: -48,
                right: -48,
                width: 125,
                height: 125,
                borderRadius: "50%",
                bgcolor: alpha(
                  theme.palette.primary.main,
                  0.045
                ),
                pointerEvents: "none",
              })}
            />

            <Box
              sx={{
                position: "relative",
                zIndex: 1,
              }}
            >
              <SectionHeader
                icon={ReceiptLongOutlined}
                title="Amount Summary"
              />

              <Stack sx={{ mt: 1.3 }}>
                <AmountRow
                  label="Quantity"
                  muted={Number(pricing.quantity) <= 0}
                  value={
                    Number(pricing.quantity) > 0
                      ? pricing.quantity
                      : isDocument
                        ? EMPTY_VALUE
                        : "Choose quantity"
                  }
                />

                <AmountRow
                  label="Subtotal"
                  value={subtotalValue}
                  muted={isPricePending}
                />

                {!isPricePending &&
                hasCgst ? (
                  <AmountRow
                    label={`CGST (${
                      pricing.cgstRate || 0
                    }%)`}
                    value={formatCurrency(
                      pricing.cgstAmount || 0
                    )}
                  />
                ) : null}

                {!isPricePending &&
                hasSgst ? (
                  <AmountRow
                    label={`SGST (${
                      pricing.sgstRate || 0
                    }%)`}
                    value={formatCurrency(
                      pricing.sgstAmount || 0
                    )}
                  />
                ) : null}

                {!isPricePending &&
                hasTax ? (
                  <AmountRow
                    label="Total tax"
                    value={formatCurrency(
                      pricing.totalTax || 0
                    )}
                  />
                ) : null}

                <Divider sx={{ my: 1 }} />

                <Stack
                  direction="row"
                  alignItems="flex-end"
                  justifyContent="space-between"
                  spacing={2}
                  sx={{ pt: 0.5 }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{
                        display: "block",
                        mb: 0.2,
                        fontSize: 10,
                        fontWeight: 850,
                        letterSpacing: "0.06em",
                      }}
                    >
                      GRAND TOTAL
                    </Typography>

                  </Box>

                  <Typography
                    variant="h5"
                    data-empty-value={
                      isPricePending ? "true" : undefined
                    }
                    sx={{
                      flexShrink: isPricePending ? 1 : 0,
                      color: "primary.dark",
                      fontSize: isPricePending ? 14 : 22,
                      fontWeight: isPricePending ? 800 : 950,
                      lineHeight: isPricePending ? 1.5 : 1.1,
                      letterSpacing: isPricePending ? "normal" : "-0.035em",
                      textAlign: "right",
                      ...tabularNumberStyles,
                    }}
                  >
                    {totalValue}
                  </Typography>
                </Stack>
              </Stack>
            </Box>
          </Box>
        </ContentSection>

        {isDocument ? (
          <>
            <Divider sx={{ my: 1 }} />

            <Box sx={{ pt: 2.5 }}>
              <Typography
                variant="subtitle2"
                sx={{
                  mb: 1.25,
                  fontWeight: 900,
                }}
              >
                Terms & Conditions
              </Typography>

              <Stack spacing={0.7}>
                {[
                  "This order summary confirms the order details and is not a tax invoice.",
                  "The service scope and final charges may change after on-site verification and customer approval.",
                  "Please ensure access to the service location at the scheduled time.",
                ].map((term, index) => (
                  <Typography
                    key={term}
                    variant="caption"
                    color="text.secondary"
                    sx={{ lineHeight: 1.6 }}
                  >
                    {index + 1}. {term}
                  </Typography>
                ))}
              </Stack>
            </Box>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(2, minmax(0, 1fr))",
                gap: 5,
                mt: 6,
              }}
            >
              {[
                "Customer signature",
                `For ${COMPANY_NAME}`,
              ].map((label) => (
                <Box
                  key={label}
                  sx={{
                    pt: 1,
                    borderTop: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  <Typography
                    variant="caption"
                    color="text.secondary"
                  >
                    {label}
                  </Typography>
                </Box>
              ))}
            </Box>
          </>
        ) : null}
      </Stack>
    </Box>
  );
};

export default AcknowledgementSlip;