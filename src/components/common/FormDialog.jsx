/**
 * @file FormDialog.jsx
 * @description Config-driven create/edit dialog used by every master and entity form.
 */
import { useEffect, useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import CircularProgress from "@mui/material/CircularProgress";
import MenuItem from "@mui/material/MenuItem";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Alert from "@mui/material/Alert";
import Typography from "@mui/material/Typography";
import { COMMON, STATIC_OPTIONS } from "../../constants/Content.js";
import { listMaster, resolveApiAssetUrl } from "../../services/api.js";
import { idOf, toOptions } from "../../utils/format.js";
import { FormStack } from "../../theme/styles/common.styles.js";

/** Returns true when a field should render for the current values. */
const isVisible = (field, values, optionMap) => {
  const rule = field.visibleWhen;
  if (!rule) return true;
  const selected = values[rule.field];
  if (rule.equals && !rule.optionAttr) return selected === rule.equals;
  const options = optionMap[field.visibleWhen.field] || optionMap[`${rule.field}Options`] || [];
  const match = options.find((opt) => String(opt.value) === String(selected));
  if (!match) return false;
  return match[rule.optionAttr] === rule.equals;
};

/** Coerces form values to API types. */
const serialize = (fields, values, optionMap) => {
  const body = {};
  fields.forEach((field) => {
    if (!isVisible(field, values, optionMap)) return;
    let value = values[field.name];
    if (field.type === "image") {
      if (typeof File !== "undefined" && value instanceof File) body[field.name] = value;
      return;
    }
    if (field.type === "number") value = value === "" || value === undefined ? undefined : Number(value);
    if (field.type === "switch") value = Boolean(value);
    if (field.type === "select" && value === "") value = undefined;
    if (value !== undefined) body[field.name] = value;
  });
  return body;
};

/** Maps API field errors onto a name->message object. */
const mapErrors = (errors = []) => {
  const next = {};
  errors.forEach((item) => {
    if (item?.field) next[item.field] = item.message;
  });
  return next;
};

const ImageUploadField = ({ label, value, previewUrl, error, onChange }) => {
  const [preview, setPreview] = useState(previewUrl || "");
  const isFile = typeof File !== "undefined" && value instanceof File;

  useEffect(() => {
    if (!isFile) {
      setPreview(previewUrl || "");
      return undefined;
    }
    const objectUrl = URL.createObjectURL(value);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [isFile, previewUrl, value]);

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 2,
        p: 1.5,
        border: 1,
        borderColor: error ? "error.main" : "divider",
        borderRadius: 2,
        minWidth: 0,
      }}
    >
      {preview ? (
        <Box
          component="img"
          src={preview}
          alt={`${label} preview`}
          sx={{
            width: 76,
            height: 76,
            flexShrink: 0,
            objectFit: "cover",
            borderRadius: 1.5,
            border: 1,
            borderColor: "divider",
            bgcolor: "action.hover",
          }}
        />
      ) : (
        <Box
          aria-hidden="true"
          sx={{
            width: 76,
            height: 76,
            flexShrink: 0,
            display: "grid",
            placeItems: "center",
            borderRadius: 1.5,
            border: 1,
            borderStyle: "dashed",
            borderColor: "divider",
            bgcolor: "action.hover",
            color: "text.secondary",
            fontSize: 12,
            textAlign: "center",
          }}
        >
          No image
        </Box>
      )}
      <Stack spacing={0.75} sx={{ minWidth: 0 }}>
        <Typography variant="body2" fontWeight={600}>{label}</Typography>
        <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
          <Button component="label" size="small" variant="outlined">
            {isFile ? "Change image" : preview ? "Replace image" : "Choose image"}
            <input
              hidden
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onChange}
            />
          </Button>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 220 }}>
            {isFile ? value.name : preview ? "Current image" : "No file selected"}
          </Typography>
        </Stack>
        <Typography variant="caption" color={error ? "error" : "text.secondary"}>
          {error || "JPEG, PNG, or WebP · up to 5 MB"}
        </Typography>
      </Stack>
    </Box>
  );
};

/** Config-driven form dialog. */
export const FormDialog = ({
  open,
  title,
  fields,
  initialValues,
  onClose,
  onSubmit,
  isBusy,
  extraOptions,
}) => {
  const [values, setValues] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [optionMap, setOptionMap] = useState({});
  const [optionsError, setOptionsError] = useState("");
  const [loadingOptions, setLoadingOptions] = useState(false);

  const refs = useMemo(
    () => [...new Set(fields.filter((field) => field.ref).map((field) => field.ref))],
    [fields]
  );

  useEffect(() => {
    if (!open) return;
    const seed = {};
    fields.forEach((field) => {
      const raw = initialValues?.[field.name];
      if (field.type === "switch") seed[field.name] = Boolean(raw);
      else if (field.type === "multiselect") seed[field.name] = (Array.isArray(raw) ? raw : []).map((item) => idOf(item.attribute || item));
      else if (field.type === "select") seed[field.name] = idOf(raw);
      else if (raw === null || raw === undefined) seed[field.name] = "";
      else seed[field.name] = raw;
    });
    setValues(seed);
    setFieldErrors({});
    setSubmitError("");
  }, [open, fields, initialValues]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const load = async () => {
      setLoadingOptions(true);
      setOptionsError("");
      const next = { ...extraOptions };
      try {
        for (const endpoint of refs) {
          const result = await listMaster(endpoint, { limit: 100 });
          const rows = result.data || [];
          const labelKey = endpoint === "roles"
            ? "roleName"
            : endpoint === "product-attributes"
              ? "attributeName"
              : endpoint === "users"
                ? "email"
                : "name";
          next[endpoint] = toOptions(rows, labelKey);
          next[`${endpoint}Options`] = next[endpoint];
        }
        fields.forEach((field) => {
          if (field.visibleWhen?.field) {
            const source = field.visibleWhen.field;
            const refField = fields.find((item) => item.name === source);
            if (refField?.ref) next[source] = next[refField.ref];
          }
        });
        if (!cancelled) setOptionMap(next);
      } catch (error) {
        if (!cancelled) setOptionsError(error.message || "Unable to load form options.");
      } finally {
        if (!cancelled) setLoadingOptions(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [open, refs, extraOptions, fields]);

  const handleChange = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
  };

  const handleImageChange = (field, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const supportedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!supportedTypes.includes(file.type)) {
      setFieldErrors((current) => ({ ...current, [field.name]: "Choose a JPEG, PNG, or WebP image." }));
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFieldErrors((current) => ({ ...current, [field.name]: "Image must be 5 MB or smaller." }));
      event.target.value = "";
      return;
    }
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field.name];
      return next;
    });
    handleChange(field.name, file);
  };

  const handleSubmit = async () => {
    const local = {};
    fields.forEach((field) => {
      const required = field.required || (field.requiredOnCreate && !initialValues);
      if (required && isVisible(field, values, optionMap) && !values[field.name] && values[field.name] !== 0) {
        local[field.name] = COMMON.REQUIRED;
      }
    });
    if (Object.keys(local).length) {
      setFieldErrors(local);
      return;
    }
    try {
      await onSubmit(serialize(fields, values, optionMap));
    } catch (err) {
      setFieldErrors(mapErrors(err.errors));
      setSubmitError(err.message || "Unable to save this record.");
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        {submitError ? <Alert severity="error" sx={{ mb: 2 }}>{submitError}</Alert> : null}
        {optionsError ? <Alert severity="error" sx={{ mb: 2 }}>{optionsError}</Alert> : null}
        <FormStack>
          {fields.map((field) => {
            if (!isVisible(field, values, optionMap)) return null;
            if (field.ref && loadingOptions) {
              return <CircularProgress key={field.name} size={20} sx={{ m: 2 }} />;
            }
            if (field.type === "switch") {
              return (
                <FormControlLabel
                  key={field.name}
                  control={
                    <Switch
                      checked={Boolean(values[field.name])}
                      onChange={(event) => handleChange(field.name, event.target.checked)}
                    />
                  }
                  label={field.label}
                />
              );
            }
            if (field.type === "image") {
              return (
                <ImageUploadField
                  key={field.name}
                  label={field.label}
                  value={values[field.name]}
                  previewUrl={resolveApiAssetUrl(initialValues?.[field.previewField])}
                  error={fieldErrors[field.name]}
                  onChange={(event) => handleImageChange(field, event)}
                />
              );
            }
            const options =
              (field.ref && optionMap[field.ref]) ||
              (field.optionsKey && (optionMap[field.optionsKey] || STATIC_OPTIONS[field.optionsKey])) ||
              [];
            return (
              <TextField
                key={field.name}
                label={field.label}
                type={field.type === "number" ? "number" : field.type === "password" ? "password" : field.type === "time" ? "time" : field.type === "date" ? "date" : "text"}
                value={values[field.name] ?? ""}
                onChange={(event) => handleChange(field.name, event.target.value)}
                required={field.required}
                error={Boolean(fieldErrors[field.name])}
                helperText={fieldErrors[field.name]}
                select={field.type === "select" || field.type === "multiselect"}
                disabled={Boolean(field.ref && loadingOptions)}
                SelectProps={field.type === "multiselect" ? { multiple: true } : undefined}
                InputLabelProps={field.type === "date" || field.type === "time" ? { shrink: true } : undefined}
              >
                {field.type === "select" || field.type === "multiselect"
                  ? [
                      ...(field.type === "select" ? [<MenuItem key="empty" value="">—</MenuItem>] : []),
                      ...options.map((opt) => (
                        <MenuItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </MenuItem>
                      )),
                    ]
                  : null}
              </TextField>
            );
          })}
        </FormStack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{COMMON.CANCEL}</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={isBusy}>
          {COMMON.SAVE}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default FormDialog;
