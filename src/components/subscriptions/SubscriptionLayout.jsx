/**
 * @file SubscriptionLayout.jsx
 * @description Centralized layout and navigation for all Recurring Subscription functionality.
 * Hosts tabs for Subscriptions List, Recurring Calendar, New Subscription Wizard, and Subscription Masters.
 */
import { useState } from "react";
import Box from "@mui/material/Box";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import Stack from "@mui/material/Stack";
import AutorenewOutlined from "@mui/icons-material/AutorenewOutlined";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import AddCircleOutline from "@mui/icons-material/AddCircleOutline";
import SettingsOutlined from "@mui/icons-material/SettingsOutlined";

import Subscriptions from "./Subscriptions.jsx";
import SubscriptionCalendar from "./SubscriptionCalendar.jsx";
import SubscriptionBooking from "./SubscriptionBooking.jsx";
import Masters from "../masters/Masters.jsx";

export const SubscriptionLayout = ({ initialTab = 0 }) => {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [selectedMaster, setSelectedMaster] = useState("subscription-plans");

  const subscriptionMasters = [
    { key: "subscription-plans", label: "Plans" },
    { key: "subscription-terms", label: "Terms" },
    { key: "service-frequencies", label: "Frequencies" },
    { key: "bathroom-counts", label: "Bathroom Counts" },
    { key: "property-sizes", label: "Property Sizes" },
  ];

  return (
    <Box sx={{ width: "100%", minHeight: "100%" }}>
      {/* Navigation Header Tabs */}
      <Paper
        elevation={0}
        sx={{
          borderBottom: 1,
          borderColor: "divider",
          bgcolor: "background.paper",
          px: { xs: 2, sm: 3 },
          pt: 1.5,
          mb: 3,
        }}
      >
        <Stack direction="column" spacing={2}>
          <Box>
            <Typography variant="h5" fontWeight={700} color="text.primary">
              Subscription Management
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Configure recurring cleaning packages, terms, frequencies, and track scheduled visits.
            </Typography>
          </Box>
          <Tabs
            value={activeTab}
            onChange={(_, val) => setActiveTab(val)}
            variant="scrollable"
            scrollButtons="auto"
            sx={{
              "& .MuiTab-root": {
                fontWeight: 600,
                textTransform: "none",
                minHeight: 48,
                fontSize: "0.9rem",
              },
            }}
          >
            <Tab icon={<AutorenewOutlined fontSize="small" />} iconPosition="start" label="Subscriptions List" />
            <Tab icon={<CalendarMonthOutlined fontSize="small" />} iconPosition="start" label="Subscription Calendar" />
            <Tab icon={<AddCircleOutline fontSize="small" />} iconPosition="start" label="New Subscription" />
            <Tab icon={<SettingsOutlined fontSize="small" />} iconPosition="start" label="Plans & Settings" />
          </Tabs>
        </Stack>
      </Paper>

      {/* Content Mount */}
      <Box>
        {activeTab === 0 && <Subscriptions onNavigateNew={() => setActiveTab(2)} />}
        {activeTab === 1 && <SubscriptionCalendar />}
        {activeTab === 2 && <SubscriptionBooking onCreated={() => setActiveTab(0)} />}
        {activeTab === 3 && (
          <Box>
            <Paper variant="outlined" sx={{ p: 1.5, mb: 2, display: "flex", gap: 1, flexWrap: "wrap" }}>
              {subscriptionMasters.map((master) => (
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
      </Box>
    </Box>
  );
};

export default SubscriptionLayout;
