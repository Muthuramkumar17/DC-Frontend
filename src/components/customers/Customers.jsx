/**
 * @file Customers.jsx
 * @description Customer list page — phone-first search, table + mobile cards,
 *              address side-panel, and Create / Edit dialogs.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import TablePagination from "@mui/material/TablePagination";

import EditOutlined from "@mui/icons-material/EditOutlined";
import PersonAddAlt1Outlined from "@mui/icons-material/PersonAddAlt1Outlined";
import ReceiptLongOutlined from "@mui/icons-material/ReceiptLongOutlined";
import SearchOutlined from "@mui/icons-material/SearchOutlined";
import LocationOnOutlined from "@mui/icons-material/LocationOnOutlined";
import PersonOutlined from "@mui/icons-material/PersonOutlined";
import DeleteOutlineOutlined from "@mui/icons-material/DeleteOutlineOutlined";
import StarOutlined from "@mui/icons-material/StarOutlined";

import { COMMON, CONFIRM, CUSTOMERS } from "../../constants/Content.js";
import {
  createAddress,
  createCustomer,
  listAddresses,
  listCustomers,
  removeAddress,
  removeCustomer,
  setDefaultAddress,
  updateAddress,
  updateCustomer,
} from "../../services/api.js";
import { useApi } from "../../hooks/useApi.js";
import { useDebounce } from "../../hooks/useDebounce.js";
import { usePermission } from "../../hooks/usePermission.js";
import { PERMISSION_MODULE } from "../../constants/permissions.js";
import { useNotifier } from "../../context/NotifierContext.jsx";

import PageHeader from "../common/PageHeader.jsx";
import FormDialog from "../common/FormDialog.jsx";
import CustomerFormDialog from "./CustomerFormDialog.jsx";
import ConfirmDialog from "../common/ConfirmDialog.jsx";
import Loader from "../common/Loader.jsx";
import EmptyState from "../common/EmptyState.jsx";

import {
  DesktopTable,
  ErrorBanner,
  FilterRow,
  MobileCard,
  MobileCardList,
  PageStack,
  TablePaper,
} from "../../theme/styles/common.styles.js";
import {
  DrawerPaper,
  FlagChipWrap,
  SideDrawer,
} from "../../theme/styles/feature.styles.js";

/* ─── helpers ───────────────────────────────────────────────────────────── */

/** Derive initials from a full name for the Avatar fallback. */
const initials = (name = "") =>
  name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

/** Format an ISO date string to a readable short date. */
const shortDate = (iso) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

/** Retryable error strip. */
const ErrorPanel = ({ error, onRetry }) => (
  <ErrorBanner elevation={0}>
    <Typography color="error">{error?.message}</Typography>
    <Button onClick={onRetry}>{COMMON.RETRY}</Button>
  </ErrorBanner>
);

/* ─── main component ─────────────────────────────────────────────────────── */

export const Customers = () => {
  const navigate = useNavigate();
  const { canWrite: canWritePermission, canDelete: canDeletePermission } =
    usePermission();
  const canWrite = canWritePermission(PERMISSION_MODULE.CUSTOMERS);
  const canCreateOrder = canWritePermission(PERMISSION_MODULE.ORDERS);
  const canDelete = canDeletePermission(PERMISSION_MODULE.CUSTOMERS);
  const { notify } = useNotifier();

  /* list state */
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search);
  useEffect(() => setPage(1), [debounced]);

  /* dialog state */
  const [editor, setEditor] = useState(null);
  const [isNewCustomerOpen, setIsNewCustomerOpen] = useState(false);
  const [removeRow, setRemoveRow] = useState(null);

  /* address panel state */
  const [selected, setSelected] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [addressEditor, setAddressEditor] = useState(null);

  /* data */
  const { data, meta, isLoading, error, reload } = useApi(
    () => listCustomers({ page, limit, search: debounced }),
    [page, limit, debounced],
  );

  /* address panel helpers */
  const loadAddresses = async (customer) => {
    setSelected(customer);
    const result = await listAddresses(customer._id);
    setAddresses(result.data || []);
  };

  /* save customer */
  const handleSave = async (body) => {
    if (editor?._id) await updateCustomer(editor._id, body);
    else await createCustomer(body);
    notify({ severity: "success", message: COMMON.SUCCESS });
    setEditor(null);
    reload();
  };

  /* save address */
  const handleAddressSave = async (body) => {
    if (addressEditor?._id) await updateAddress(addressEditor._id, body);
    else await createAddress(selected._id, body);
    notify({ severity: "success", message: COMMON.SUCCESS });
    setAddressEditor(null);
    loadAddresses(selected);
  };

  const rows = data || [];
  const totalCount = meta?.total ?? 0;

  return (
    <PageStack>
      {/* ── Page header ── */}
      <PageHeader
        title={
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Typography variant="h1">{CUSTOMERS.TITLE}</Typography>
            {!isLoading && totalCount > 0 ? (
              <Chip
                label={totalCount}
                size="small"
                color="primary"
                sx={{ fontWeight: 700, height: 22, fontSize: "0.75rem" }}
              />
            ) : null}
          </Stack>
        }
        actions={
          canWrite ? (
            <Button
              variant="contained"
              startIcon={<PersonAddAlt1Outlined />}
              onClick={() => setIsNewCustomerOpen(true)}
            >
              {CUSTOMERS.NEW}
            </Button>
          ) : null
        }
      />

      {/* ── Phone-first search bar ── */}
      <TextField
        fullWidth
        placeholder="Search by name, phone, or email…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchOutlined sx={{ color: "text.secondary" }} />
              </InputAdornment>
            ),
          },
        }}
        sx={{
          "& .MuiOutlinedInput-root": {
            borderRadius: 2,
            bgcolor: "background.paper",
          },
        }}
      />

      {/* ── Error / Loading / Empty ── */}
      {error ? <ErrorPanel error={error} onRetry={reload} /> : null}
      {isLoading ? <Loader /> : null}
      {!isLoading && rows.length === 0 ? (
        <EmptyState message={CUSTOMERS.EMPTY} />
      ) : null}

      {/* ── Desktop table ── */}
      {!isLoading && rows.length > 0 ? (
        <TablePaper elevation={0}>
          <DesktopTable>
            <Table stickyHeader size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Customer</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Phone</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>City / Area</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Joined</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => (
                  <TableRow
                    key={row._id}
                    hover
                    onClick={() => loadAddresses(row)}
                    sx={{ cursor: "pointer" }}
                  >
                    {/* Avatar + Name */}
                    <TableCell>
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Avatar
                          sx={{
                            width: 36,
                            height: 36,
                            fontSize: "0.8rem",
                            fontWeight: 700,
                            bgcolor: "primary.light",
                            color: "primary.contrastText",
                          }}
                        >
                          {initials(row.fullName)}
                        </Avatar>
                        <Box>
                          <Typography
                            variant="body2"
                            fontWeight={600}
                            sx={{ lineHeight: 1.3 }}
                          >
                            {row.fullName}
                          </Typography>
                          {!row.isActive ? (
                            <Chip
                              label="Inactive"
                              size="small"
                              color="default"
                              sx={{ height: 18, fontSize: "0.65rem", mt: 0.25 }}
                            />
                          ) : null}
                        </Box>
                      </Stack>
                    </TableCell>

                    {/* Phone */}
                    <TableCell>
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        color="primary.main"
                        sx={{ fontFamily: "monospace", letterSpacing: 0.5 }}
                      >
                        {row.mobile}
                      </Typography>
                      {row.alternateMobile ? (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ fontFamily: "monospace" }}
                        >
                          {row.alternateMobile}
                        </Typography>
                      ) : null}
                    </TableCell>

                    {/* Email */}
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {row.email || "—"}
                      </Typography>
                    </TableCell>

                    {/* City / Area */}
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {row.city || "—"}
                      </Typography>
                    </TableCell>

                    {/* Created Date */}
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {shortDate(row.createdAt)}
                      </Typography>
                    </TableCell>

                    {/* Actions */}
                    <TableCell
                      align="right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Stack
                        direction="row"
                        spacing={0.5}
                        justifyContent="flex-end"
                      >
                        {canWrite ? (
                          <Tooltip title={COMMON.EDIT}>
                            <IconButton
                              size="small"
                              onClick={() => setEditor(row)}
                            >
                              <EditOutlined fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        ) : null}
                        {canCreateOrder ? (
                          <Tooltip title="View orders">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() =>
                                navigate("/orders", {
                                  state: { customerId: row._id },
                                })
                              }
                            >
                              <ReceiptLongOutlined fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        ) : null}
                        {canDelete ? (
                          <Tooltip title={COMMON.DELETE}>
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => setRemoveRow(row)}
                            >
                              <DeleteOutlineOutlined fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        ) : null}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DesktopTable>

          {/* Pagination */}
          {meta ? (
            <TablePagination
              component="div"
              count={totalCount}
              page={page - 1}
              rowsPerPage={limit}
              rowsPerPageOptions={[10, 20, 50]}
              onPageChange={(_, next) => setPage(next + 1)}
              onRowsPerPageChange={(e) => {
                setLimit(parseInt(e.target.value, 10));
                setPage(1);
              }}
            />
          ) : null}
        </TablePaper>
      ) : null}

      {/* ── Mobile card list ── */}
      {!isLoading && rows.length > 0 ? (
        <MobileCardList>
          {rows.map((row) => (
            <MobileCard
              key={row._id}
              elevation={0}
              onClick={() => loadAddresses(row)}
              sx={{ cursor: "pointer" }}
            >
              <Stack direction="row" spacing={1.5} alignItems="flex-start">
                <Avatar
                  sx={{
                    width: 40,
                    height: 40,
                    bgcolor: "primary.light",
                    color: "primary.contrastText",
                    fontWeight: 700,
                    fontSize: "0.85rem",
                    flexShrink: 0,
                  }}
                >
                  {initials(row.fullName)}
                </Avatar>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={600}>
                    {row.fullName}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="primary.main"
                    fontWeight={600}
                    sx={{ fontFamily: "monospace" }}
                  >
                    {row.mobile}
                  </Typography>
                  {row.email ? (
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      noWrap
                    >
                      {row.email}
                    </Typography>
                  ) : null}
                  {row.city ? (
                    <Typography variant="caption" color="text.secondary">
                      {row.city}
                    </Typography>
                  ) : null}
                </Box>
              </Stack>
              <Stack
                direction="row"
                spacing={1}
                mt={1}
                onClick={(e) => e.stopPropagation()}
              >
                {canWrite ? (
                  <Button
                    size="small"
                    startIcon={<EditOutlined />}
                    onClick={() => setEditor(row)}
                  >
                    {COMMON.EDIT}
                  </Button>
                ) : null}
                {canCreateOrder ? (
                  <Button
                    size="small"
                    color="primary"
                    startIcon={<ReceiptLongOutlined />}
                    onClick={() =>
                      navigate("/orders", { state: { customerId: row._id } })
                    }
                  >
                    Orders
                  </Button>
                ) : null}
              </Stack>
            </MobileCard>
          ))}
          {meta ? (
            <TablePagination
              component="div"
              count={totalCount}
              page={page - 1}
              rowsPerPage={limit}
              rowsPerPageOptions={[10, 20, 50]}
              onPageChange={(_, next) => setPage(next + 1)}
              onRowsPerPageChange={(e) => {
                setLimit(parseInt(e.target.value, 10));
                setPage(1);
              }}
            />
          ) : null}
        </MobileCardList>
      ) : null}

      {/* ── Edit customer dialog (generic FormDialog) ── */}
      <FormDialog
        open={Boolean(editor)}
        title={editor?._id ? COMMON.EDIT : CUSTOMERS.NEW}
        fields={CUSTOMERS.FIELDS}
        initialValues={editor}
        onClose={() => setEditor(null)}
        onSubmit={handleSave}
      />

      {/* ── New customer dialog (rich CustomerFormDialog) ── */}
      <CustomerFormDialog
        open={isNewCustomerOpen}
        onClose={() => setIsNewCustomerOpen(false)}
        onCreateOrder={
          canCreateOrder
            ? (customer) => {
                setIsNewCustomerOpen(false);
                navigate("/orders/new", { state: { customerId: customer._id } });
              }
            : null
        }
        onSaved={() => {
          notify({ severity: "success", message: COMMON.SUCCESS });
          reload();
        }}
      />

      {/* ── Confirm deactivation ── */}
      <ConfirmDialog
        open={Boolean(removeRow)}
        title={CONFIRM.DELETE_TITLE}
        body={CONFIRM.DELETE_BODY}
        onClose={() => setRemoveRow(null)}
        onConfirm={async () => {
          await removeCustomer(removeRow._id);
          notify({ severity: "success", message: COMMON.DELETED });
          setRemoveRow(null);
          reload();
        }}
      />

      {/* ── Address side panel ── */}
      <SideDrawer
        anchor="right"
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
      >
        {selected ? (
          <DrawerPaper>
            {/* Panel header */}
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Avatar
                sx={{
                  width: 44,
                  height: 44,
                  bgcolor: "primary.light",
                  color: "primary.contrastText",
                  fontWeight: 700,
                }}
              >
                {initials(selected.fullName)}
              </Avatar>
              <Box>
                <Typography variant="h2" sx={{ lineHeight: 1.2 }}>
                  {selected.fullName}
                </Typography>
                <Typography variant="body2" color="primary.main" fontWeight={600}>
                  {selected.mobile}
                </Typography>
              </Box>
            </Stack>

            <Divider />

            {/* Addresses section */}
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
            >
              <Stack direction="row" spacing={1} alignItems="center">
                <LocationOnOutlined color="primary" fontSize="small" />
                <Typography variant="h4">{CUSTOMERS.ADDRESSES}</Typography>
              </Stack>
              {canWrite ? (
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => setAddressEditor({})}
                >
                  {CUSTOMERS.ADD_ADDRESS}
                </Button>
              ) : null}
            </Stack>

            {addresses.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No addresses saved yet.
              </Typography>
            ) : null}

            {addresses.map((address) => (
              <Box
                key={address._id}
                sx={{
                  p: 1.5,
                  borderRadius: 2,
                  border: "1px solid",
                  borderColor: address.isDefault ? "primary.light" : "divider",
                  bgcolor: address.isDefault ? "primary.50" : "background.paper",
                }}
              >
                <FlagChipWrap sx={{ mb: 0.5 }}>
                  <Typography variant="body2" fontWeight={600}>
                    {address.label}
                  </Typography>
                  {address.isDefault ? (
                    <Chip
                      icon={<StarOutlined sx={{ fontSize: "0.7rem !important" }} />}
                      size="small"
                      label={CUSTOMERS.DEFAULT}
                      color="primary"
                      sx={{ height: 20, fontSize: "0.65rem" }}
                    />
                  ) : null}
                </FlagChipWrap>
                <Typography variant="body2" color="text.secondary">
                  {[address.doorNo, address.street, address.area, address.city, address.state, address.pincode]
                    .filter(Boolean)
                    .join(", ")}
                </Typography>
                {address.landmark ? (
                  <Typography variant="caption" color="text.secondary">
                    Landmark: {address.landmark}
                  </Typography>
                ) : null}
                <FilterRow sx={{ mt: 1 }}>
                  {canWrite ? (
                    <Button
                      size="small"
                      startIcon={<EditOutlined />}
                      onClick={() => setAddressEditor(address)}
                    >
                      {COMMON.EDIT}
                    </Button>
                  ) : null}
                  {canWrite && !address.isDefault ? (
                    <Button
                      size="small"
                      onClick={() =>
                        setDefaultAddress(address._id).then(() =>
                          loadAddresses(selected),
                        )
                      }
                    >
                      {CUSTOMERS.SET_DEFAULT}
                    </Button>
                  ) : null}
                  {canDelete ? (
                    <Button
                      size="small"
                      color="error"
                      onClick={() =>
                        removeAddress(address._id).then(() =>
                          loadAddresses(selected),
                        )
                      }
                    >
                      {COMMON.DELETE}
                    </Button>
                  ) : null}
                </FilterRow>
              </Box>
            ))}
          </DrawerPaper>
        ) : null}
      </SideDrawer>

      {/* ── Add / edit address dialog ── */}
      <FormDialog
        open={Boolean(addressEditor)}
        title={CUSTOMERS.ADD_ADDRESS}
        fields={CUSTOMERS.ADDRESS_FIELDS}
        initialValues={addressEditor}
        extraOptions={{
          labels: CUSTOMERS.ADDRESS_LABELS.map((label) => ({
            value: label,
            label,
          })),
        }}
        onClose={() => setAddressEditor(null)}
        onSubmit={handleAddressSave}
      />
    </PageStack>
  );
};

export default Customers;
