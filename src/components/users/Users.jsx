/**
 * @file Users.jsx
 * @description User administration with role-aware CRUD actions.
 */
import { useState } from "react";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Avatar from "@mui/material/Avatar";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Box from "@mui/material/Box";
import Table from "@mui/material/Table";
import TableHead from "@mui/material/TableHead";
import TableBody from "@mui/material/TableBody";
import TableRow from "@mui/material/TableRow";
import TableCell from "@mui/material/TableCell";
import Paper from "@mui/material/Paper";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import SearchIcon from "@mui/icons-material/Search";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import InputAdornment from "@mui/material/InputAdornment";
import { COMMON, CONFIRM, USERS } from "../../constants/Content.js";
import { createUser, listUsers, removeUser, updateUser } from "../../services/api.js";
import { useApi } from "../../hooks/useApi.js";
import { useDebounce } from "../../hooks/useDebounce.js";
import { usePermission } from "../../hooks/usePermission.js";
import { PERMISSION_MODULE } from "../../constants/permissions.js";
import { useNotifier } from "../../context/NotifierContext.jsx";
import FormDialog from "../common/FormDialog.jsx";
import ConfirmDialog from "../common/ConfirmDialog.jsx";
import Loader from "../common/Loader.jsx";
import EmptyState from "../common/EmptyState.jsx";
import { ErrorBanner, FilterBar, GrowBox, PageStack, TablePaper } from "../../theme/styles/common.styles.js";

/** Role chip color by role name. */
const roleColor = (role) => {
  if (!role) return "default";
  const lower = String(role).toLowerCase();
  if (lower.includes("admin")) return "error";
  if (lower.includes("manager")) return "warning";
  if (lower.includes("tech")) return "info";
  return "default";
};

/** Initials for avatar fallback. */
const initials = (name = "") =>
  name.split(" ").slice(0, 2).map((w) => w[0] || "").join("").toUpperCase();

/** Retryable error strip. */
const ErrorPanel = ({ error, onRetry }) => (
  <ErrorBanner elevation={0}>
    <Typography color="error">{error?.message || "Request failed."}</Typography>
    <Button onClick={onRetry}>{COMMON.RETRY}</Button>
  </ErrorBanner>
);

/** Renders the user administration table. */
const Users = () => {
  const { canWrite: canWritePermission, canDelete: canDeletePermission } = usePermission();
  const canWrite = canWritePermission(PERMISSION_MODULE.USERS);
  const canDelete = canDeletePermission(PERMISSION_MODULE.USERS);
  const { notify } = useNotifier();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [editor, setEditor] = useState(null);
  const [removeRow, setRemoveRow] = useState(null);
  const debounced = useDebounce(search);
  const { data, meta, isLoading, error, reload } = useApi(
    () => listUsers({ search: debounced, page, limit }),
    [debounced, page, limit]
  );

  const handleSave = async (body) => {
    if (editor?._id) await updateUser(editor._id, body);
    else await createUser(body);
    notify({ severity: "success", message: COMMON.SUCCESS });
    setEditor(null);
    reload();
  };

  const rows = data || [];

  return (
    <PageStack>
      {/* Page header */}
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" flexWrap="wrap" gap={2}>
        <Stack direction="row" alignItems="center" gap={1.5}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: "shape.borderRadiusMd",
              bgcolor: "primary.main",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "primary.contrastText",
            }}
          >
            <PeopleAltOutlinedIcon fontSize="small" />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight={700} lineHeight={1.2}>
              Users &amp; Roles
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Manage system accounts and their access levels
            </Typography>
          </Box>
        </Stack>
        {canWrite ? (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setEditor({})}
            sx={{ whiteSpace: "nowrap" }}
          >
            Create User
          </Button>
        ) : null}
      </Stack>

      {/* Filter bar */}
      <FilterBar>
        <GrowBox>
          <TextField
            size="small"
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" sx={{ color: "text.secondary" }} />
                </InputAdornment>
              ),
            }}
          />
        </GrowBox>
      </FilterBar>

      {/* Error */}
      {error ? <ErrorPanel error={error} onRetry={reload} /> : null}

      {/* Loading */}
      {isLoading ? <Loader /> : null}

      {/* Empty */}
      {!isLoading && !error && !rows.length ? <EmptyState message={USERS.EMPTY} /> : null}

      {/* Table */}
      {!isLoading && rows.length ? (
        <TablePaper elevation={0}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>User</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Role</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                {(canWrite || canDelete) ? (
                  <TableCell align="right" sx={{ fontWeight: 700 }}>
                    Actions
                  </TableCell>
                ) : null}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row._id} hover>
                  <TableCell>
                    <Stack direction="row" alignItems="center" gap={1.5}>
                      <Avatar
                        sx={{ width: 34, height: 34, bgcolor: "primary.light", color: "primary.contrastText", fontSize: 13, fontWeight: 700 }}
                      >
                        {initials(row.name || row.email)}
                      </Avatar>
                      <Typography variant="body2" fontWeight={600}>
                        {row.name || "—"}
                      </Typography>
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {row.email}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {row.role ? (
                      <Chip
                        label={row.role}
                        size="small"
                        color={roleColor(row.role)}
                        variant="outlined"
                        sx={{ fontWeight: 600, textTransform: "capitalize" }}
                      />
                    ) : (
                      <Typography variant="body2" color="text.disabled">—</Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={row.isActive === false ? "Inactive" : "Active"}
                      size="small"
                      color={row.isActive === false ? "default" : "success"}
                      variant="filled"
                      sx={{ fontWeight: 600 }}
                    />
                  </TableCell>
                  {(canWrite || canDelete) ? (
                    <TableCell align="right">
                      <Stack direction="row" justifyContent="flex-end" gap={0.5}>
                        {canWrite ? (
                          <Tooltip title={COMMON.EDIT}>
                            <IconButton size="small" onClick={() => setEditor(row)}>
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        ) : null}
                        {canDelete && row.isActive !== false ? (
                          <Tooltip title={COMMON.DELETE}>
                            <IconButton size="small" color="error" onClick={() => setRemoveRow(row)}>
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        ) : null}
                      </Stack>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {/* Pagination info */}
          {meta ? (
            <Box sx={{ px: 2, py: 1.5, borderTop: 1, borderColor: "divider" }}>
              <Typography variant="caption" color="text.secondary">
                Page {meta.page} of {meta.totalPages || 1} · {meta.total || rows.length} records
              </Typography>
            </Box>
          ) : null}
        </TablePaper>
      ) : null}

      <FormDialog
        open={Boolean(editor)}
        title={editor?._id ? COMMON.EDIT : USERS.NEW}
        fields={USERS.FIELDS}
        initialValues={editor}
        onClose={() => setEditor(null)}
        onSubmit={handleSave}
      />
      <ConfirmDialog
        open={Boolean(removeRow)}
        title={CONFIRM.DELETE_TITLE}
        body={CONFIRM.DELETE_BODY}
        onClose={() => setRemoveRow(null)}
        onConfirm={async () => {
          await removeUser(removeRow._id);
          notify({ severity: "success", message: COMMON.DELETED });
          setRemoveRow(null);
          reload();
        }}
      />
    </PageStack>
  );
};

export default Users;
