/**
 * @file SubscriptionCalendar.jsx
 * @description Dedicated calendar view for recurring service subscription visits.
 */
import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import IconButton from "@mui/material/IconButton";
import Chip from "@mui/material/Chip";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import { listVisits, getSubscription } from "../../services/api.js";
import { useNotifier } from "../../context/NotifierContext.jsx";
import { APP } from "../../constants/Content.js";
import { humanize, todayIstDate } from "../../utils/format.js";
import SubscriptionDetails from "./SubscriptionDetails.jsx";

const pad2 = (val) => String(val).padStart(2, "0");

export const SubscriptionCalendar = () => {
  const { notify } = useNotifier();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedSubscriptionDetail, setSelectedSubscriptionDetail] = useState(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const loadVisits = async () => {
    setLoading(true);
    try {
      const res = await listVisits({ limit: 200 });
      // Filter for subscription/recurring visits
      const subscriptionVisits = (res.items || []).filter(
        (v) => v.subscription || v.bookingCategory === "RECURRING_SERVICE"
      );
      setVisits(subscriptionVisits);
    } catch (e) {
      notify(e?.message || "Failed to load subscription visits.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVisits();
  }, [year, month]);

  const handlePrevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const handleNextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
  const handleToday = () => setCurrentDate(new Date());

  const handleSelectVisit = async (visit) => {
    if (visit.subscription?._id || visit.subscription) {
      const subId = visit.subscription._id || visit.subscription;
      try {
        const res = await getSubscription(subId);
        setSelectedSubscriptionDetail(res.data);
      } catch {
        notify("Could not load subscription details.", "error");
      }
    }
  };

  // Calendar cells
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  return (
    <Box>
      <Paper elevation={0} sx={{ p: 2.5, mb: 2, border: 1, borderColor: "divider" }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
          <Box>
            <Typography variant="h6" fontWeight={700}>
              {currentDate.toLocaleString("en-IN", { month: "long", year: "numeric", timeZone: APP.TIMEZONE })}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Recurring service visits ({APP.TIMEZONE_LABEL || "IST"})
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} alignItems="center">
            <Button size="small" variant="outlined" onClick={handleToday}>Today</Button>
            <IconButton size="small" onClick={handlePrevMonth}><ChevronLeft /></IconButton>
            <IconButton size="small" onClick={handleNextMonth}><ChevronRight /></IconButton>
          </Stack>
        </Stack>
      </Paper>

      {/* Grid */}
      <Paper elevation={0} sx={{ p: 2, border: 1, borderColor: "divider" }}>
        <Box sx={{ overflowX: "auto" }}>
          <Box sx={{ minWidth: 640, display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 1 }}>
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <Typography key={day} variant="caption" fontWeight={700} color="text.secondary" textAlign="center" sx={{ py: 1 }}>
                {day}
              </Typography>
            ))}
            {cells.map((day, idx) => {
              if (!day) return <Box key={`blank-${idx}`} sx={{ minHeight: 90, bgcolor: "action.hover", borderRadius: 1 }} />;
              const dateStr = `${year}-${pad2(month + 1)}-${pad2(day)}`;
              const dayVisits = visits.filter((v) => v.scheduledStart && v.scheduledStart.startsWith(dateStr));
              const isToday = dateStr === todayIstDate();

              return (
                <Box
                  key={dateStr}
                  sx={{
                    minHeight: 90,
                    p: 0.75,
                    borderRadius: 1.5,
                    border: 1,
                    borderColor: isToday ? "primary.main" : "divider",
                    bgcolor: isToday ? "action.selected" : "background.paper",
                  }}
                >
                  <Typography variant="caption" fontWeight={isToday ? 800 : 600} color={isToday ? "primary.main" : "text.primary"}>
                    {day}
                  </Typography>
                  <Stack spacing={0.5} sx={{ mt: 0.5 }}>
                    {dayVisits.slice(0, 3).map((v) => (
                      <Box
                        key={v._id}
                        onClick={() => handleSelectVisit(v)}
                        sx={{
                          p: 0.5,
                          borderRadius: 1,
                          bgcolor: v.status === "COMPLETED" ? "success.light" : "primary.light",
                          color: "text.primary",
                          fontSize: "0.7rem",
                          cursor: "pointer",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          "&:hover": { opacity: 0.8 },
                        }}
                      >
                        {v.customer?.fullName || "Visit"} · {v.subscription?.subscriptionNumber || `#${v.sequenceNo}`}
                      </Box>
                    ))}
                    {dayVisits.length > 3 && (
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.65rem" }}>
                        +{dayVisits.length - 3} more
                      </Typography>
                    )}
                  </Stack>
                </Box>
              );
            })}
          </Box>
        </Box>
      </Paper>

      {/* Subscription Details Drawer */}
      <SubscriptionDetails
        detail={selectedSubscriptionDetail}
        open={Boolean(selectedSubscriptionDetail)}
        onClose={() => setSelectedSubscriptionDetail(null)}
        onCancel={() => {
          setSelectedSubscriptionDetail(null);
          loadVisits();
        }}
      />
    </Box>
  );
};

export default SubscriptionCalendar;
