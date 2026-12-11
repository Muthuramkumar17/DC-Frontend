import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Autocomplete from "@mui/material/Autocomplete";
import Drawer from "@mui/material/Drawer";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import InputBase from "@mui/material/InputBase";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import Paper from "@mui/material/Paper";
import { alpha, useTheme } from "@mui/material/styles";
import Close from "@mui/icons-material/Close";
import PersonOutline from "@mui/icons-material/PersonOutline";
import PersonAddAlt1Outlined from "@mui/icons-material/PersonAddAlt1Outlined";
import LocationOnOutlined from "@mui/icons-material/LocationOnOutlined";
import ErrorOutline from "@mui/icons-material/ErrorOutline";
import VerifiedOutlined from "@mui/icons-material/VerifiedOutlined";
import CheckCircle from "@mui/icons-material/CheckCircle";
import { COMMON, CUSTOMERS } from "../../constants/Content.js";
import { createAddress, createCustomer } from "../../services/api.js";
import { idOf } from "../../utils/format.js";

const sentenceCase = (value = "") =>
  String(value).toLowerCase().replace(/^./, (character) => character.toUpperCase());

const sanitizeDigits = (value, maxLength) =>
  value.replace(/\D/g, "").slice(0, maxLength);
const sanitizeLetters = (value) =>
  value.replace(/[^\p{L}\s.'-]/gu, "");
const sanitizeAddressText = (value) =>
  value.replace(/[^\p{L}\p{N}\s.,\/#-]/gu, "");

export const LineTextField = ({
  label,
  value,
  onChange,
  type = "text",
  error,
  required,
  inputProps = {},
  select = false,
  children,
  renderValue,
  disabled = false,
  sx = {},
}) => {
  const theme = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const hasError = Boolean(error);
  const isFloating = isFocused || Boolean(value);

  return (
    <Box
      sx={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        width: "100%",
        minWidth: 0,
        pt: "16px",
        ...sx,
      }}
    >
      <Stack
        direction="row"
        spacing={0.75}
        alignItems="center"
        sx={{
          position: "absolute",
          left: 0,
          top: isFloating ? 0 : "22px",
          pointerEvents: "none",
          transition: "top 160ms ease, color 160ms ease, font-size 160ms ease",
          zIndex: 1,
        }}
      >
        <Typography
          component="label"
          sx={{
            fontSize: isFloating ? "11.5px" : "14px",
            fontWeight: 500,
            color: hasError
              ? theme.palette.error.main
              : isFloating
                ? theme.palette.primary.main
                : theme.palette.text.secondary,
            whiteSpace: "nowrap",
          }}
        >
          {label}
          {required ? (
            <Box
              component="span"
              sx={(currentTheme) => ({
                color: currentTheme.palette.error.main,
                marginLeft: currentTheme.spacing(0.5),
              })}
            >
              *
            </Box>
          ) : null}
        </Typography>
        {hasError ? (
          <Tooltip title={error} arrow componentsProps={{ tooltip: { sx: { fontSize: "16px" } } }}>
            <Box
              component="span"
              role="img"
              aria-label={`Validation error: ${error}`}
              tabIndex={0}
              sx={{ display: "inline-flex", cursor: "help", pointerEvents: "auto" }}
            >
              <ErrorOutline sx={{ color: theme.palette.error.main, fontSize: 16 }} />
            </Box>
          </Tooltip>
        ) : null}
      </Stack>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          bgcolor: "transparent",
          borderBottom: hasError || isFocused ? "2px solid" : "1.5px solid",
          borderColor: hasError
            ? theme.palette.error.main
            : isFocused
              ? theme.palette.primary.main
              : theme.palette.divider,
          py: 0.5,
          minHeight: 36,
          transition: "border-color 160ms ease",
        }}
      >
        {select ? (
          <Select
            value={value}
            onChange={onChange}
            renderValue={renderValue}
            onOpen={() => setIsFocused(true)}
            onClose={() => setIsFocused(false)}
            disabled={disabled}
            variant="standard"
            disableUnderline
            inputProps={{ "aria-label": label }}
            MenuProps={{
              PaperProps: {
                sx: { "& .MuiMenuItem-root": { fontSize: "16px" } },
              },
            }}
            sx={{
              flex: 1,
              fontSize: "16px",
              fontWeight: 400,
              color: "text.primary",
              "& .MuiSelect-select": { p: 0, py: 0.25 },
              "& .MuiSvgIcon-root": { color: theme.palette.primary.main },
            }}
          >
            {children}
          </Select>
        ) : (
          <InputBase
            type={type}
            value={value}
            onChange={onChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            disabled={disabled}
            inputProps={{ ...inputProps, "aria-label": label }}
            sx={{
              flex: 1,
              fontSize: "16px",
              fontWeight: 400,
              color: "text.primary",
              "& input": { p: 0, py: 0.25 },
            }}
          />
        )}
      </Box>
    </Box>
  );
};

const CustomerSuggestions = ({ customers, onSelect }) => (
  <Paper
    role="listbox"
    aria-label="Matching customers"
    elevation={8}
    sx={{
      position: "absolute",
      top: "calc(100% + 6px)",
      left: 0,
      right: 0,
      zIndex: (theme) => theme.zIndex.modal + 1,
      overflow: "hidden",
      border: "1px solid",
      borderColor: "divider",
    }}
  >
    {customers.map((customer) => (
      <MenuItem
        key={idOf(customer)}
        role="option"
        onClick={() => onSelect(customer)}
        sx={{ alignItems: "flex-start", py: 1 }}
      >
        <Stack spacing={0.25} sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: "16px", fontWeight: 600 }}>
            {customer.fullName}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {customer.mobile}
          </Typography>
        </Stack>
      </MenuItem>
    ))}
  </Paper>
);

const updateField = (setter, errorsSetter, field, value) => {
  setter((current) => ({ ...current, [field]: value }));
  errorsSetter((current) => {
    if (!current[field]) return current;
    const next = { ...current };
    delete next[field];
    return next;
  });
};

export const validateCustomerEntry = (customerDetails, addressDetails) => {
  const errors = {};
  if (!customerDetails.fullName.trim()) {
    errors.fullName = "Full name is required";
  }
  const mobileDigits = customerDetails.mobile.trim().replace(/\D/g, "");
  if (!mobileDigits || mobileDigits.length !== 10) {
    errors.mobile = "10-digit mobile number required";
  }
  const alternateMobileDigits = customerDetails.alternateMobile.trim().replace(/\D/g, "");
  if (alternateMobileDigits && alternateMobileDigits.length !== 10) {
    errors.alternateMobile = "Alternate mobile must contain 10 digits";
  }
  const email = customerDetails.email.trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    errors.email = "Enter a valid email address";
  }
  if (!addressDetails.doorNo.trim()) {
    errors.doorNo = "House/Flat number is required";
  }
  if (!addressDetails.street.trim()) {
    errors.street = "Street address is required";
  }
  if (!addressDetails.city.trim()) errors.city = "City is required";
  if (!addressDetails.state.trim()) errors.state = "State is required";
  if (!addressDetails.pincode.trim() || addressDetails.pincode.trim().length !== 6) {
    errors.pincode = "6-digit pincode required";
  }
  return errors;
};

export const CustomerEntryForm = ({
  customerDetails,
  setCustomerDetails,
  addressDetails,
  setAddressDetails,
  errors,
  setErrors,
  customerSavedAddresses = [],
  matchedCustomers = [],
  customerSuggestionAnchor,
  onSelectCustomer,
  onClearCustomer,
  addressTitle = "Delivery location address",
  addressLabels = ["HOME", "OFFICE"],
}) => {
  const theme = useTheme();
  const setCustomerField = (field, value) =>
    updateField(setCustomerDetails, setErrors, field, value);
  const setAddressField = (field, value) => {
    setAddressDetails((current) => ({
      ...current,
      [field]: value,
      addressId: null,
    }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };
  const selectedSavedAddress =
    customerSavedAddresses.find(
      (address) => address._id === addressDetails.addressId,
    ) || null;
  const formatSavedAddress = (address) => {
    const label = sentenceCase(address.label || "Saved address");
    const location = [address.doorNo, address.street, address.city]
      .filter(Boolean)
      .join(", ");
    return location ? `${label} · ${location}` : label;
  };
  const formatAddressLocation = (address) =>
    [
      address.doorNo,
      address.apartmentName,
      address.street,
      address.area,
      address.city,
      address.state,
      address.pincode,
    ]
      .filter(Boolean)
      .join(", ");

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {customerDetails.customerId ? (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            px: 2,
            py: 1.25,
            borderRadius: "10px",
            border: "1px solid",
            borderColor: "primary.main",
            bgcolor: alpha(theme.palette.primary.main, 0.06),
          }}
        >
          <Stack direction="row" alignItems="center" gap="8px" sx={{ minWidth: 0 }}>
            <VerifiedOutlined sx={{ fontSize: 18, color: "primary.main", flexShrink: 0 }} />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" fontWeight={700} color="text.primary" noWrap>
                {customerDetails.fullName}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                Saved profile · {customerDetails.mobile}
              </Typography>
            </Box>
          </Stack>
          {onClearCustomer ? (
            <Button
              size="small"
              variant="text"
              color="inherit"
              onClick={onClearCustomer}
              sx={{
                flexShrink: 0,
                fontSize: "12px",
                fontWeight: 600,
                color: "text.secondary",
                minWidth: "auto",
                px: 1,
              }}
            >
              Clear
            </Button>
          ) : null}
        </Box>
      ) : null}

      <Box
        sx={{
          bgcolor: "background.paper",
          border: "1px solid",
          borderColor: "divider",
          borderRadius: "12px",
          p: { xs: 2, sm: 2.5 },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: "6px", mb: "16px" }}>
          <PersonOutline sx={{ color: theme.palette.primary.main, fontSize: 20 }} />
          <Typography sx={{ fontSize: "15px", fontWeight: 700, color: "text.primary", lineHeight: 1.3 }}>
            Contact information
          </Typography>
        </Box>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
            columnGap: "16px",
            rowGap: "8px",
          }}
        >
          <Box sx={{ position: "relative", minWidth: 0 }}>
            <LineTextField
              label="Full name"
              value={customerDetails.fullName}
              onChange={(event) => setCustomerField("fullName", sanitizeLetters(event.target.value))}
              error={errors.fullName}
              required
            />
            {customerSuggestionAnchor === "fullName" && matchedCustomers.length && onSelectCustomer ? (
              <CustomerSuggestions customers={matchedCustomers} onSelect={onSelectCustomer} />
            ) : null}
          </Box>
          <Box sx={{ position: "relative", minWidth: 0 }}>
            <LineTextField
              label="Mobile"
              value={customerDetails.mobile}
              onChange={(event) => setCustomerField("mobile", sanitizeDigits(event.target.value, 10))}
              error={errors.mobile}
              required
              inputProps={{ maxLength: 10, inputMode: "numeric" }}
            />
            {customerSuggestionAnchor === "mobile" && matchedCustomers.length && onSelectCustomer ? (
              <CustomerSuggestions customers={matchedCustomers} onSelect={onSelectCustomer} />
            ) : null}
          </Box>
          <LineTextField
            label="Alternate mobile"
            value={customerDetails.alternateMobile}
            onChange={(event) => setCustomerField("alternateMobile", sanitizeDigits(event.target.value, 10))}
            error={errors.alternateMobile}
            inputProps={{ maxLength: 10, inputMode: "numeric" }}
          />
          <LineTextField
            label="Email"
            type="email"
            value={customerDetails.email}
            onChange={(event) => setCustomerField("email", event.target.value)}
            error={errors.email}
          />
        </Box>
      </Box>

      <Box
        sx={{
          bgcolor: "background.paper",
          border: "1px solid",
          borderColor: "divider",
          borderRadius: "12px",
          p: { xs: 2, sm: 2.5 },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: "6px", mb: "16px" }}>
          <LocationOnOutlined sx={{ color: theme.palette.primary.main, fontSize: 20 }} />
          <Typography sx={{ fontSize: "15px", fontWeight: 700, color: "text.primary", lineHeight: 1.3 }}>
            {addressTitle}
          </Typography>
        </Box>

        {customerSavedAddresses.length > 0 ? (
          <Box
            sx={{
              mb: "16px",
            }}
          >
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              sx={{ mb: 0.5, minWidth: 0 }}
            >
              <Typography sx={{ fontSize: "14px", fontWeight: 500, color: "primary.main" }}>
                Saved address
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {customerSavedAddresses.length} available
              </Typography>
            </Stack>
            <Autocomplete
              options={customerSavedAddresses}
              value={selectedSavedAddress}
              onChange={(_, selectedAddress) => {
                if (!selectedAddress) {
                  setAddressDetails((current) => ({ ...current, addressId: null }));
                  return;
                }
                setAddressDetails({
                  doorNo: selectedAddress.doorNo || "",
                  apartmentName: selectedAddress.apartmentName || "",
                  street: selectedAddress.street || "",
                  area: selectedAddress.area || "",
                  city: selectedAddress.city || "",
                  state: selectedAddress.state || "",
                  pincode: selectedAddress.pincode || "",
                  label: selectedAddress.label || "",
                  addressId: selectedAddress._id,
                });
                setErrors({});
              }}
              getOptionLabel={formatSavedAddress}
              isOptionEqualToValue={(option, value) => option._id === value._id}
              filterOptions={(options, { inputValue }) => {
                const query = inputValue.trim().toLowerCase();
                if (!query) return options;
                return options.filter((address) =>
                  [
                    address.label,
                    address.doorNo,
                    address.apartmentName,
                    address.street,
                    address.area,
                    address.city,
                    address.state,
                    address.pincode,
                  ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase()
                    .includes(query),
                );
              }}
              noOptionsText="No matching saved addresses"
              ListboxProps={{
                sx: {
                  maxHeight: 280,
                  overflowY: "auto",
                  py: 0.5,
                },
              }}
              renderOption={(optionProps, address, { selected }) => (
                <Box
                  component="li"
                  {...optionProps}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 1.5,
                    px: 1.5,
                    py: 1.25,
                    borderBottom: "1px solid",
                    borderColor: "divider",
                    bgcolor: selected
                      ? alpha(theme.palette.primary.main, 0.06)
                      : "background.paper",
                    "&:hover, &.Mui-focused": {
                      bgcolor: selected
                        ? alpha(theme.palette.primary.main, 0.09)
                        : "action.hover",
                    },
                    "&:last-of-type": { borderBottom: 0 },
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 0.25 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: "text.primary" }}>
                        {sentenceCase(address.label || "Saved address")}
                      </Typography>
                      {address.isDefault ? (
                        <Typography variant="caption" sx={{ color: "primary.main", fontWeight: 600 }}>
                          Default
                        </Typography>
                      ) : null}
                    </Stack>
                    <Typography variant="caption" color="text.secondary">
                      {formatAddressLocation(address)}
                    </Typography>
                  </Box>
                  {selected ? (
                    <CheckCircle
                      sx={{ fontSize: 18, color: "primary.main", flexShrink: 0 }}
                    />
                  ) : null}
                </Box>
              )}
              renderInput={(params) => (
                <TextField
                  {...params}
                  placeholder="Choose or search an address"
                  variant="standard"
                  sx={{
                    "& .MuiInputBase-root": {
                      minHeight: 36,
                      fontSize: "16px",
                      color: "text.primary",
                      py: 0.5,
                    },
                    "& .MuiInput-root:before": {
                      borderBottomColor: "divider",
                      borderBottomWidth: "1.5px",
                    },
                    "& .MuiInput-root:hover:not(.Mui-disabled):before": {
                      borderBottomColor: "text.secondary",
                    },
                    "& .MuiInput-root:after": {
                      borderBottomColor: "primary.main",
                      borderBottomWidth: 2,
                    },
                    "& .MuiAutocomplete-input": {
                      py: 0.25,
                    },
                  }}
                />
              )}
            />
          </Box>
        ) : null}

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
            columnGap: "16px",
            rowGap: "8px",
          }}
        >
          <LineTextField
            label="Address type"
            select
            value={addressDetails.label}
            onChange={(event) => setAddressField("label", event.target.value)}
          >
            <MenuItem value="" disabled sx={{ fontSize: "16px" }}>Select address type</MenuItem>
            {addressLabels.map((label) => (
              <MenuItem key={label} value={label} sx={{ fontSize: "16px" }}>
                {sentenceCase(label)}
              </MenuItem>
            ))}
          </LineTextField>
          <LineTextField
            label="Door no."
            value={addressDetails.doorNo}
            onChange={(event) => setAddressField("doorNo", sanitizeAddressText(event.target.value))}
            error={errors.doorNo}
            required
          />
          <LineTextField
            label="Apartment"
            value={addressDetails.apartmentName}
            onChange={(event) => setAddressField("apartmentName", sanitizeAddressText(event.target.value))}
          />
          <LineTextField
            label="Street"
            value={addressDetails.street}
            onChange={(event) => setAddressField("street", sanitizeAddressText(event.target.value))}
            error={errors.street}
            required
          />
          <LineTextField
            label="Area"
            value={addressDetails.area}
            onChange={(event) => setAddressField("area", sanitizeAddressText(event.target.value))}
          />
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: "16px" }}>
            <LineTextField
              label="City"
              value={addressDetails.city}
              onChange={(event) => setAddressField("city", sanitizeLetters(event.target.value))}
              error={errors.city}
              required
            />
            <LineTextField
              label="State"
              value={addressDetails.state}
              onChange={(event) => setAddressField("state", sanitizeLetters(event.target.value))}
              error={errors.state}
              required
            />
          </Box>
          <LineTextField
            label="Pincode"
            value={addressDetails.pincode}
            onChange={(event) => setAddressField("pincode", sanitizeDigits(event.target.value, 6))}
            error={errors.pincode}
            required
            inputProps={{ maxLength: 6, inputMode: "numeric" }}
          />
        </Box>
      </Box>
    </Box>
  );
};

const initialCustomer = {
  fullName: "",
  mobile: "",
  alternateMobile: "",
  email: "",
};
const initialAddress = {
  label: "HOME",
  apartmentName: "",
  doorNo: "",
  street: "",
  area: "",
  city: "",
  state: "",
  pincode: "",
};

export const CustomerFormDialog = ({ open, onClose, onSaved, onCreateOrder }) => {
  const [customerDetails, setCustomerDetails] = useState(initialCustomer);
  const [addressDetails, setAddressDetails] = useState(initialAddress);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [savedCustomer, setSavedCustomer] = useState(null);

  useEffect(() => {
    if (!open) return;
    setCustomerDetails(initialCustomer);
    setAddressDetails(initialAddress);
    setFieldErrors({});
    setFormError("");
    setSavedCustomer(null);
  }, [open]);

  const close = () => { if (!busy) onClose(); };
  const setEntryErrors = (nextErrors) => {
    setFieldErrors(nextErrors);
    setFormError("");
  };
  const save = async () => {
    const nextFieldErrors = validateCustomerEntry(customerDetails, addressDetails);
    const email = customerDetails.email.trim();
    setFieldErrors(nextFieldErrors);
    setFormError("");
    if (Object.keys(nextFieldErrors).length) {
      return;
    }
    setBusy(true);
    try {
      const customer = await createCustomer({
        fullName: customerDetails.fullName.trim(),
        mobile: customerDetails.mobile.trim(),
        alternateMobile: customerDetails.alternateMobile.trim(),
        email,
      });
      const address = await createAddress(customer.data._id, {
        label: addressDetails.label,
        apartmentName: addressDetails.apartmentName.trim(),
        doorNo: addressDetails.doorNo.trim(),
        street: addressDetails.street.trim(),
        area: addressDetails.area.trim(),
        city: addressDetails.city.trim(),
        state: addressDetails.state.trim(),
        pincode: addressDetails.pincode.trim(),
        isDefault: true,
      });
      onSaved(customer.data, address.data);
      setSavedCustomer(customer.data);
    } catch (requestError) {
      const details = (requestError.errors || []).map((item) => item.message).filter(Boolean).join(" ");
      setFormError(details || requestError.message || "Unable to save customer details.");
    }
    finally { setBusy(false); }
  };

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
          <CustomerEntryForm
            customerDetails={customerDetails}
            setCustomerDetails={setCustomerDetails}
            addressDetails={addressDetails}
            setAddressDetails={setAddressDetails}
            errors={fieldErrors}
            setErrors={setEntryErrors}
            addressTitle="Service location address"
            addressLabels={CUSTOMERS.ADDRESS_LABELS}
          />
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
