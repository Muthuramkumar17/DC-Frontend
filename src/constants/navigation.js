/**
 * @file navigation.js
 * @description Operational navigation groups for Telecaller and Admin.
 * Master and configuration items are strictly restricted to Admin.
 */
import { ROUTES, masterPath } from "./routes.js";
import { USER_ROLE } from "./permissions.js";

export const NAVIGATION = [
  {
    group: "OPERATIONS",
    items: [
      { id: "dashboard", label: "Dashboard", path: ROUTES.DASHBOARD, iconKey: "dashboard" },
      { id: "customers", label: "Customers", path: ROUTES.CUSTOMERS, iconKey: "customers" },
      {
        id: "orders",
        label: "Orders",
        iconKey: "orders",
        defaultExpanded: true,
        children: [
          { id: "orders-list", label: "Orders List", path: ROUTES.ORDERS, iconKey: "ordersList" },
          { id: "order-calendar", label: "Order Calendar", path: ROUTES.ORDER_CALENDAR, iconKey: "orderCalendar" },
        ],
      },
    ],
  },
  {
    group: "CATALOG & CONFIGURATION",
    allowedRoles: [USER_ROLE.ADMIN],
    items: [
      { id: "products", label: "Products", path: masterPath("products"), iconKey: "products" },
      { id: "components", label: "Product Attributes", path: masterPath("product-attributes"), iconKey: "serviceTypes" },
      { id: "pricing", label: "Pricing ", path: masterPath("pricing"), iconKey: "pricing" },
      { id: "time-slots", label: "Time Slots", path: masterPath("time-slots"), iconKey: "timeSlots" },
      { id: "taxes", label: "Taxes", path: masterPath("taxes"), iconKey: "taxes" },
    ],
  },
  {
    group: "PEOPLE & AUDIT",
    allowedRoles: [USER_ROLE.ADMIN],
    items: [
      { id: "technicians", label: "Technicians", path: ROUTES.TECHNICIANS, iconKey: "technicians" },
      // { id: "users", label: "Users & Roles", path: ROUTES.USERS, iconKey: "users" },
      // { id: "role-permissions", label: "Roles & Permissions", path: ROUTES.ROLE_PERMISSIONS, iconKey: "roles" },
      // { id: "audit", label: "Audit Logs", path: ROUTES.AUDIT, iconKey: "audit" },
    ],
  },
];

export default NAVIGATION;
