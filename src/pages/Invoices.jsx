/**
 * @file Invoices.jsx
 * @description Dedicated enterprise invoice management page with search, filters, preview, and PDF download.
 */
import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import PrintOutlined from "@mui/icons-material/PrintOutlined";
import Close from "@mui/icons-material/Close";
import IconButton from "@mui/material/IconButton";

import {
  getCatalogOptions,
  getOrder,
  getOrderInvoice,
  listAddresses,
  listCustomers,
  listOrders,
} from "../services/api.js";
import { useNotifier } from "../context/NotifierContext.jsx";
import { formatCurrency } from "../utils/format.js";
import DataTable from "../components/common/DataTable.jsx";
import PageHeader from "../components/common/PageHeader.jsx";
import Loader from "../components/common/Loader.jsx";
import EmptyState from "../components/common/EmptyState.jsx";
import InvoicePreview from "../components/orders/InvoicePreview.jsx";

const refId = (value) => String(value?._id || value?.id || value || "");

export const Invoices = () => {
  const { notify } = useNotifier();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const loadInvoices = async () => {
    setLoading(true);
    try {
      const res = await listOrders({ limit: 100 });
      setOrders(res.data || res.items || []);
    } catch (e) {
      notify(e?.message || "Failed to load invoices.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, []);

  const filteredOrders = orders.filter((o) => {
    if (!search) return true;
    const term = search.toLowerCase();
    return (
      o.orderNumber?.toLowerCase().includes(term) ||
      o.customer?.fullName?.toLowerCase().includes(term) ||
      o.customer?.phone?.includes(term)
    );
  });

  const handleOpenPreview = async (order) => {
    try {
      const [orderRes, catalogRes, customerRes, addressRes] = await Promise.all([
        getOrder(order._id),
        getCatalogOptions(),
        listCustomers(),
        listAddresses(),
      ]);
      const detailedOrder = orderRes?.data || orderRes;
      const customers = customerRes?.data || customerRes?.items || [];
      const addresses = addressRes?.data || addressRes?.items || [];
      const customerId = refId(detailedOrder.customerId || detailedOrder.customer);
      const addressId = refId(detailedOrder.addressId || detailedOrder.address);
      let invoice = null;
      try {
        const invoiceRes = await getOrderInvoice(order._id);
        invoice = invoiceRes?.data?.invoice || null;
      } catch (error) {
        notify(error?.message || "Saved invoice unavailable; showing order details.", "warning");
      }

      setSelectedInvoice({
        order: detailedOrder,
        invoice,
        customer:
          (detailedOrder.customer && typeof detailedOrder.customer === "object" ? detailedOrder.customer : null) ||
          customers.find((row) => refId(row) === customerId) ||
          null,
        address:
          (detailedOrder.address && typeof detailedOrder.address === "object" ? detailedOrder.address : null) ||
          addresses.find((row) => refId(row) === addressId) ||
          null,
        catalog: catalogRes?.data || null,
      });
      setPreviewOpen(true);
    } catch (error) {
      notify(error?.message || "Unable to load invoice preview.", "error");
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const columns = [
    { key: "serial", label: "S.No", render: (_, __, index) => index + 1, width: 80 },
    { key: "invoiceNo", label: "Invoice No.", render: (row) => `INV-${row.orderNumber?.replace("ORD-", "") || row._id.slice(-6)}` },
    { key: "orderNumber", label: "Order Ref", render: (row) => row.orderNumber || "-" },
    { key: "customer", label: "Customer", render: (row) => row.customer?.fullName || "-" },
    { key: "product", label: "Product / Service", render: (row) => row.product?.productName || row.product?.name || "-" },
    { key: "date", label: "Date", render: (row) => row.createdAt ? new Date(row.createdAt).toLocaleDateString() : "-" },
    { key: "amount", label: "Amount", render: (row) => formatCurrency(row.totalAmount) },
    { key: "status", label: "Payment Status", render: (row) => <Chip label={row.paymentStatus || "UNPAID"} size="small" color={row.paymentStatus === "PAID" ? "success" : "warning"} variant="outlined" /> },
  ];

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <PageHeader
        title="Invoice Management"
        subtitle="Preview and download invoices for customer orders."
      />

      <Paper elevation={0} sx={{ p: 2, border: 1, borderColor: "divider" }}>
        <TextField
          size="small"
          placeholder="Search by Invoice No, Order Ref, Customer Name or Phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ maxWidth: 450, width: "100%" }}
        />
      </Paper>

      {loading ? (
        <Loader />
      ) : !filteredOrders.length ? (
        <EmptyState message="No invoices found." />
      ) : (
        <DataTable
          columns={columns}
          rows={filteredOrders}
          actions={[
            {
              id: "preview",
              label: "Preview Invoice",
              onClick: handleOpenPreview,
            },
          ]}
        />
      )}

      {/* Invoice Preview Dialog */}
      <Dialog
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { p: 1, bgcolor: "background.default" } }}
      >
        <DialogTitle className="invoice-preview-no-print" sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Typography variant="h6" fontWeight={700}>Invoice Preview</Typography>
          <IconButton onClick={() => setPreviewOpen(false)} size="small"><Close /></IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: { xs: 1, sm: 2 } }}>
          {selectedInvoice && (
            <InvoicePreview
              order={selectedInvoice.order}
              invoice={selectedInvoice.invoice}
              customer={selectedInvoice.customer}
              address={selectedInvoice.address}
              catalog={selectedInvoice.catalog}
            />
          )}
        </DialogContent>
        <DialogActions className="invoice-preview-no-print" sx={{ px: 3, py: 1.5 }}>
          <Button onClick={() => setPreviewOpen(false)}>Close</Button>
          <Button variant="contained" startIcon={<PrintOutlined />} onClick={handlePrint}>
            Print / Download PDF
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Invoices;
