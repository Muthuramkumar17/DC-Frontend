/**
 * @file OrderLayout.jsx
 * @description Layout for all One-Time Order functionality driven by sidebar navigation.
 * Renders Orders List, Order Calendar, New Order Wizard, or Order Settings based on active route.
 */
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";

import Orders from "./Orders.jsx";
import OrderCalendar from "./OrderCalendar.jsx";
import OrderBooking from "./OrderBooking.jsx";
import Masters from "../masters/Masters.jsx";
import { ROUTES } from "../../constants/routes.js";

export const OrderLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [selectedMaster, setSelectedMaster] = useState("products");

  const orderMasters = [
    { key: "products", label: "Products" },
    { key: "pricing", label: "Pricing Rules" },
    { key: "durations", label: "Service Durations" },
    { key: "time-slots", label: "Operating Time Slots" },
  ];

  const pathname = location.pathname;
  const isNewOrder = pathname.endsWith("/new");
  const isCalendar = pathname.endsWith("/calendar");
  const isSettings = pathname.endsWith("/settings");
  const calendarRoute = pathname.startsWith("/admin/")
    ? ROUTES.ADMIN_ORDER_CALENDAR
    : pathname.startsWith("/staff/")
      ? ROUTES.STAFF_ORDER_CALENDAR
      : ROUTES.ORDER_CALENDAR;

  const handleOrderCompleted = (createdOrderData) => {
    const createdOrder = createdOrderData?.orders?.[0] || createdOrderData;
    const focusDate = (createdOrder?.serviceDate || createdOrder?.fulfillmentGroups?.[0]?.date || "").toString().slice(0, 10);
    navigate(calendarRoute, { state: focusDate ? { focusDate } : undefined });
  };

  return (
    <Box sx={{ width: "100%", minHeight: "100%" }}>
      {isCalendar && <OrderCalendar />}

      {isSettings && (
        <Box>
          <Box sx={{ mb: 2.5 }}>
            <Typography variant="h5" fontWeight={700} color="text.primary">
              Order Settings &amp; Configuration
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Configure products, pricing rules, service durations, and operating time slots.
            </Typography>
          </Box>
          <Paper variant="outlined" sx={{ p: 1.5, mb: 2.5, display: "flex", gap: 1, flexWrap: "wrap", borderRadius: 2 }}>
            {orderMasters.map((master) => (
              <Tab
                key={master.key}
                label={master.label}
                selected={selectedMaster === master.key}
                onClick={() => setSelectedMaster(master.key)}
                sx={{
                  borderRadius: 1.5,
                  minHeight: 36,
                  py: 0.5,
                  px: 2,
                  fontWeight: selectedMaster === master.key ? 700 : 500,
                  bgcolor: selectedMaster === master.key ? "primary.main" : "action.hover",
                  color: selectedMaster === master.key ? "common.white" : "text.primary",
                  "&.Mui-selected": { color: "common.white" },
                }}
              />
            ))}
          </Paper>
          <Masters key={selectedMaster} resourceKeyProp={selectedMaster} />
        </Box>
      )}

      {!isNewOrder && !isCalendar && !isSettings && (
        <Orders
          onNavigateNew={() => navigate(ROUTES.ORDER_NEW)}
        />
      )}

      {isNewOrder && (
        <OrderBooking
          onOrderCompleted={handleOrderCompleted}
          onCancel={() => navigate(ROUTES.ORDERS)}
        />
      )}
    </Box>
  );
};

export default OrderLayout;
