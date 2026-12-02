import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import GlobalStyles from "@mui/material/GlobalStyles";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";

import jollyLogo from "../../assets/logo/Jollylight.png";
import { formatCurrency } from "../../utils/format.js";

const getId = (value) => String(value?._id || value?.id || value || "");

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
};

const formatAddress = (address) => {
  if (typeof address === "string") return address;
  if (!address || typeof address !== "object") return "";
  return [
    address.doorNo,
    address.apartmentName,
    address.street,
    address.area,
    address.city,
    address.state,
    address.pincode,
  ].filter(Boolean).join(", ");
};

const buildLookups = (catalog) => {
  const products = new Map((catalog?.products || []).map((product) => [getId(product), product]));
  const variants = new Map();
  const attributes = new Map();
  const values = new Map();

  Object.values(catalog?.optionsByProduct || {}).forEach((options) => {
    (options.attributes || []).forEach((attribute) => {
      attributes.set(getId(attribute), attribute);
      (attribute.values || []).forEach((value) => values.set(getId(value), value));
    });
    (options.variants || []).forEach((variant) => variants.set(getId(variant), variant));
  });

  return { products, variants, attributes, values };
};

const getVariantLabel = (variant, lookups) => {
  if (!variant || typeof variant !== "object") return "";
  if (variant.variantName || variant.name) return variant.variantName || variant.name;
  return (variant.variantCombination || [])
    .map((entry) => {
      const attribute = entry.attributeId && typeof entry.attributeId === "object"
        ? entry.attributeId
        : lookups.attributes.get(getId(entry.attributeId));
      const value = entry.valueId && typeof entry.valueId === "object"
        ? entry.valueId
        : lookups.values.get(getId(entry.valueId));
      const valueName = value?.value || value?.name || entry.value;
      if (attribute?.attributeName && valueName) return `${attribute.attributeName}: ${valueName}`;
      return valueName || attribute?.attributeName || "";
    })
    .filter(Boolean)
    .join(", ");
};

const getInvoiceLines = (order, invoice, items, lookups) => {
  const sourceItems = items?.length
      ? items
      : invoice?.invoiceItems?.length
        ? invoice.invoiceItems
        : order?.items || [];

  return sourceItems.map((item, index) => {
    const productRef = item.productId || item.product;
    const product = productRef && typeof productRef === "object"
      ? productRef.productName || productRef.name
        ? productRef
        : lookups.products.get(getId(productRef)) || productRef
      : lookups.products.get(getId(productRef));
    const variantRef = item.variantId || item.variant;
    const variant = variantRef && typeof variantRef === "object"
      ? variantRef.variantCombination || variantRef.variantName || variantRef.name
        ? variantRef
        : lookups.variants.get(getId(variantRef)) || variantRef
      : lookups.variants.get(getId(variantRef));
    const quantity = Number(item.quantity || 1);
    const unitPrice = Number(item.unitPrice ?? item.price ?? 0);
    const amount = Number(item.lineTotal ?? item.totalPrice ?? item.totalAmount ?? unitPrice * quantity);
    const taxAmount = Number(item.taxAmount ?? Math.max(0, amount - unitPrice * quantity));
    const code = item.code || item.productCode || product?.productCode || "";

    return {
      key: item._id || item.id || index,
      description:
        item.description ||
        item.title ||
        item.productName ||
        product?.productName ||
        product?.name ||
        "Product / service",
      code: /^ITEM-\d+$/.test(code) ? "" : code,
      variant:
        item.variantDescription ||
        item.variantLabel ||
        getVariantLabel(variant, lookups),
      quantity,
      unitPrice,
      taxAmount,
      amount,
    };
  });
};

const InvoicePreview = ({ order = {}, invoice = null, items = [], customer = null, address = null, catalog = null }) => {
  const lookups = buildLookups(catalog);
  const lines = getInvoiceLines(order, invoice, items, lookups);
  const subtotal = Number(invoice?.subtotal ?? order.subtotal ?? lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0));
  const discount = Number(invoice?.discount ?? order.discountAmount ?? order.discount ?? 0);
  const roundOff = Number(invoice?.roundOff ?? order.roundOffAmount ?? 0);
  const taxAmount = Number(invoice?.taxAmount ?? order.taxAmount ?? lines.reduce((sum, line) => sum + line.taxAmount, 0));
  const total = Number(invoice?.totalAmount ?? Math.max(0, Number(order.totalAmount ?? subtotal + taxAmount) - discount + roundOff));
  const amountPaid = Number(invoice?.amountPaid ?? order.amountReceived ?? order.paidAmount ?? 0);
  const balanceDue = Number(invoice?.balanceDue ?? Math.max(0, total - amountPaid));
  const resolvedCustomer = customer || (order.customer && typeof order.customer === "object" ? order.customer : null);
  const resolvedAddress = address || invoice?.billingAddressSnapshot || order.address || null;
  const invoiceNumber =
    invoice?.invoiceNumber ||
    order.invoiceNumber ||
    (order.orderNumber ? `INV-${order.orderNumber.replace(/^ORD-/, "")}` : "Invoice");
  const invoiceDate = invoice?.issuedAt || invoice?.issueDate || invoice?.createdAt || order.createdAt;
  const paymentStatus = invoice?.status || order.paymentStatus || "";

  return (
    <>
      <GlobalStyles
        styles={{
          "@media print": {
            "@page": { size: "A4 portrait", margin: "14mm" },
            "body *": { visibility: "hidden !important" },
            "#invoice-print-area, #invoice-print-area *": { visibility: "visible !important" },
            "#invoice-print-area": {
              position: "fixed !important",
              inset: "0 auto auto 0 !important",
              width: "100% !important",
              maxWidth: "none !important",
              minHeight: "0 !important",
              margin: "0 !important",
              padding: "0 !important",
              border: "0 !important",
              boxShadow: "none !important",
              overflow: "visible !important",
              zIndex: "999999 !important",
            },
            ".invoice-preview-no-print, .MuiBackdrop-root": { display: "none !important" },
            ".MuiDialog-root": { position: "static !important" },
            ".MuiDialog-container": { display: "block !important", height: "auto !important" },
            ".MuiDialog-paper": {
              maxWidth: "none !important",
              maxHeight: "none !important",
              margin: "0 !important",
              overflow: "visible !important",
              boxShadow: "none !important",
            },
          },
        }}
      />
      <Box
        id="invoice-print-area"
        sx={{
          width: "100%",
          maxWidth: 794,
          minHeight: 1122,
          mx: "auto",
          p: { xs: 2, sm: 4 },
          bgcolor: "#fff",
          color: "#18211f",
          border: 1,
          borderColor: "divider",
          boxShadow: (theme) => theme.palette.shadows.card,
          "@media print": {
            maxWidth: "none",
            minHeight: 0,
            p: 0,
            border: 0,
            boxShadow: "none",
          },
        }}
      >
        <Box sx={{ display: "grid", gridTemplateColumns: "1fr auto", alignItems: "start", columnGap: 4, mb: 3 }}>
          <Box sx={{ minWidth: 0 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 1 }}>
              <Box component="img" src={jollyLogo} alt="Jolly Home Needs" sx={{ width: 118, height: 52, objectFit: "contain", objectPosition: "left center" }} />
              <Typography sx={{ fontWeight: 700, fontSize: "1.05rem" }}>Jolly Home Needs</Typography>
            </Box>
            <Typography variant="body2" sx={{ color: "#52615d", mt: 0.5 }}>Invoice for products and services</Typography>
          </Box>
          <Box sx={{ textAlign: "right", flexShrink: 0 }}>
            <Typography sx={{ fontSize: "1.25rem", fontWeight: 700, letterSpacing: "0.04em" }}>INVOICE</Typography>
            <Typography variant="body2" sx={{ mt: 0.75 }}>Invoice No: {invoiceNumber}</Typography>
            <Typography variant="body2">Date: {formatDate(invoiceDate)}</Typography>
            {order.orderNumber ? <Typography variant="body2">Order Ref: {order.orderNumber}</Typography> : null}
          </Box>
        </Box>

        <Divider sx={{ borderColor: "#cfd8d5", mb: 2.5 }} />

        {resolvedCustomer || formatAddress(resolvedAddress) ? (
          <Box sx={{ mb: 2.5, display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 4 }}>
            <Typography sx={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.04em", color: "#52615d", mb: 0.5 }}>
              BILL TO
            </Typography>
            <Typography sx={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.04em", color: "#52615d", mb: 0.5 }}>
              SERVICE ADDRESS
            </Typography>
            <Box>
            {resolvedCustomer?.fullName ? <Typography variant="body2" sx={{ fontWeight: 600 }}>{resolvedCustomer.fullName}</Typography> : null}
            {resolvedCustomer?.mobile || resolvedCustomer?.phone ? (
              <Typography variant="body2" sx={{ color: "#52615d" }}>{resolvedCustomer.mobile || resolvedCustomer.phone}</Typography>
            ) : null}
            {resolvedCustomer?.email ? <Typography variant="body2" sx={{ color: "#52615d" }}>{resolvedCustomer.email}</Typography> : null}
            </Box>
            <Box>
              {formatAddress(resolvedAddress) ? formatAddress(resolvedAddress).split(", ").map((line, index) => (
                <Typography key={`${line}-${index}`} variant="body2" sx={{ color: "#52615d" }}>{line}</Typography>
              )) : <Typography variant="body2" sx={{ color: "#52615d" }}>—</Typography>}
            </Box>
          </Box>
        ) : null}

        <Table size="small" sx={{ mb: 2.5, tableLayout: "fixed", "& th": { bgcolor: "#f1f5f3", fontWeight: 700 }, "& td, & th": { borderColor: "#dce3e0", px: { xs: 0.75, sm: 1.25 }, py: 1.25 }, "& th:nth-of-type(1), & td:nth-of-type(1)": { width: "46%" }, "& th:nth-of-type(2), & td:nth-of-type(2)": { width: "10%" }, "& th:nth-of-type(3), & td:nth-of-type(3)": { width: "15%" }, "& th:nth-of-type(4), & td:nth-of-type(4)": { width: "13%" }, "& th:nth-of-type(5), & td:nth-of-type(5)": { width: "16%" } }}>
          <TableHead>
            <TableRow>
              <TableCell>Description</TableCell>
              <TableCell align="right">Qty</TableCell>
              <TableCell align="right">Unit price</TableCell>
              <TableCell align="right">Tax</TableCell>
              <TableCell align="right">Amount</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {lines.length ? lines.map((line) => (
              <TableRow key={line.key}>
                <TableCell>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{line.description}</Typography>
                  {line.code || line.variant ? (
                    <Typography variant="caption" sx={{ display: "block", color: "#52615d" }}>
                      {[line.code && `Code: ${line.code}`, line.variant].filter(Boolean).join(" · ")}
                    </Typography>
                  ) : null}
                </TableCell>
                <TableCell align="right">{line.quantity}</TableCell>
                <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>{formatCurrency(line.unitPrice)}</TableCell>
                <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>{formatCurrency(line.taxAmount)}</TableCell>
                <TableCell align="right" sx={{ whiteSpace: "nowrap", fontWeight: 600 }}>{formatCurrency(line.amount)}</TableCell>
              </TableRow>
            )) : (
              <TableRow>
                <TableCell colSpan={5} sx={{ color: "#52615d" }}>Product details are not available.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        <Box sx={{ width: "100%", maxWidth: 340, ml: "auto", fontVariantNumeric: "tabular-nums" }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}>
            <Typography variant="body2">Subtotal</Typography>
            <Typography variant="body2">{formatCurrency(subtotal)}</Typography>
          </Box>
          {discount > 0 ? (
            <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}>
              <Typography variant="body2">Discount</Typography>
              <Typography variant="body2">-{formatCurrency(discount)}</Typography>
            </Box>
          ) : null}
          {roundOff !== 0 ? (
            <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}>
              <Typography variant="body2">Round-off</Typography>
              <Typography variant="body2">{formatCurrency(roundOff)}</Typography>
            </Box>
          ) : null}
          <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}>
            <Typography variant="body2">Tax</Typography>
            <Typography variant="body2">{formatCurrency(taxAmount)}</Typography>
          </Box>
          <Divider sx={{ my: 1, borderColor: "#cfd8d5" }} />
          <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}>
            <Typography sx={{ fontWeight: 700 }}>Total</Typography>
            <Typography sx={{ fontWeight: 700 }}>{formatCurrency(total)}</Typography>
          </Box>
          {amountPaid > 0 || paymentStatus ? (
            <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}>
              <Typography variant="body2" sx={{ color: "#52615d" }}>
                {amountPaid > 0 ? `Paid (${paymentStatus || "Payment received"})` : `Payment status: ${paymentStatus}`}
              </Typography>
              {amountPaid > 0 ? <Typography variant="body2">{formatCurrency(amountPaid)}</Typography> : null}
            </Box>
          ) : null}
          {balanceDue > 0 ? (
            <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>Balance due</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{formatCurrency(balanceDue)}</Typography>
            </Box>
          ) : null}
        </Box>
      </Box>
    </>
  );
};

export default InvoicePreview;
