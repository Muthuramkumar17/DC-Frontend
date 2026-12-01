/**
 * @file OrderPrice.jsx
 * @description Enterprise Order Pricing presentation component with full breakdown.
 */
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Chip from "@mui/material/Chip";
import { formatCurrency } from "../../utils/format.js";

export const OrderPrice = ({
  unitPrice = 0,
  quantity = 1,
  cgstRate = 0,
  sgstRate = 0,
  cgstAmount = 0,
  sgstAmount = 0,
  taxAmount = 0,
  discountAmount = 0,
  additionalCharges = 0,
  subtotal = 0,
  totalAmount = 0,
  paidAmount = 0,
  compact = false,
  currency = "₹",
}) => {
  const calculatedSubtotal = subtotal || (unitPrice * Number(quantity || 1));
  const calculatedTaxes = taxAmount || (cgstAmount + sgstAmount);
  const calculatedTotal = totalAmount || (calculatedSubtotal + calculatedTaxes + Number(additionalCharges || 0) - Number(discountAmount || 0));
  const balanceDue = Math.max(0, calculatedTotal - Number(paidAmount || 0));

  if (compact) {
    return (
      <Paper variant="outlined" sx={{ p: 2, bgcolor: "background.paper" }}>
        <Stack spacing={1}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Typography variant="body2" color="text.secondary">Quantity × Unit Price</Typography>
            <Typography variant="body2" fontWeight={600}>
              {quantity} × {formatCurrency(unitPrice)}
            </Typography>
          </Box>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Typography variant="body2" color="text.secondary">Subtotal</Typography>
            <Typography variant="body2" fontWeight={600}>{formatCurrency(calculatedSubtotal)}</Typography>
          </Box>
          {calculatedTaxes > 0 ? (
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Typography variant="body2" color="text.secondary">Taxes (GST)</Typography>
              <Typography variant="body2">{formatCurrency(calculatedTaxes)}</Typography>
            </Box>
          ) : null}
          {discountAmount > 0 ? (
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Typography variant="body2" color="success.main">Discount</Typography>
              <Typography variant="body2" color="success.main">- {formatCurrency(discountAmount)}</Typography>
            </Box>
          ) : null}
          <Divider sx={{ my: 0.5 }} />
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Typography variant="subtitle2" fontWeight={700}>Total Payable</Typography>
            <Typography variant="subtitle1" fontWeight={800} color="primary.main">
              {formatCurrency(calculatedTotal)}
            </Typography>
          </Box>
        </Stack>
      </Paper>
    );
  }

  return (
    <Paper variant="outlined" sx={{ p: 2.5, bgcolor: "background.paper", width: "100%" }}>
      <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 2, textTransform: "uppercase", letterSpacing: 0.5 }}>
        Financial Summary
      </Typography>
      <Stack spacing={1.25}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Typography variant="body2" color="text.secondary">Base Unit Price</Typography>
          <Typography variant="body2" fontWeight={500}>{formatCurrency(unitPrice)}</Typography>
        </Box>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Typography variant="body2" color="text.secondary">Ordered Quantity</Typography>
          <Typography variant="body2" fontWeight={600}>× {quantity}</Typography>
        </Box>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Typography variant="body2" color="text.secondary">Gross Subtotal</Typography>
          <Typography variant="body2" fontWeight={600}>{formatCurrency(calculatedSubtotal)}</Typography>
        </Box>

        {cgstAmount > 0 || cgstRate > 0 ? (
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Typography variant="caption" color="text.secondary">
              CGST {cgstRate ? `(${cgstRate}%)` : ""}
            </Typography>
            <Typography variant="caption">{formatCurrency(cgstAmount)}</Typography>
          </Box>
        ) : null}

        {sgstAmount > 0 || sgstRate > 0 ? (
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Typography variant="caption" color="text.secondary">
              SGST {sgstRate ? `(${sgstRate}%)` : ""}
            </Typography>
            <Typography variant="caption">{formatCurrency(sgstAmount)}</Typography>
          </Box>
        ) : null}

        {additionalCharges > 0 ? (
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Typography variant="body2" color="text.secondary">Additional / Service Charges</Typography>
            <Typography variant="body2">{formatCurrency(additionalCharges)}</Typography>
          </Box>
        ) : null}

        {discountAmount > 0 ? (
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Typography variant="body2" color="success.main">Promotional Discount</Typography>
            <Typography variant="body2" color="success.main" fontWeight={600}>
              - {formatCurrency(discountAmount)}
            </Typography>
          </Box>
        ) : null}

        <Divider sx={{ my: 1 }} />

        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Typography variant="subtitle1" fontWeight={700}>Total Amount</Typography>
          <Typography variant="h6" fontWeight={800} color="primary.main">
            {formatCurrency(calculatedTotal)}
          </Typography>
        </Box>

        {paidAmount > 0 ? (
          <>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", pt: 0.5 }}>
              <Typography variant="body2" color="text.secondary">Amount Paid</Typography>
              <Chip label={`Paid: ${formatCurrency(paidAmount)}`} size="small" color="success" variant="outlined" />
            </Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Typography variant="body2" fontWeight={600} color={balanceDue > 0 ? "warning.main" : "text.secondary"}>
                Balance Due
              </Typography>
              <Typography variant="subtitle2" fontWeight={700} color={balanceDue > 0 ? "warning.dark" : "text.primary"}>
                {formatCurrency(balanceDue)}
              </Typography>
            </Box>
          </>
        ) : null}
      </Stack>
    </Paper>
  );
};

export default OrderPrice;
