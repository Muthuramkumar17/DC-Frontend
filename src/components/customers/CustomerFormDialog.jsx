import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Drawer from "@mui/material/Drawer";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import InputBase from "@mui/material/InputBase";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import Close from "@mui/icons-material/Close";
import PersonOutline from "@mui/icons-material/PersonOutline";
import PersonAddAlt1Outlined from "@mui/icons-material/PersonAddAlt1Outlined";
import LocationOnOutlined from "@mui/icons-material/LocationOnOutlined";
import ErrorOutline from "@mui/icons-material/ErrorOutline";
import { COMMON, CUSTOMERS } from "../../constants/Content.js";
import { createAddress, createCustomer } from "../../services/api.js";

const OrderStyleField = ({
  label,
  value,
  onChange,
  required,
  type = "text",
  multiline = false,
  error,
  sx,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const isFloating = isFocused || Boolean(value);

  return (
    <Box
      sx={{ position: "relative", display: "flex", flexDirection: "column", width: "100%", minWidth: 0, pt: "20px", ...sx }}
    >
      <Stack
        direction="row"
        spacing={0.75}
        alignItems="center"
        sx={{
          position: "absolute",
          left: 0,
          top: isFloating ? 0 : "28px",
          pointerEvents: "none",
          transition: "top 160ms ease, color 160ms ease, font-size 160ms ease",
          zIndex: 1,
        }}
      >
        <Typography
          component="label"
          sx={{
            fontSize: isFloating ? "12px" : "16px",
            fontWeight: 500,
            color: error ? "error.main" : isFloating ? "primary.main" : "text.secondary",
            whiteSpace: "nowrap",
          }}
        >
          {label}{required ? <Box component="span" sx={{ color: "error.main", ml: 0.5 }}>*</Box> : null}
        </Typography>
        {error ? (
          <Tooltip title={error} arrow componentsProps={{ tooltip: { sx: { fontSize: "16px" } } }}>
            <Box component="span" role="img" aria-label={`Validation error: ${error}`} tabIndex={0} sx={{ display: "inline-flex", cursor: "help", pointerEvents: "auto" }}>
              <ErrorOutline color="error" sx={{ fontSize: 16 }} />
            </Box>
          </Tooltip>
        ) : null}
      </Stack>
      <Box
        sx={{
          display: "flex",
          alignItems: multiline ? "flex-start" : "center",
          borderBottom: "1.5px solid",
          borderColor: error ? "error.main" : isFocused ? "primary.main" : "divider",
          py: 0.75,
          minHeight: 40,
          "&:focus-within": { borderBottomWidth: 2 },
        }}
      >
        <InputBase
          fullWidth
          type={type}
          value={value}
          onChange={onChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          multiline={multiline}
          minRows={multiline ? 2 : undefined}
          inputProps={{ "aria-label": label }}
          sx={{
            flex: 1,
            fontSize: "16px",
            fontWeight: 400,
            color: "text.primary",
            "& input, & textarea": {
              p: 0,
              py: 0.25,
              "&::placeholder": { color: "text.secondary", opacity: 0.85, fontSize: "16px" },
            },
          }}
        />
      </Box>
    </Box>
  );
};

const initial = {
  fullName: "", mobile: "", alternateMobile: "", email: "",
  label: "HOME", apartmentName: "", doorNo: "", street: "", area: "", landmark: "", city: "", state: "", pincode: "",
};

export const CustomerFormDialog = ({ open, onClose, onSaved, onCreateOrder }) => {
  const [values, setValues] = useState(initial);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [savedCustomer, setSavedCustomer] = useState(null);

  useEffect(() => {
    if (!open) return;
    setValues(initial);
    setFieldErrors({});
    setFormError("");
    setSavedCustomer(null);
  }, [open]);

  const change = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
    setFormError("");
  };
  const close = () => { if (!busy) onClose(); };
  const save = async () => {
    const nextFieldErrors = {};
    const mobilePattern = /^[6-9]\d{9}$/;
    if (!values.fullName.trim()) nextFieldErrors.fullName = "Full name is required.";
    if (!values.mobile.trim()) nextFieldErrors.mobile = "Mobile is required.";
    else if (!mobilePattern.test(values.mobile.trim())) nextFieldErrors.mobile = "Mobile must be a valid 10-digit number.";
    if (values.alternateMobile && !mobilePattern.test(values.alternateMobile.trim())) {
      nextFieldErrors.alternateMobile = "Alternate mobile must be a valid 10-digit number.";
    }
    if (!values.city.trim()) nextFieldErrors.city = "City is required.";
    if (!values.state.trim()) nextFieldErrors.state = "State is required.";
    setFieldErrors(nextFieldErrors);
    setFormError("");
    if (Object.keys(nextFieldErrors).length) {
      return;
    }
    setBusy(true);
    try {
      const customer = await createCustomer({ fullName: values.fullName.trim(), mobile: values.mobile.trim(), alternateMobile: values.alternateMobile.trim(), email: values.email.trim() });
      const address = await createAddress(customer.data._id, { label: values.label, apartmentName: values.apartmentName.trim(), doorNo: values.doorNo.trim(), street: values.street.trim(), area: values.area.trim(), landmark: values.landmark.trim(), city: values.city.trim(), state: values.state.trim(), pincode: values.pincode.trim(), isDefault: true });
      onSaved(customer.data, address.data);
      setSavedCustomer(customer.data);
    } catch (requestError) {
      const details = (requestError.errors || []).map((item) => item.message).filter(Boolean).join(" ");
      setFormError(details || requestError.message || "Unable to save customer details.");
    }
    finally { setBusy(false); }
  };

  const customerFields = CUSTOMERS.FIELDS.filter((field) => field.name !== "notes");
  const addressFields = CUSTOMERS.ADDRESS_FIELDS.filter((field) => field.name !== "label");
  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={close}
      slotProps={{
        paper: {
          sx: {
            width: { xs: "100%", sm: 680 },
            maxWidth: "100vw",
            bgcolor: "background.paper",
          },
        },
      }}
    >
      <Box component="form" noValidate onSubmit={(event) => { event.preventDefault(); save(); }} sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Box sx={{ px: { xs: 2, sm: 4 }, pt: 3, pb: 2.5, bgcolor: "background.paper" }}>
          <Stack direction="row" alignItems="center" justifyContent="flex-start" sx={{ position: "relative" }}>
            <Stack direction="row" spacing={1} alignItems="flex-start" justifyContent="flex-start">
              <PersonAddAlt1Outlined color="primary" />
              <Box>
                <Typography component="h2" variant="h4" sx={{ fontSize: "20px", color: "text.primary" }}>{CUSTOMERS.NEW}</Typography>
                <Typography variant="body1" color="text.secondary" sx={{ mt: 0.5, fontSize: "16px" }}>
                  Add contact details and a default service address.
                </Typography>
              </Box>
              {formError ? (
                <Tooltip title={formError} arrow componentsProps={{ tooltip: { sx: { fontSize: "16px" } } }}>
                  <Box component="span" role="img" aria-label={`Save error: ${formError}`} tabIndex={0} sx={{ display: "inline-flex", cursor: "help" }}>
                    <ErrorOutline color="error" sx={{ fontSize: 18 }} />
                  </Box>
                </Tooltip>
              ) : null}
            </Stack>
            {!savedCustomer ? (
              <IconButton aria-label="Close customer form" onClick={close} disabled={busy} sx={{ position: "absolute", right: 0 }}>
                <Close />
              </IconButton>
            ) : null}
          </Stack>
        </Box>
        {savedCustomer ? (
          <Stack justifyContent="center" alignItems="center" spacing={1} sx={{ flex: 1, px: 3, textAlign: "center" }}>
            <Typography variant="h4" sx={{ fontSize: "18px", color: "text.primary" }}>Customer saved successfully.</Typography>
            <Typography variant="body1" sx={{ fontSize: "16px", color: "text.secondary" }}>Would you like to continue by creating a new order?</Typography>
          </Stack>
        ) : (
        <Box sx={{ flex: 1, overflowY: "auto", px: { xs: 2, sm: 4 }, py: { xs: 2.5, sm: 3.5 }, bgcolor: "background.paper" }}>
          <Stack spacing={{ xs: 3.5, sm: 4.5 }}>
            <Stack spacing={2.5}>
              <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 0.5 }}>
                <PersonOutline color="primary" />
                <Typography component="h3" variant="h4" sx={{ fontSize: "16px", fontWeight: 700, color: "text.secondary" }}>Contact information</Typography>
              </Stack>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, columnGap: { xs: 2, sm: 4 }, rowGap: { xs: 2.5, sm: 3.5 } }}>
                {customerFields.map((field) => (
                  <OrderStyleField
                    key={field.name}
                    label={field.label}
                    value={values[field.name]}
                    required={field.required}
                    error={fieldErrors[field.name]}
                    onChange={(event) => change(field.name, event.target.value)}
                  />
                ))}
              </Box>
            </Stack>
            <Stack spacing={2.5}>
              <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} spacing={1.5}>
                <Stack direction="row" spacing={1.25} alignItems="center">
                  <LocationOnOutlined color="primary" />
                  <Typography component="h3" variant="h4" sx={{ fontSize: "16px", fontWeight: 700, color: "text.secondary" }}>Service location address</Typography>
                </Stack>
              </Stack>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, columnGap: { xs: 2, sm: 4 }, rowGap: { xs: 2.5, sm: 3.5 } }}>
                <Box sx={{ display: "flex", flexDirection: "column", width: "100%", minWidth: 0 }}>
                  <Typography component="label" sx={{ mb: 0.5, fontSize: "16px", fontWeight: 500, color: "text.secondary" }}>
                    Address type
                  </Typography>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      borderBottom: "1.5px solid",
                      borderColor: "divider",
                      py: 0.75,
                      minHeight: 40,
                      "&:focus-within": { borderColor: "primary.main", borderBottomWidth: 2 },
                    }}
                  >
                    <Select
                      fullWidth
                      variant="standard"
                      disableUnderline
                      value={values.label}
                      onChange={(event) => change("label", event.target.value)}
                      inputProps={{ "aria-label": "Address type" }}
                      sx={{
                        fontSize: "16px",
                        color: "text.primary",
                        "& .MuiSelect-select": { p: 0, py: 0.25 },
                        "& .MuiSvgIcon-root": { color: "primary.main" },
                      }}
                    >
                      {CUSTOMERS.ADDRESS_LABELS.map((label) => (
                        <MenuItem key={label} value={label} sx={{ fontSize: "16px" }}>{label}</MenuItem>
                      ))}
                    </Select>
                  </Box>
                </Box>
                {addressFields.map((field) => (
                  <OrderStyleField
                    key={field.name}
                    label={field.label}
                    value={values[field.name]}
                    required={field.required}
                    error={fieldErrors[field.name]}
                    onChange={(event) => change(field.name, event.target.value)}
                  />
                ))}
              </Box>
            </Stack>
          </Stack>
        </Box>
        )}
        <Divider />
        <Stack direction="row" justifyContent="flex-end" spacing={1.5} sx={{ px: { xs: 2, sm: 4 }, py: 2, bgcolor: "background.paper" }}>
          {savedCustomer ? (
            <>
              <Button onClick={close} sx={{ fontSize: "16px" }}>{COMMON.CANCEL}</Button>
              {onCreateOrder ? (
                <Button variant="contained" onClick={() => onCreateOrder(savedCustomer)} sx={{ fontSize: "16px" }}>New order</Button>
              ) : null}
            </>
          ) : (
            <>
              <Button onClick={close} disabled={busy} sx={{ fontSize: "16px" }}>{COMMON.CANCEL}</Button>
              <Button type="submit" variant="contained" disabled={busy} startIcon={busy ? <CircularProgress size={18} color="inherit" /> : null} sx={{ fontSize: "16px" }}>{busy ? "Saving…" : COMMON.SAVE}</Button>
            </>
          )}
        </Stack>
      </Box>
    </Drawer>
  );
};

export default CustomerFormDialog;
