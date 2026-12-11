import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { createProductVariant, getProductTree, listMaster, removeProductVariant, updateProductVariant } from "../../services/api.js";
import { useNotifier } from "../../context/NotifierContext.jsx";
import { formatCurrency, idOf } from "../../utils/format.js";
import PageHeader from "../common/PageHeader.jsx";
import EmptyState from "../common/EmptyState.jsx";
import { PageStack } from "../../theme/styles/common.styles.js";
import { usePermission } from "../../hooks/usePermission.js";
import { PERMISSION_MODULE } from "../../constants/permissions.js";

const slug = (value) => String(value || "")
  .trim()
  .replace(/[^a-zA-Z0-9]+/g, "-")
  .replace(/^-|-$/g, "")
  .toUpperCase();

const variantName = (variant, attributes = []) =>
  (variant.variantCombination || [])
    .map((entry) => {
      const attribute = attributes.find((item) => idOf(item) === idOf(entry.attributeId));
      const value = attribute?.values?.find((item) => idOf(item) === idOf(entry.valueId));
      return value?.value || entry.valueId?.value;
    })
    .filter(Boolean)
    .join(" Â· ") || "Standard";

const generateSku = (product, attributes, selectedValues) => {
  const prefix = slug(product?.productCode || product?.code || product?.productName || product?.name) || "PRODUCT";
  const labels = attributes.map((attribute) => {
    const value = (attribute.values || []).find((item) => idOf(item) === selectedValues[idOf(attribute)]);
    return [slug(attribute.attributeName), slug(value?.value)].filter(Boolean).join("-");
  });
  return [prefix, ...labels].filter(Boolean).join("-");
};

const ProductVariants = ({ productId }) => {
  const navigate = useNavigate();
  const { notify } = useNotifier();
  const { canWrite, canDelete } = usePermission();
  const [product, setProduct] = useState(null);
  const [attributes, setAttributes] = useState([]);
  const [variants, setVariants] = useState([]);
  const [taxes, setTaxes] = useState([]);
  const [selectedValues, setSelectedValues] = useState({});
  const [retailPrice, setRetailPrice] = useState("");
  const [subscriptionPrice, setSubscriptionPrice] = useState("");
  const [taxId, setTaxId] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [taxLoadError, setTaxLoadError] = useState("");

  const load = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const treeResult = await getProductTree(productId);
      setProduct(treeResult.data.product);
      setAttributes(treeResult.data.attributes || []);
      setVariants(treeResult.data.variants || []);
      try {
        const taxResult = await listMaster("taxes", { limit: 100 });
        setTaxes(taxResult.data || []);
        setTaxLoadError("");
      } catch (taxError) {
        setTaxes([]);
        setTaxLoadError(taxError.message || "Unable to load tax options.");
      }
    } catch (requestError) {
      setLoadError(requestError.message || "Unable to load product variants.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [productId]);

  const handleCreate = async () => {
    setBusy(true);
    setError("");
    try {
      await createProductVariant({
        productId,
        sku: generateSku(product, attributes, selectedValues),
        variantCombination: attributes.map((attribute) => ({
          attributeId: idOf(attribute),
          valueId: selectedValues[idOf(attribute)],
        })),
        retailPrice: retailPrice === "" ? null : Number(retailPrice),
        subscriptionPrice: subscriptionPrice === "" ? null : Number(subscriptionPrice),
        taxId: taxId || null,
        durationMinutes: durationMinutes === "" ? null : Number(durationMinutes),
      });
      notify({ severity: "success", message: "Variant created." });
      setRetailPrice("");
      setSubscriptionPrice("");
      setTaxId("");
      setDurationMinutes("");
      setSelectedValues({});
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Unable to create the variant.");
    } finally {
      setBusy(false);
    }
  };

  const handlePriceSave = async (variant) => {
    setBusy(true);
    try {
      await updateProductVariant(idOf(variant), {
        retailPrice: variant.retailPrice === "" ? null : Number(variant.retailPrice),
        subscriptionPrice: variant.subscriptionPrice === "" ? null : Number(variant.subscriptionPrice),
        taxId: variant.taxId || null,
        durationMinutes: variant.durationMinutes === "" ? null : Number(variant.durationMinutes),
      });
      notify({ severity: "success", message: "Variant settings saved." });
      await load();
    } catch (requestError) {
      setError(requestError.message || "Unable to save variant settings.");
    } finally {
      setBusy(false);
    }
  };

  const changeVariant = (variantId, field, value) => {
    setVariants((current) => current.map((item) =>
      idOf(item) === variantId ? { ...item, [field]: value } : item
    ));
  };

  const deactivateVariant = async (variant) => {
    setBusy(true);
    try {
      await removeProductVariant(idOf(variant));
      notify({ severity: "success", message: "Variant deactivated." });
      await load();
    } catch (requestError) {
      setError(requestError.message || "Unable to deactivate the variant.");
    } finally {
      setBusy(false);
    }
  };

  const activateVariant = async (variant) => {
    setBusy(true);
    try {
      await updateProductVariant(idOf(variant), { isActive: true });
      notify({ severity: "success", message: "Variant activated." });
      await load();
    } catch (requestError) {
      setError(requestError.message || "Unable to activate the variant.");
    } finally {
      setBusy(false);
    }
  };

  const generateMissingVariants = async () => {
    const combinations = attributes.reduce((current, attribute) => {
      if (!(attribute.values || []).length) return [];
      return current.flatMap((combination) =>
        attribute.values.map((value) => [
          ...combination,
          { attributeId: idOf(attribute), valueId: idOf(value) },
        ])
      );
    }, [[]]);
    const combinationKey = (combination) =>
      combination.map((entry) => `${entry.attributeId}-${entry.valueId}`).sort().join("|") || "__DEFAULT__";
    const existing = new Set(variants.map((variant) => combinationKey(
      (variant.variantCombination || []).map((entry) => ({
        attributeId: idOf(entry.attributeId),
        valueId: idOf(entry.valueId),
      }))
    )));
    const missing = combinations.filter((combination) => !existing.has(combinationKey(combination)));

    if (!missing.length) {
      notify({ severity: "info", message: "All configured combinations already have variants." });
      return;
    }

    const skuPrefix = slug(product.productCode || product.code || product.productName || product.name);
    setBusy(true);
    setError("");
    let created = 0;
    try {
      for (const combination of missing) {
        const labels = combination.map((entry) => {
          const attribute = attributes.find((item) => idOf(item) === entry.attributeId);
          const value = attribute?.values?.find((item) => idOf(item) === entry.valueId);
          return [slug(attribute?.attributeName), slug(value?.value)].filter(Boolean).join("-");
        });
        const generatedSku = [skuPrefix, ...labels].filter(Boolean).join("-");
        await createProductVariant({
          productId,
          sku: generatedSku,
          variantCombination: combination,
          retailPrice: null,
          subscriptionPrice: null,
        });
        created += 1;
      }
      notify({
        severity: created ? "success" : "info",
        message: created
          ? `${created} missing variant${created === 1 ? "" : "s"} generated.`
          : "All configured combinations already exist.",
      });
      await load();
    } catch (requestError) {
      const message = requestError.response?.data?.message || requestError.message || "Unable to generate variants.";
      setError(`${created} variant${created === 1 ? "" : "s"} generated before the operation stopped: ${message}`);
      await load();
    } finally {
      setBusy(false);
    }
  };

  const displayVariants = [...variants].sort((left, right) =>
    variantName(left, attributes).localeCompare(variantName(right, attributes), undefined, { numeric: true })
  );
  const canCreate = Boolean(product) &&
    attributes.every((attribute) => selectedValues[idOf(attribute)]) &&
    (product?.productType !== "RETAIL" || retailPrice !== "") &&
    (product?.productType !== "SUBSCRIPTION" || subscriptionPrice !== "");
  const canGenerate = attributes.every((attribute) => (attribute.values || []).length > 0);

  return (
    <PageStack>
      <PageHeader
        title={product?.productName || product?.name || "Product variants"}
        actions={<Button onClick={() => navigate("/catalog/products")}>Back to products</Button>}
      />
      {loading ? (
        <>
          <Paper sx={{ p: { xs: 2, sm: 3 } }}>
            <Stack spacing={2}>
              <Skeleton variant="text" width="32%" height={32} />
              <Skeleton variant="text" width="68%" />
              <Skeleton variant="rounded" height={40} />
              <Skeleton variant="rounded" height={40} />
              <Skeleton variant="rounded" height={40} />
            </Stack>
          </Paper>
          <Stack spacing={1.5}>
            <Skeleton variant="text" width="28%" height={32} />
            {[0, 1, 2].map((index) => <Skeleton key={index} variant="rounded" height={104} />)}
          </Stack>
        </>
      ) : null}
      {loadError ? <Alert severity="error">{loadError}<Button onClick={load}>Retry</Button></Alert> : null}
      {!loading && !loadError && product ? (
        <>
          <Paper sx={{ p: { xs: 2, sm: 3 } }}>
            <Stack spacing={2}>
              <Stack spacing={0.5}>
                <Typography variant="h6">Create a variant</Typography>
                <Typography variant="body2" color="text.secondary">
                  Choose one value for each configured attribute, then set the applicable prices and tax.
                </Typography>
              </Stack>
              {error ? <Alert severity="error">{error}</Alert> : null}
              {taxLoadError ? <Alert severity="warning">{taxLoadError} Variants can still be configured without a tax override.</Alert> : null}
              {attributes.some((attribute) => !(attribute.values || []).length) ? (
                <Alert severity="warning">Add at least one active value to each component before generating combinations.</Alert>
              ) : null}
              <Button variant="outlined" disabled={!canGenerate || busy || !canWrite(PERMISSION_MODULE.PRODUCT_VARIANTS)} onClick={generateMissingVariants}>
                Generate missing combinations
              </Button>
              {attributes.map((attribute) => (
                <TextField
                  key={idOf(attribute)}
                  select
                  label={attribute.attributeName}
                  value={selectedValues[idOf(attribute)] || ""}
                  onChange={(event) => setSelectedValues((current) => ({
                    ...current,
                    [idOf(attribute)]: event.target.value,
                  }))}
                >
                  {(attribute.values || []).map((value) => (
                    <MenuItem key={idOf(value)} value={idOf(value)}>{value.value}</MenuItem>
                  ))}
                </TextField>
              ))}
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                {product.productType !== "SUBSCRIPTION" ? (
                  <TextField type="number" label="Retail price" value={retailPrice} onChange={(event) => setRetailPrice(event.target.value)} inputProps={{ min: 0, step: "0.01" }} />
                ) : null}
                {product.productType !== "RETAIL" ? (
                  <TextField type="number" label="Subscription price" value={subscriptionPrice} onChange={(event) => setSubscriptionPrice(event.target.value)} inputProps={{ min: 0, step: "0.01" }} />
                ) : null}
                <TextField select label="Tax" value={taxId} onChange={(event) => setTaxId(event.target.value)} sx={{ minWidth: 180 }}>
                  <MenuItem value="">Use address tax</MenuItem>
                  {taxes.map((tax) => (
                    <MenuItem key={idOf(tax)} value={idOf(tax)}>{tax.state}{tax.city ? ` Â· ${tax.city}` : ""}</MenuItem>
                  ))}
                </TextField>
                <TextField type="number" label="Visit duration (minutes)" value={durationMinutes} onChange={(event) => setDurationMinutes(event.target.value)} inputProps={{ min: 1 }} />
              </Stack>
              <Button variant="contained" disabled={!canCreate || busy || !canWrite(PERMISSION_MODULE.PRODUCT_VARIANTS)} onClick={handleCreate}>Add variant</Button>
            </Stack>
          </Paper>
          <Stack spacing={1.5}>
            <Typography variant="h6">Configured variants ({variants.length})</Typography>
            {!variants.length ? <EmptyState message="No variants configured for this product yet." /> : null}
            {displayVariants.map((variant, index) => {
              const label = variantName(variant, attributes);
              return (
                <Paper key={idOf(variant)} sx={{ p: { xs: 2, sm: 2.5 } }}>
                  <Stack spacing={1.5}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Stack spacing={0.25}>
                        <Typography variant="caption" color="text.secondary">S.No {index + 1}</Typography>
                        <Typography fontWeight={700}>
                          {label}{variant.isActive === false ? " (Inactive)" : ""}
                        </Typography>
                      </Stack>
                      <Typography variant="caption">{formatCurrency(variant.retailPrice ?? variant.subscriptionPrice)}</Typography>
                    </Stack>
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                      {product.productType !== "SUBSCRIPTION" ? (
                        <TextField type="number" label="Retail price" value={variant.retailPrice ?? ""} onChange={(event) => changeVariant(idOf(variant), "retailPrice", event.target.value)} inputProps={{ min: 0, step: "0.01" }} />
                      ) : null}
                      {product.productType !== "RETAIL" ? (
                        <TextField type="number" label="Subscription price" value={variant.subscriptionPrice ?? ""} onChange={(event) => changeVariant(idOf(variant), "subscriptionPrice", event.target.value)} inputProps={{ min: 0, step: "0.01" }} />
                      ) : null}
                      <TextField select label="Tax" value={idOf(variant.taxId)} onChange={(event) => changeVariant(idOf(variant), "taxId", event.target.value)}>
                        <MenuItem value="">Use address tax</MenuItem>
                        {taxes.map((tax) => (
                          <MenuItem key={idOf(tax)} value={idOf(tax)}>{tax.state}{tax.city ? ` Â· ${tax.city}` : ""}</MenuItem>
                        ))}
                      </TextField>
                      <TextField type="number" label="Duration (minutes)" value={variant.durationMinutes ?? ""} onChange={(event) => changeVariant(idOf(variant), "durationMinutes", event.target.value)} inputProps={{ min: 1 }} />
                      <Button disabled={busy || !canWrite(PERMISSION_MODULE.PRODUCT_VARIANTS)} onClick={() => handlePriceSave(variant)}>Save</Button>
                      {variant.isActive === false ? (
                        <Button disabled={busy || !canWrite(PERMISSION_MODULE.PRODUCT_VARIANTS)} onClick={() => activateVariant(variant)}>Activate</Button>
                      ) : canDelete(PERMISSION_MODULE.PRODUCT_VARIANTS) ? (
                        <Button color="error" disabled={busy} onClick={() => deactivateVariant(variant)}>Deactivate</Button>
                      ) : null}
                    </Stack>
                  </Stack>
                </Paper>
              );
            })}
          </Stack>
        </>
      ) : null}
    </PageStack>
  );
};

export default ProductVariants;


