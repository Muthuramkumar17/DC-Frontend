/**
 * @file RolePermissions.jsx
 * @description Role capability toggle editor with per-module permission switches.
 */
import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import { PERMISSION_MODULES } from "../../constants/permissions.js";
import { listMaster, setMasterActive } from "../../services/api.js";
import { usePermission } from "../../hooks/usePermission.js";
import { PageStack } from "../../theme/styles/common.styles.js";

const capabilities = ["canView", "canCreate", "canUpdate", "canDelete"];

const capabilityMeta = {
  canView:   { label: "View",   color: "info" },
  canCreate: { label: "Create", color: "success" },
  canUpdate: { label: "Update", color: "warning" },
  canDelete: { label: "Delete", color: "error" },
};

export default function RolePermissionsPage() {
  const { canWrite } = usePermission();
  const canSave = canWrite("ROLES");
  const [roles, setRoles] = useState([]);
  const [roleId, setRoleId] = useState("");
  const [permissionsState, setPermissionsState] = useState({});
  const [saved, setSaved] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    listMaster("roles")
      .then((result) => {
        const rows = result.data || [];
        setRoles(rows);
        if (rows[0]) setRoleId(rows[0]._id);
      })
      .catch(() => setMessage("Unable to load roles."));
  }, []);

  useEffect(() => {
    const role = roles.find((item) => item._id === roleId);
    if (!role) return;
    setPermissionsState(
      Object.fromEntries(
        PERMISSION_MODULES.map(({ key }) => [
          key,
          Object.fromEntries(
            capabilities.map((capability) => [
              capability,
              role.permissions?.[key]?.[capability] === true,
            ]),
          ),
        ]),
      ),
    );
    setSaved(true);
  }, [roleId, roles]);

  const change = (module, key, value) => {
    setPermissionsState((current) => ({
      ...current,
      [module]: { ...current[module], [key]: value },
    }));
    setSaved(false);
  };

  const save = async () => {
    if (!roleId) return;
    try {
      const result = await setMasterActive("roles", roleId, {
        permissions: permissionsState,
      });
      const updated = result.data || result;
      setRoles((current) =>
        current.map((role) => (role._id === roleId ? { ...role, ...updated } : role))
      );
      setSaved(true);
      setMessage("Role permissions saved.");
    } catch (error) {
      setMessage(error.message || "Unable to save role capabilities.");
    }
  };

  const selectedRole = roles.find((r) => r._id === roleId);

  return (
    <PageStack>
      {/* Page header */}
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" flexWrap="wrap" gap={2}>
        <Stack direction="row" alignItems="center" gap={1.5}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 1,
              bgcolor: "primary.main",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "primary.contrastText",
            }}
          >
            <AdminPanelSettingsOutlinedIcon fontSize="small" />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight={700} lineHeight={1.2}>
              Roles &amp; Permissions
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Configure what each role can do across the system
            </Typography>
          </Box>
        </Stack>
        <Tooltip title={!canSave ? "You do not have permission to edit roles" : saved ? "No unsaved changes" : ""}>
          <span>
            <Button
              variant="contained"
              startIcon={<SaveOutlinedIcon />}
              disabled={saved || !canSave}
              onClick={save}
            >
              Save Changes
            </Button>
          </span>
        </Tooltip>
      </Stack>

      {/* Alert */}
      {message ? (
        <Alert
          severity={message.toLowerCase().includes("saved") ? "success" : "error"}
          onClose={() => setMessage("")}
        >
          {message}
        </Alert>
      ) : null}

      {/* Role selector */}
      <Paper
        elevation={0}
        sx={{
          p: 2,
          border: 1,
          borderColor: "divider",
          borderRadius: 2,
        }}
      >
        <Typography variant="overline" color="text.secondary" sx={{ mb: 1.5, display: "block" }}>
          Select Role
        </Typography>
        <Stack direction="row" flexWrap="wrap" gap={1}>
          {roles.map((role) => (
            <Chip
              key={role._id}
              label={role.roleName}
              clickable
              variant={role._id === roleId ? "filled" : "outlined"}
              color={role._id === roleId ? "primary" : "default"}
              onClick={() => setRoleId(role._id)}
              sx={{ fontWeight: role._id === roleId ? 700 : 500 }}
            />
          ))}
        </Stack>
      </Paper>

      {/* Capabilities panel */}
      {selectedRole ? (
        <Paper
          elevation={0}
          sx={{
            border: 1,
            borderColor: "divider",
            borderRadius: 2,
            overflow: "hidden",
          }}
        >
          <Box sx={{ px: 2.5, py: 2, bgcolor: "action.hover" }}>
            <Typography variant="subtitle1" fontWeight={700}>
              {selectedRole.roleName}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Set the modules and actions available to members of this role.
            </Typography>
          </Box>
          <Divider />
          <Stack sx={{ p: 2.5 }} gap={1}>
            {PERMISSION_MODULES.map(({ key: module, label }) => (
              <Box
                key={module}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 1,
                  px: 2,
                  py: 1.25,
                  borderRadius: 1.5,
                  border: 1,
                  borderColor: "divider",
                  bgcolor: "background.paper",
                }}
              >
                <Typography variant="body2" fontWeight={700} sx={{ minWidth: 180 }}>
                  {label}
                </Typography>
                <Stack direction="row" flexWrap="wrap" gap={{ xs: 0.5, sm: 1 }}>
                  {capabilities.map((capability) => {
                    const meta = capabilityMeta[capability];
                    return (
                      <FormControlLabel
                        key={capability}
                        control={
                          <Switch
                            size="small"
                            checked={permissionsState[module]?.[capability] === true}
                            disabled={!canSave}
                            onChange={(event) =>
                              change(module, capability, event.target.checked)
                            }
                            color="primary"
                          />
                        }
                        label={meta.label}
                        sx={{ m: 0, "& .MuiFormControlLabel-label": { fontSize: "0.75rem" } }}
                      />
                    );
                  })}
                </Stack>
              </Box>
            ))}
          </Stack>
          {!saved ? (
            <>
              <Divider />
              <Box sx={{ px: 2.5, py: 1.5, bgcolor: "warning.lighter" }}>
                <Typography variant="caption" color="warning.dark" fontWeight={600}>
                  You have unsaved changes. Click "Save Changes" to apply them.
                </Typography>
              </Box>
            </>
          ) : null}
        </Paper>
      ) : null}
    </PageStack>
  );
}
