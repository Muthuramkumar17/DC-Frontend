# Frontend Refactor & Build Plan
## 1. Feature‑to‑API Mapping
| Feature | Backend Endpoints (used by existing `api.js`) |
|---|---|
| **Authentication** | `POST /auth/login`, `GET /auth/me` |
| **Dashboard** | `GET /dashboard` |
| **Customer Management** | `GET /customers`, `POST /customers`, `PUT /customers/:id`, `DELETE /customers/:id` |
| **Address Management** | `GET /addresses?customer=`, `POST /addresses`, `PUT /addresses/:id`, `DELETE /addresses/:id`, `PATCH /addresses/:id/default` |
| **User Management** | `GET /users`, `POST /users`, `PUT /users/:id`, `DELETE /users/:id` |
| **Role & Permission** | `GET /roles/:id/permissions`, `PUT /roles/:id/permissions` |
| **Technician Management** | `GET /technicians`, `POST /technicians`, `PUT /technicians/:id`, `DELETE /technicians/:id`, `GET /technicians/me`, `GET /technicians/:id/skills`, `PUT /technicians/:id/skills`, `PATCH /technicians/:id/availability` |
| **Product Catalog** | `GET /products`, `GET /products/:id`, `GET /products/:id/attributes`, `GET /product-variants`, `POST /product-variants`, `PUT /product-variants/:id`, `DELETE /product-variants/:id` |
| **Master Data (attributes, frequencies, terms, etc.)** | `GET /service-types`, `GET /subscription-plans`, `GET /subscription-terms`, `GET /service-frequencies`, `GET /bathroom-counts`, `GET /property-sizes`, `GET /durations`, `GET /taxes`, `GET /skills` (and corresponding POST/PUT/DELETE via `listMaster/createMaster/...` helpers) |
| **Order Management (One‑Time Service)** | `GET /orders`, `GET /orders/:id`, `POST /orders`, `POST /orders/draft`, `POST /orders/:id/cancel`, `POST /orders/:id/confirm`, `PATCH /orders/:id/status`, `POST /orders/checkout` |
| **Subscription Management** | `GET /subscriptions`, `GET /subscriptions/:id`, `POST /subscriptions`, `POST /subscriptions/draft`, `POST /subscriptions/:id/confirm`, `POST /subscriptions/:id/cancel` |
| **Visit / Booking Management** | `GET /visits`, `GET /visits/my`, `POST /visits/:id/allocate`, `POST /visits/:id/reassign`, `POST /visits/:id/start`, `POST /visits/:id/complete`, `POST /visits/:id/cancel` |
| **Pricing / Quote** | `POST /pricing/quote` |
| **Finance / Invoicing** | `GET /finance/orders/:id/invoice`, `POST /finance/orders/:id/invoice` |
| **Audit Logs** | `GET /audit-logs` |

## 2. High‑Level Implementation Roadmap
1. **Project Structure Cleanup**
   - Ensure `src/theme` contains palette, typography, components, shape and central `index.js` exporting a MUI theme.
   - Move any duplicated style files under `src/theme/styles`.
   - Verify each feature folder (`components/*`) follows a feature‑based layout (e.g., `components/orders`, `components/subscriptions`).
2. **Routing & Navigation**
   - Review `src/constants/routes.js` and make sure all sidebar items point to the correct routes.
   - Add missing routes for subscription creation, order creation, calendar, reports, etc., using React Router v6.
3. **Centralized Axios & Auth Context**
   - `src/services/api.js` already provides helpers – keep as‑is.
   - Ensure `AuthContext` loads user via `getMe` and stores JWT in `localStorage`.
   - Add token refresh handling if backend supports it (future improvement).
4. **Sidebar & Layout**
   - Update `src/components/layout/Sidebar.jsx` to list **both** “One‑Time Services” and “Subscription Services” sections visibly.
   - Use MUI `Drawer` for the sidebar, with icons and permission‑based visibility (via `usePermission`).
5. **Booking Drawer Enhancements**
   - The existing `BookingDrawer.jsx` already supports both one‑time and recurring flows.
   - Minor UI polish: replace magic strings with constants, ensure stepper UI is visible, add “Next/Back” buttons that call `changeTab`.
   - Add toast notifications using `NotifierContext` for success/failure.
6. **Pages Implementation**
   - **Dashboard** – already functional; ensure it respects feature flags.
   - **Customers** – page with table, create/edit dialog, address management.
   - **Products** – list, tree view, attribute/variant configuration.
   - **Orders** – list with filters, order detail, “Create Order” button opening `BookingDrawer`.
   - **Subscriptions** – list, “Create Subscription” button opening `BookingDrawer` (tab switched to `RECURRING_SERVICE`).
   - **Technicians** – list, skill assignment UI.
   - **Calendar** – page that displays `BookingCalendar` component; integrate with `getAvailableSlots`.
   - **Visits** – list of upcoming visits, ability to allocate/reassign technicians.
   - **Reports** – simple page using backend `/dashboard` summary data.
   - **Audit Logs** – table view of `listAuditLogs`.
   - **Roles & Permissions** – UI to edit role permissions.
7. **Theming & Styling**
   - Apply primary `#1D89C8` and secondary `#3EB8AF` from `src/theme/palette.js`.
   - Configure light/dark mode toggle in `App.jsx` using MUI `ThemeProvider` and `useMediaQuery`.
   - Replace any inline `style=` attributes with `sx` or styled components.
   - Ensure spacing follows the design system (8px grid).
8. **Utility Hooks**
   - `useApi` already handles loading/error – keep it.
   - `usePermission` – ensure it reads permissions from the user object.
   - Add `useToast` wrapper if needed for global notifications.
9. **Testing & QA**
   - Run `npm run dev` for both backend and frontend.
   - Manually verify each sidebar item, CRUD flows, booking drawer steps, quote calculation, checkout, subscription scheduling, calendar view, visit allocation, role/permission enforcement.
   - Check console for errors, missing API calls, broken routes.
   - Validate responsive behavior (mobile, tablet, desktop).
10. **Final Deliverables**
    - Updated repository with cleaned structure.
    - `README.md` with start scripts (`npm install && npm run dev`).
    - Documentation of feature‑API mapping (this file).
    - Screenshots of major pages (optional).
    - List of any remaining manual steps (e.g., start MongoDB Atlas, configure env vars).

## 3. Immediate Next Steps
- **Step 1:** Add missing sidebar entries for “One‑Time Services” and “Subscription Services” and ensure they are always visible.
- **Step 2:** Verify and, if needed, create a central MUI theme (`src/theme/index.js`) that composes `palette`, `typography`, `shape`, and `components`.
- **Step 3:** Create a `src/pages/Subscriptions.jsx` page with a table and a “Create Subscription” button that opens `BookingDrawer` with `initialTab="RECURRING_SERVICE"`.
- **Step 4:** Add route definitions for the new pages in `src/App.jsx`.

These actions are low‑risk and will let us confirm that the core UI scaffolding works before tackling the rest of the pages.

---
**Note:** All existing backend functionality will remain unchanged; the frontend will only consume the provided APIs.
