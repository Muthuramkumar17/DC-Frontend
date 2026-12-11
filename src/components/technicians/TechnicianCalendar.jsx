/**
 * @file TechnicianCalendar.jsx
 * @description Dedicated calendar view for technician workload, assignment, and scheduling.
 */
import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import IconButton from "@mui/material/IconButton";
import Chip from "@mui/material/Chip";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import DownloadOutlined from "@mui/icons-material/DownloadOutlined";
import { listTechnicians, listVisits, allocateVisit } from "../../services/api.js";
import { useNotifier } from "../../context/NotifierContext.jsx";
import { APP } from "../../constants/Content.js";
import { humanize, todayIstDate } from "../../utils/format.js";

const pad2 = (val) => String(val).padStart(2, "0");

export const TechnicianCalendar = () => {
  const { notify } = useNotifier();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [technicians, setTechnicians] = useState([]);
  const [selectedTechId, setSelectedTechId] = useState("ALL");
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(false);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const loadData = async () => {
    setLoading(true);
    try {
      const [techRes, visitRes] = await Promise.all([
        listTechnicians({ limit: 100 }),
        listVisits({ limit: 250 }),
      ]);
      setTechnicians(techRes.data || techRes.items || []);
      setVisits(visitRes.items || []);
    } catch (e) {
      notify(e?.message || "Failed to load technician schedules.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [year, month]);

  const handlePrevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const handleNextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
  const handleToday = () => setCurrentDate(new Date());

  // Filter visits by selected technician
  const filteredVisits = visits.filter((v) => {
    if (selectedTechId === "ALL") return true;
    if (selectedTechId === "UNASSIGNED") return v.workflow?.isTechnicianAssignmentStage === true;
    return (v.technician?._id || v.technician) === selectedTechId;
  });

  const unassignedCount = visits.filter((v) => v.workflow?.isTechnicianAssignmentStage === true).length;

  // Calendar cells
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  return (
    <Box>
      {/* Calendar Control Toolbar */}
      <Paper elevation={0} sx={{ p: 2.5, mb: 2, border: 1, borderColor: "divider" }}>
        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} spacing={2}>
          <Box>
            <Typography variant="h6" fontWeight={700}>
              Technician Schedule & Workload
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Viewing: {currentDate.toLocaleString("en-IN", { month: "long", year: "numeric", timeZone: APP.TIMEZONE })} ({APP.TIMEZONE_LABEL || "IST"})
            </Typography>
          </Box>
          <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
            <TextField
              select
              size="small"
              label="Filter Technician"
              value={selectedTechId}
              onChange={(e) => setSelectedTechId(e.target.value)}
              sx={{ minWidth: 200 }}
            >
              <MenuItem value="ALL">All Technicians ({technicians.length})</MenuItem>
              <MenuItem value="UNASSIGNED">Unassigned Orders ({unassignedCount})</MenuItem>
              {technicians.map((t) => (
                <MenuItem key={t._id} value={t._id}>
                  {t.name} {t.isAvailable ? "(Available)" : "(Off)"}
                </MenuItem>
              ))}
            </TextField>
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
              if (!day) return <Box key={`blank-${idx}`} sx={{ minHeight: 95, bgcolor: "action.hover", borderRadius: 1 }} />;
              const dateStr = `${year}-${pad2(month + 1)}-${pad2(day)}`;
              const dayVisits = filteredVisits.filter((v) => v.scheduledStart && v.scheduledStart.startsWith(dateStr));
              const isToday = dateStr === todayIstDate();

              return (
                <Box
                  key={dateStr}
                  sx={{
                    minHeight: 95,
                    p: 0.75,
                    borderRadius: 1.5,
                    border: 1,
                    borderColor: isToday ? "primary.main" : "divider",
                    bgcolor: isToday ? "action.selected" : "background.paper",
                  }}
                >
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <Typography variant="caption" fontWeight={isToday ? 800 : 600} color={isToday ? "primary.main" : "text.primary"}>
                      {day}
                    </Typography>
                    {dayVisits.length > 0 && (
                      <Chip label={dayVisits.length} size="small" sx={{ height: 16, fontSize: "0.65rem" }} />
                    )}
                  </Box>
                  <Stack spacing={0.5} sx={{ mt: 0.5 }}>
                    {dayVisits.slice(0, 3).map((v) => (
                      <Box
                        key={v._id}
                        sx={{
                          p: 0.5,
                          borderRadius: 1,
                          bgcolor: v.workflow?.isTechnicianAssigned ? "primary.light" : "warning.light",
                          color: "text.primary",
                          fontSize: "0.7rem",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {v.workflow?.isTechnicianAssigned ? v.technician?.name?.split(" ")[0] || "Assigned" : "⚠️ Unassigned"}: {v.customer?.fullName?.split(" ")[0] || "Customer"}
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
    </Box>
  );
};

export default TechnicianCalendar;
