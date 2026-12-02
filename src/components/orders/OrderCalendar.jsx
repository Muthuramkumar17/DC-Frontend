/**
 * @file OrderCalendar.jsx
 * @description Enterprise Calendar & Dispatch Scheduler matching reference:
 *   - Header with View Switcher (Day, Week, Month) & Date Stepper
 *   - 1/4 Left: Mini Month Navigator & Schedule Summary Donut / Filter Card
 *   - 3/4 Right: Interactive Time-Grid Scheduler (Hour rows 7 AM - 6 PM, technician cards, conflicts, buffer windows)
 */
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import IconButton from "@mui/material/IconButton";
import Chip from "@mui/material/Chip";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Divider from "@mui/material/Divider";
import Tooltip from "@mui/material/Tooltip";

// Icons
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import AccessTimeOutlined from "@mui/icons-material/AccessTimeOutlined";
import LocationOnOutlined from "@mui/icons-material/LocationOnOutlined";
import PersonOutline from "@mui/icons-material/PersonOutline";
import AddCircleOutline from "@mui/icons-material/AddCircleOutline";
import TimerOutlined from "@mui/icons-material/TimerOutlined";
import EngineeringOutlined from "@mui/icons-material/EngineeringOutlined";
import CheckCircleOutline from "@mui/icons-material/CheckCircleOutline";
import HourglassEmpty from "@mui/icons-material/HourglassEmpty";

import { listVisits, listTechnicians, listMaster } from "../../services/api.js";
import { useNotifier } from "../../context/NotifierContext.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { ROUTES } from "../../constants/routes.js";
import { USER_ROLE } from "../../constants/permissions.js";
import { humanize, todayIstDate } from "../../utils/format.js";
import OrderDetailsDrawer from "./OrderDetailsDrawer.jsx";

const BRAND_COLOR = "#0E8A7E";
const BRAND_DARK = "#0A6B62";
const HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];

const pad2 = (val) => String(val).padStart(2, "0");

const STATUS_CONFIG = {
  PENDING: { bg: "#f8fafc", color: "#475569", border: "#cbd5e1", label: "Pending" },
  ASSIGNED: { bg: "rgba(14,138,126, 0.08)", color: "#0A6B62", border: "#0E8A7E", label: "Assigned" },
  IN_PROGRESS: { bg: "#fff7ed", color: "#c2410c", border: "#fdba74", label: "In Progress" },
  COMPLETED: { bg: "#f0fdf4", color: "#15803d", border: "#86efac", label: "Completed" },
  CANCELLED: { bg: "#fef2f2", color: "#b91c1c", border: "#fca5a5", label: "Cancelled" },
};

/** Formats ISO string into 12-hour IST time like "09:30 AM" */
const formatTime12 = (isoDate) => {
  if (!isoDate) return "--:--";
  const d = new Date(isoDate);
  if (isNaN(d.getTime())) return "--:--";
  return d.toLocaleTimeString("en-US", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

/** Formats Date object into YYYY-MM-DD in Asia/Kolkata */
const toIstDateString = (d) => {
  const date = new Date(d);
  return date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
};

export const OrderCalendar = () => {
  const navigate = useNavigate();
  const { notify } = useNotifier();
  const { user } = useAuth();
  const isAdmin = user?.roleId?.roleName === USER_ROLE.ADMIN;
  const newOrderRoute = isAdmin ? ROUTES.ADMIN_ORDER_NEW : ROUTES.ORDER_NEW;

  // View state: "WEEK" or "DAY"
  const [calendarView, setCalendarView] = useState("WEEK");

  // Selected date string in IST YYYY-MM-DD
  const [selectedDateStr, setSelectedDateStr] = useState(todayIstDate());

  // Month navigation for the mini calendar
  const [currentMonthDate, setCurrentMonthDate] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const [visits, setVisits] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const productsById = useMemo(
    () => Object.fromEntries(products.map((product) => [String(product._id), product])),
    [products],
  );

  // Filters
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [techFilter, setTechFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedVisit, setSelectedVisit] = useState(null);

  const year = currentMonthDate.getFullYear();
  const month = currentMonthDate.getMonth();

  // Load calendar visits & metadata
  const loadData = async () => {
    setLoading(true);
    try {
      const [visitRes, techRes, prodRes] = await Promise.all([
        listVisits({ limit: 400 }),
        listTechnicians({ limit: 100 }),
        listMaster("products", { limit: 100 }).catch(() => ({ data: [] })),
      ]);
      setVisits(visitRes.items || visitRes.data || []);
      setTechnicians(techRes.data || techRes.items || []);
      setProducts(prodRes.data || []);
    } catch (e) {
      notify(e?.message || "Failed to load calendar appointments.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filtered visits
  const filteredVisits = useMemo(() => {
    return visits.filter((v) => {
      if (statusFilter !== "ALL" && String(v.status || "").toUpperCase() !== statusFilter) return false;
      if (techFilter !== "ALL") {
        const techId = v.technician?._id || v.technician;
        if (techFilter === "UNASSIGNED" && techId) return false;
        if (techFilter !== "UNASSIGNED" && techId !== techFilter) return false;
      }
      if (search) {
        const term = search.toLowerCase();
        const matchCustomer = v.customer?.fullName?.toLowerCase().includes(term);
        const matchOrder = v.order?.orderNumber?.toLowerCase().includes(term);
        if (!matchCustomer && !matchOrder) return false;
      }
      return true;
    });
  }, [visits, statusFilter, techFilter, search]);

  // Compute start of week (Sunday or Monday)
  const currentWeekDays = useMemo(() => {
    const cur = new Date(selectedDateStr);
    const dayOfWeek = cur.getDay(); // 0 is Sunday
    const startOfWeek = new Date(cur);
    startOfWeek.setDate(cur.getDate() - dayOfWeek);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      const dStr = toIstDateString(d);
      days.push({
        dateObj: d,
        dateStr: dStr,
        dayName: d.toLocaleDateString("en-US", { weekday: "short" }),
        dayNum: d.getDate(),
        isToday: dStr === todayIstDate(),
        isSelected: dStr === selectedDateStr,
      });
    }
    return days;
  }, [selectedDateStr]);

  // Visits mapped by date
  const visitsByDate = useMemo(() => {
    const map = new Map();
    filteredVisits.forEach((v) => {
      if (!v.scheduledDate && !v.scheduledStart) return;
      const dStr = v.scheduledDate || toIstDateString(v.scheduledStart);
      if (!map.has(dStr)) map.set(dStr, []);
      map.get(dStr).push(v);
    });
    return map;
  }, [filteredVisits]);

  // Selected Day Visits
  const selectedDayVisits = useMemo(() => {
    return visitsByDate.get(selectedDateStr) || [];
  }, [visitsByDate, selectedDateStr]);

  // Calendar cells for 1/4 mini month picker
  const calendarCells = useMemo(() => {
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDayIndex; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) cells.push(day);
    return cells;
  }, [year, month]);

  const monthLabel = currentMonthDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const handlePrevWeek = () => {
    const d = new Date(selectedDateStr);
    d.setDate(d.getDate() - 7);
    setSelectedDateStr(toIstDateString(d));
  };

  const handleNextWeek = () => {
    const d = new Date(selectedDateStr);
    d.setDate(d.getDate() + 7);
    setSelectedDateStr(toIstDateString(d));
  };

  return (
    <Box sx={{ width: "100%", maxWidth: 1400, mx: "auto", pb: 6 }}>
      {/* ============================================================== */}
      {/* TOP HEADER: Breadcrumbs, View Switcher, Date Controls           */}
      {/* ============================================================== */}
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          alignItems: { xs: "flex-start", md: "center" },
          justifyContent: "space-between",
          gap: 2,
          mb: 3,
          p: 2,
          borderRadius: "16px",
          bgcolor: "background.paper",
          border: 1,
          borderColor: "divider",
        }}
      >
        <Stack direction="row" alignItems="center" spacing={2}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: "12px",
              bgcolor: "rgba(14,138,126, 0.1)",
              color: BRAND_COLOR,
              display: "grid",
              placeItems: "center",
            }}
          >
            <CalendarMonthOutlined />
          </Box>
          <Box>
            <Typography variant="h6" fontWeight={800} color="text.primary">
              Installation &amp; Visit Calendar
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {filteredVisits.length} appointments scheduled across all teams
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" alignItems="center" spacing={1.5} flexWrap="wrap">
          {/* View switcher buttons */}
          <Box
            sx={{
              display: "flex",
              bgcolor: (t) => (t.palette.mode === "dark" ? "rgba(255,255,255,0.06)" : "action.hover"),
              p: 0.5,
              borderRadius: "10px",
            }}
          >
            <Button
              size="small"
              onClick={() => setCalendarView("DAY")}
              sx={{
                borderRadius: "8px",
                textTransform: "none",
                fontWeight: 700,
                fontSize: "13px",
                px: 2,
                bgcolor: calendarView === "DAY" ? "background.paper" : "transparent",
                color: calendarView === "DAY" ? "text.primary" : "text.secondary",
                boxShadow: calendarView === "DAY" ? "0 2px 6px rgba(0,0,0,0.08)" : "none",
              }}
            >
              Day
            </Button>
            <Button
              size="small"
              onClick={() => setCalendarView("WEEK")}
              sx={{
                borderRadius: "8px",
                textTransform: "none",
                fontWeight: 700,
                fontSize: "13px",
                px: 2,
                bgcolor: calendarView === "WEEK" ? "background.paper" : "transparent",
                color: calendarView === "WEEK" ? "text.primary" : "text.secondary",
                boxShadow: calendarView === "WEEK" ? "0 2px 6px rgba(0,0,0,0.08)" : "none",
              }}
            >
              Week
            </Button>
          </Box>

          <Button
            size="small"
            variant="outlined"
            onClick={() => setSelectedDateStr(todayIstDate())}
            sx={{ borderRadius: "8px", textTransform: "none", fontWeight: 700 }}
          >
            Today
          </Button>

          <Stack direction="row" alignItems="center" spacing={0.5}>
            <IconButton size="small" onClick={handlePrevWeek} sx={{ border: 1, borderColor: "divider", borderRadius: "8px" }}>
              <ChevronLeft fontSize="small" />
            </IconButton>
            <IconButton size="small" onClick={handleNextWeek} sx={{ border: 1, borderColor: "divider", borderRadius: "8px" }}>
              <ChevronRight fontSize="small" />
            </IconButton>
          </Stack>

          <Button
            variant="contained"
            startIcon={<AddCircleOutline />}
            onClick={() => navigate(newOrderRoute, { state: { serviceDate: selectedDateStr } })}
            sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 700, px: 2 }}
          >
            Schedule Order
          </Button>
        </Stack>
      </Box>

      {/* ============================================================== */}
      {/* MAIN TWO-COLUMN SPLIT: 1/4 Left Sidebar & 3/4 Main Calendar     */}
      {/* ============================================================== */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "320px 1fr" },
          gap: 3,
          alignItems: "start",
        }}
      >
        {/* 1/4 LEFT COLUMN */}
        <Stack spacing={3}>
          {/* Mini Month Calendar */}
          <Box
            sx={{
              p: 2.5,
              borderRadius: "16px",
              bgcolor: "background.paper",
              border: 1,
              borderColor: "divider",
            }}
          >
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
              <Typography fontWeight={700} fontSize="14px">
                {monthLabel}
              </Typography>
              <Stack direction="row" spacing={0.5}>
                <IconButton
                  size="small"
                  onClick={() => setCurrentMonthDate(new Date(year, month - 1, 1))}
                  sx={{ width: 28, height: 28 }}
                >
                  <ChevronLeft fontSize="small" />
                </IconButton>
                <IconButton
                  size="small"
                  onClick={() => setCurrentMonthDate(new Date(year, month + 1, 1))}
                  sx={{ width: 28, height: 28 }}
                >
                  <ChevronRight fontSize="small" />
                </IconButton>
              </Stack>
            </Box>

            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 0.5, mb: 1, textAlign: "center" }}>
              {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
                <Typography key={i} variant="caption" color="text.secondary" fontWeight={700}>
                  {d}
                </Typography>
              ))}
            </Box>

            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 0.5 }}>
              {calendarCells.map((dayNum, idx) => {
                if (!dayNum) return <Box key={`blank-${idx}`} sx={{ height: 32 }} />;
                const cellDateStr = `${year}-${pad2(month + 1)}-${pad2(dayNum)}`;
                const isSelected = cellDateStr === selectedDateStr;
                const isToday = cellDateStr === todayIstDate();
                const count = (visitsByDate.get(cellDateStr) || []).length;

                return (
                  <Box
                    key={cellDateStr}
                    onClick={() => setSelectedDateStr(cellDateStr)}
                    sx={{
                      height: 32,
                      borderRadius: "8px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      fontSize: "12px",
                      fontWeight: isSelected || isToday ? 700 : 500,
                      bgcolor: isSelected ? "primary.main" : isToday ? "rgba(14,138,126,0.1)" : "transparent",
                      color: isSelected ? "#ffffff" : isToday ? "primary.main" : "text.primary",
                      "&:hover": { bgcolor: isSelected ? "primary.dark" : "action.hover" },
                    }}
                  >
                    {dayNum}
                    {count > 0 && (
                      <Box
                        sx={{
                          width: 4,
                          height: 4,
                          borderRadius: "50%",
                          bgcolor: isSelected ? "#ffffff" : "primary.main",
                          mt: 0.2,
                        }}
                      />
                    )}
                  </Box>
                );
              })}
            </Box>
          </Box>

          {/* Schedule Summary & Quick Filter */}
          <Box
            sx={{
              p: 2.5,
              borderRadius: "16px",
              bgcolor: "background.paper",
              border: 1,
              borderColor: "divider",
            }}
          >
            <Typography fontWeight={700} fontSize="14px" sx={{ mb: 2 }}>
              Filters &amp; Technicians
            </Typography>

            <Stack spacing={2}>
              <TextField
                size="small"
                placeholder="Search orders or customer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px" } }}
              />

              <TextField
                select
                size="small"
                label="Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px" } }}
              >
                <MenuItem value="ALL">All Statuses</MenuItem>
                <MenuItem value="PENDING">Pending</MenuItem>
                <MenuItem value="ASSIGNED">Assigned</MenuItem>
                <MenuItem value="IN_PROGRESS">In Progress</MenuItem>
                <MenuItem value="COMPLETED">Completed</MenuItem>
                <MenuItem value="CANCELLED">Cancelled</MenuItem>
              </TextField>

              <TextField
                select
                size="small"
                label="Technician"
                value={techFilter}
                onChange={(e) => setTechFilter(e.target.value)}
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px" } }}
              >
                <MenuItem value="ALL">All Technicians</MenuItem>
                <MenuItem value="UNASSIGNED">Unassigned Only</MenuItem>
                {technicians.map((t) => (
                  <MenuItem key={t._id} value={t._id}>
                    {t.name}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>

            <Divider sx={{ my: 2 }} />

            <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ display: "block", mb: 1 }}>
              Status Legend
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                <Chip
                  key={key}
                  label={cfg.label}
                  size="small"
                  sx={{
                    bgcolor: cfg.bg,
                    color: cfg.color,
                    border: 1,
                    borderColor: cfg.border,
                    fontSize: "11px",
                    fontWeight: 600,
                  }}
                />
              ))}
            </Stack>
          </Box>
        </Stack>

        {/* 3/4 RIGHT COLUMN: TIME GRID SCHEDULER */}
        <Box
          sx={{
            borderRadius: "16px",
            bgcolor: "background.paper",
            border: 1,
            borderColor: "divider",
            overflow: "hidden",
          }}
        >
          <Box sx={{ maxHeight: 786, overflowY: "auto" }}>
            {/* Week Days Header Row */}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: calendarView === "WEEK" ? "70px repeat(7, 1fr)" : "70px 1fr",
                position: "sticky",
                top: 0,
                zIndex: 1,
                borderBottom: 1,
                borderColor: "divider",
                bgcolor: "background.default",
              }}
            >
              <Box sx={{ p: 2, borderRight: 1, borderColor: "divider" }} />
              {(calendarView === "WEEK"
                ? currentWeekDays
                : currentWeekDays.filter((d) => d.dateStr === selectedDateStr)
              ).map((day) => (
                <Box
                  key={day.dateStr}
                  onClick={() => setSelectedDateStr(day.dateStr)}
                  sx={{
                    p: 1.5,
                    textAlign: "center",
                    cursor: "pointer",
                    borderRight: 1,
                    borderColor: "divider",
                    bgcolor: day.isSelected ? "rgba(14,138,126,0.06)" : "transparent",
                    "&:hover": { bgcolor: "action.hover" },
                  }}
                >
                  <Typography variant="caption" color="text.secondary" fontWeight={700} textTransform="uppercase">
                    {day.dayName}
                  </Typography>
                  <Box
                    sx={{
                      width: 32,
                      height: 32,
                      borderRadius: "50%",
                      mx: "auto",
                      mt: 0.5,
                      display: "grid",
                      placeItems: "center",
                      bgcolor: day.isToday ? "primary.main" : "transparent",
                      color: day.isToday ? "#ffffff" : "text.primary",
                      fontWeight: 700,
                      fontSize: "14px",
                    }}
                  >
                    {day.dayNum}
                  </Box>
                </Box>
              ))}
            </Box>

            {/* Time Slots Grid Rows */}
            {HOURS.map((hour) => {
              const hourLabel = `${hour % 12 || 12} ${hour >= 12 ? "PM" : "AM"}`;
              const activeDays = calendarView === "WEEK"
                ? currentWeekDays
                : currentWeekDays.filter((d) => d.dateStr === selectedDateStr);

              return (
                <Box
                  key={hour}
                  sx={{
                    display: "grid",
                    gridTemplateColumns: calendarView === "WEEK" ? "70px repeat(7, 1fr)" : "70px 1fr",
                    borderBottom: 1,
                    borderColor: "divider",
                    minHeight: 76,
                  }}
                >
                  {/* Hour label */}
                  <Box
                    sx={{
                      p: 1,
                      borderRight: 1,
                      borderColor: "divider",
                      textAlign: "right",
                      color: "text.secondary",
                      fontSize: "11px",
                      fontWeight: 600,
                    }}
                  >
                    {hourLabel}
                  </Box>

                  {/* Day cell slots */}
                  {activeDays.map((day) => {
                    const dayVisits = visitsByDate.get(day.dateStr) || [];
                    // Match visits starting within this hour window
                    const hourVisits = dayVisits.filter((v) => {
                      if (Number.isInteger(v.scheduledHour)) return v.scheduledHour === hour;
                      if (!v.scheduledStart) return false;
                      const eventHour = new Intl.DateTimeFormat("en-GB", {
                        timeZone: "Asia/Kolkata",
                        hour: "2-digit",
                        hourCycle: "h23",
                      }).format(new Date(v.scheduledStart));
                      return Number(eventHour) === hour;
                    });

                    return (
                      <Box
                        key={`${day.dateStr}-${hour}`}
                        onClick={() => {
                          if (!hourVisits.length) {
                            navigate(newOrderRoute, {
                              state: {
                                serviceDate: day.dateStr,
                                timeSlot: `${hour % 12 || 12}:00 ${hour >= 12 ? "PM" : "AM"}`,
                              },
                            });
                          }
                        }}
                        sx={{
                          borderRight: 1,
                          borderColor: "divider",
                          minWidth: 0,
                          p: 0.75,
                          cursor: hourVisits.length ? "default" : "pointer",
                          bgcolor: day.isSelected ? "rgba(14,138,126,0.02)" : "transparent",
                          "&:hover": {
                            bgcolor: hourVisits.length ? "transparent" : "action.hover",
                          },
                        }}
                      >
                        {hourVisits.map((visit) => {
                          const statusCfg = STATUS_CONFIG[String(visit.status || "PENDING").toUpperCase()] || STATUS_CONFIG.PENDING;
                          return (
                            <Box
                              key={visit._id}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedVisit(visit);
                              }}
                              sx={{
                                width: "100%",
                                minWidth: 0,
                                boxSizing: "border-box",
                                p: 1,
                                mb: 0.5,
                                borderRadius: "8px",
                                bgcolor: statusCfg.bg,
                                border: 1,
                                borderColor: statusCfg.border,
                                cursor: "pointer",
                                transition: "transform 150ms ease",
                                "&:hover": {
                                  transform: "translateY(-2px)",
                                  boxShadow: "0 4px 10px rgba(0,0,0,0.06)",
                                },
                              }}
                            >
                              <Typography fontWeight={700} fontSize="12px" color={statusCfg.color} noWrap>
                                {visit.order?.orderNumber || "ORDER"}
                              </Typography>
                              <Typography variant="caption" color="text.secondary" display="block" noWrap>
                                {visit.customer?.fullName || "Customer"}
                              </Typography>
                              <Typography variant="caption" color="text.secondary" display="block">
                                {visit.timeSlot || `${hour % 12 || 12}:00`}
                              </Typography>
                            </Box>
                          );
                        })}
                      </Box>
                    );
                  })}
                </Box>
              );
            })}
          </Box>
        </Box>
      </Box>

      {/* Order Details & Dispatch Drawer */}
      <OrderDetailsDrawer
        visit={selectedVisit}
        open={Boolean(selectedVisit)}
        onClose={() => setSelectedVisit(null)}
        refresh={loadData}
        lookups={{ products: productsById }}
      />
    </Box>
  );
};

export default OrderCalendar;
