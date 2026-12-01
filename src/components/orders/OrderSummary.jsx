import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Paper from "@mui/material/Paper";
import Chip from "@mui/material/Chip";
import { alpha, useTheme } from "@mui/material/styles";
import ShoppingBagOutlined from "@mui/icons-material/ShoppingBagOutlined";
import PersonOutline from "@mui/icons-material/PersonOutline";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import LocationOnOutlined from "@mui/icons-material/LocationOnOutlined";
import { formatCurrency } from "../../utils/format.js";
import { getProductVisual, handleProductImageError } from "./orderTrackingConfig.js";

const OrderSummary = ({ customer, address, items = [], schedules = [], totals }) => {
  const theme = useTheme();

  const addressLine = [
    address?.doorNo,
    address?.apartmentName,
    address?.street,
    address?.area,
    address?.city,
    address?.state,
    address?.pincode,
  ].filter(Boolean).join(", ");

  return (
    <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
      <Stack spacing={2.25}>
        {/* Header */}
        <Stack direction="row" spacing={1} alignItems="center">
          <Box
            sx={{
              width: 32,
              height: 32,
              borderRadius: "8px",
              display: "grid",
              placeItems: "center",
              bgcolor: alpha(theme.palette.primary.main, 0.12),
              color: "primary.main",
            }}
          >
            <ShoppingBagOutlined sx={{ fontSize: 18 }} />
          </Box>
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: "text.primary" }}>
              Order Cart Summary
            </Typography>
            <Typography variant="caption" sx={{ color: "text.secondary" }}>
              {items.length} {items.length === 1 ? "Item" : "Items"} selected
            </Typography>
          </Box>
        </Stack>

        <Divider />

        {/* Customer & Address Quick Chip Box */}
        <Paper
          elevation={0}
          sx={{
            p: 1.5,
            borderRadius: "12px",
            border: `1px solid ${theme.palette.divider}`,
            bgcolor: theme.palette.surface?.subtle || alpha(theme.palette.background.default, 0.5),
          }}
        >
          <Stack spacing={1}>
            <Stack direction="row" spacing={1} alignItems="center">
              <PersonOutline sx={{ fontSize: 16, color: "primary.main" }} />
              <Typography variant="body2" sx={{ fontWeight: 750, color: "text.primary" }} noWrap>
                {customer?.fullName || "No Customer Selected"}
              </Typography>
            </Stack>
            {customer?.mobile ? (
              <Typography variant="caption" sx={{ color: "text.secondary", pl: 3 }}>
                {customer.mobile}
              </Typography>
            ) : null}
            {addressLine ? (
              <Stack direction="row" spacing={1} alignItems="flex-start" sx={{ mt: 0.5 }}>
                <LocationOnOutlined sx={{ fontSize: 16, color: "primary.main", mt: 0.2 }} />
                <Typography variant="caption" sx={{ color: "text.secondary", lineHeight: 1.4 }}>
                  {addressLine}
                </Typography>
              </Stack>
            ) : null}
          </Stack>
        </Paper>

        {/* Items List with Visual Thumbnails */}
        <Box>
          <Typography variant="caption" sx={{ fontWeight: 800, color: "text.secondary", textTransform: "uppercase", letterSpacing: "0.04em" }}>
            Cart Items
          </Typography>

          {items.length ? (
            <Stack spacing={1.25} sx={{ mt: 1 }}>
              {items.map((item) => {
                const prodName = item.product?.productName || item.product?.name || "Product";
                const visual = getProductVisual(prodName, theme, item.product?.imageUrl);
                const IconComp = visual.Icon;

                return (
                  <Paper
                    key={item.id}
                    elevation={0}
                    sx={{
                      p: 1.25,
                      borderRadius: "10px",
                      border: `1px solid ${theme.palette.divider}`,
                      bgcolor: "background.paper",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 1.25,
                      transition: "all 0.18s ease",
                      "&:hover": {
                        borderColor: "primary.main",
                        bgcolor: alpha(theme.palette.primary.main, 0.02),
                      },
                    }}
                  >
                    {/* Visual Image / Thumbnail */}
                    <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0, flex: 1 }}>
                      <Box
                        sx={{
                          width: 44,
                          height: 44,
                          borderRadius: "8px",
                          overflow: "hidden",
                          bgcolor: visual.bg,
                          display: "grid",
                          placeItems: "center",
                          flexShrink: 0,
                          border: `1px solid ${theme.palette.divider}`,
                        }}
                      >
                        {visual.image ? (
                          <Box
                            component="img"
                            src={visual.image}
                            alt={prodName}
                            onError={(event) => handleProductImageError(event, visual.fallbackImage)}
                            sx={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        ) : (
                          <IconComp sx={{ fontSize: 20, color: visual.accent }} />
                        )}
                      </Box>

                      {/* Item Details */}
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 750, color: "text.primary" }} noWrap>
                          {prodName}
                        </Typography>
                        <Typography variant="caption" sx={{ color: "text.secondary", display: "block" }} noWrap>
                          {item.variant?.displayName || "Standard"}
                          {!item.product?.requiresSiteVisit ? ` · Qty: ${item.quantity}` : ""}
                        </Typography>
                      </Box>
                    </Stack>

                    {/* Price */}
                    <Box sx={{ textAlign: "right", flexShrink: 0 }}>
                      {item.pricePending ? (
                        <Chip
                          label="Quote Pending"
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: "0.68rem",
                            fontWeight: 750,
                            bgcolor: alpha(theme.palette.info.main, 0.12),
                            color: "info.main",
                          }}
                        />
                      ) : (
                        <>
                          <Typography variant="body2" sx={{ fontWeight: 800, color: "text.primary", fontVariantNumeric: "tabular-nums" }}>
                            {formatCurrency(item.totalAmount)}
                          </Typography>
                          <Typography variant="caption" sx={{ color: "text.secondary", fontVariantNumeric: "tabular-nums" }}>
                            @{formatCurrency(item.unitPrice)}
                          </Typography>
                        </>
                      )}
                    </Box>
                  </Paper>
                );
              })}
            </Stack>
          ) : (
            <Box
              sx={{
                py: 4,
                textAlign: "center",
                borderRadius: "10px",
                border: `1.5px dashed ${theme.palette.divider}`,
                mt: 1,
              }}
            >
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                Cart is currently empty.
              </Typography>
              <Typography variant="caption" sx={{ color: "text.disabled" }}>
                Add items from the product panel.
              </Typography>
            </Box>
          )}
        </Box>

        {/* Schedules Preview */}
        {schedules.length ? (
          <>
            <Divider />
            <Box>
              <Typography variant="caption" sx={{ fontWeight: 800, color: "text.secondary", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Fulfillment Schedules
              </Typography>
              <Stack spacing={1} sx={{ mt: 1 }}>
                {schedules.map((schedule) => (
                  <Paper
                    key={schedule.key}
                    elevation={0}
                    sx={{
                      p: 1.25,
                      borderRadius: "10px",
                      border: `1px solid ${theme.palette.divider}`,
                      bgcolor: theme.palette.surface?.subtle || "background.default",
                    }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center">
                      <CalendarMonthOutlined sx={{ fontSize: 16, color: "primary.main" }} />
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 750, color: "text.primary" }}>
                          {schedule.type === "SITE_VISIT" ? "Site Measurement Visit" : "Product Installation"}
                        </Typography>
                        <Typography variant="caption" sx={{ color: "text.secondary" }}>
                          {schedule.date || "Date not picked"} · {schedule.timeSlot || "Slot not picked"}
                        </Typography>
                      </Box>
                    </Stack>
                  </Paper>
                ))}
              </Stack>
            </Box>
          </>
        ) : null}

        <Divider />

        {/* Total Summary */}
        <Box sx={{ pt: 0.5 }}>
          <Stack spacing={1} sx={{ fontVariantNumeric: "tabular-nums" }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                Estimated Total
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 850, color: "primary.main" }}>
                {formatCurrency(totals?.totalAmount || 0)}
              </Typography>
            </Stack>
            {items.some((item) => item.pricePending) ? (
              <Typography variant="caption" sx={{ color: "text.secondary", lineHeight: 1.4 }}>
                * Site measurement product prices are quoted after technician visit.
              </Typography>
            ) : null}
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
};

export default OrderSummary;
