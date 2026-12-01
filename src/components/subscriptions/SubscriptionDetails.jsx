/**
 * @file SubscriptionDetails.jsx
 * @description Drawer for displaying full recurring subscription details, visit history, and management actions.
 */
import Drawer from "@mui/material/Drawer";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Divider from "@mui/material/Divider";
import LinearProgress from "@mui/material/LinearProgress";
import Chip from "@mui/material/Chip";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import { formatCurrency, humanize } from "../../utils/format.js";

export const SubscriptionDetails = ({ detail, open, onClose, onCancel }) => {
  if (!detail || !detail.subscription) return null;

  const { subscription, visits = [] } = detail;
  const serviceVisits = visits.filter((v) => v.visitType === "SERVICE");
  const completedCount = serviceVisits.filter((v) => v.status === "COMPLETED").length;
  const progress = serviceVisits.length ? Math.round((completedCount / serviceVisits.length) * 100) : 0;

  return (
    <Drawer anchor="right" open={open} onClose={onClose}>
      <Box sx={{ width: { xs: "100vw", sm: 460 }, maxWidth: "100vw", p: 3 }}>
        <Stack spacing={2.5}>
          {/* Header */}
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <Box>
              <Typography variant="h6" fontWeight={700}>
                {subscription.subscriptionNumber}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Customer: {subscription.customer?.fullName || "-"}
              </Typography>
            </Box>
            <Chip
              label={humanize(subscription.status)}
              color={subscription.status === "ACTIVE" ? "success" : subscription.status === "CANCELLED" ? "error" : "primary"}
              size="small"
              sx={{ fontWeight: 600 }}
            />
          </Box>

          <Divider />

          {/* Progress */}
          <Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
              <Typography variant="body2" color="text.secondary">Service Completion</Typography>
              <Typography variant="body2" fontWeight={700}>{progress}% ({completedCount}/{serviceVisits.length})</Typography>
            </Box>
            <LinearProgress variant="determinate" value={progress} sx={{ height: 8, borderRadius: 4 }} />
          </Box>

          {/* Plan & Pricing */}
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>Subscription Details</Typography>
            <Stack spacing={0.75}>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography variant="body2" color="text.secondary">Plan / Service</Typography>
                <Typography variant="body2" fontWeight={600}>
                  {subscription.subscriptionPlan?.name || subscription.productId?.productName || "-"}
                </Typography>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography variant="body2" color="text.secondary">Frequency</Typography>
                <Typography variant="body2">{subscription.serviceFrequency?.name || "Periodic"}</Typography>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography variant="body2" color="text.secondary">Term</Typography>
                <Typography variant="body2">{subscription.subscriptionTerm?.name || "1 Year"}</Typography>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography variant="body2" color="text.secondary">Total Value</Typography>
                <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                  {formatCurrency(subscription.totalAmount)}
                </Typography>
              </Box>
            </Stack>
          </Paper>

          {/* Visits List */}
          <Box>
            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5 }}>
              Scheduled Visits ({visits.length})
            </Typography>
            <Stack spacing={1}>
              {visits.map((visit) => (
                <Paper key={visit._id} variant="outlined" sx={{ p: 1.5, borderRadius: 1.5 }}>
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <Typography variant="body2" fontWeight={600}>
                      Visit #{visit.sequenceNo} — {humanize(visit.visitType)}
                    </Typography>
                    <Chip label={humanize(visit.status)} size="small" variant="outlined" />
                  </Box>
                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                    {visit.scheduledStart ? new Date(visit.scheduledStart).toLocaleDateString() : "Date unassigned"} | {visit.address?.city || visit.address?.area || "Location set"}
                  </Typography>
                </Paper>
              ))}
            </Stack>
          </Box>

          {/* Actions */}
          {subscription.status !== "CANCELLED" && (
            <Button color="error" variant="outlined" onClick={() => onCancel(subscription)}>
              Cancel Subscription
            </Button>
          )}
        </Stack>
      </Box>
    </Drawer>
  );
};

export default SubscriptionDetails;
