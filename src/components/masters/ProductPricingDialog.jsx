import { useEffect, useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { getCatalogOptions, listMaster, listProductPricing } from "../../services/api.js";
import { idOf } from "../../utils/format.js";

const sameVariantCombination = (variant, attributes, selectedValues) => {
  const combination = variant.variantCombination || [];
  if (combination.length !== attributes.length) return false;

  return attributes.every((attribute) =>
    combination.some((item) =>
      idOf(item.attributeId) === idOf(attribute) &&
      idOf(item.valueId) === selectedValues[idOf(attribute)]
    )
  );
};

const ProductPricingDialog = ({
  open,
  title,
  initialValues,
  onClose,
  onSubmit,
}) => {
  const [products, setProducts] = useState([]);
  const [optionsByProduct, setOptionsByProduct] = useState({});
  const [taxes, setTaxes] = useState([]);
  const [existingPricings, setExistingPricings] = useState([]);
  const [productId, setProductId] = useState("");
  const [selectedValues, setSelectedValues] = useState({});
  const [taxId, setTaxId] = useState("");
  const [price, setPrice] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return undefined;

    let cancelled = false;
    setLoading(true);
    setError("");

    const loadOptions = async () => {
      try {
        const [catalogResult, taxResult, pricingResult] = await Promise.all([
          getCatalogOptions(),
          listMaster("taxes", { limit: 100 }),
          listProductPricing({ limit: 1000 }),
        ]);
        if (cancelled) return;

        const catalog = catalogResult.data || {};
        const currentVariant = initialValues?.productVariantId;
        const currentProductId = idOf(currentVariant?.productId);
        const values = {};
        (currentVariant?.variantCombination || []).forEach((item) => {
          values[idOf(item.attributeId)] = idOf(item.valueId);
        });

        setProducts(catalog.products || []);
        setOptionsByProduct(catalog.optionsByProduct || {});
        setTaxes(taxResult.data || []);
        setExistingPricings(pricingResult.data || []);
        setProductId(currentProductId);
        setSelectedValues(values);
        setTaxId(idOf(initialValues?.taxId));
        setPrice(initialValues?.price ?? "");
      } catch (requestError) {
        if (!cancelled) {
          setError(requestError.message || "Unable to load product pricing options.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadOptions();
    return () => {
      cancelled = true;
    };
  }, [open, initialValues]);

  const productOptions = optionsByProduct[productId] || {
    attributes: [],
    variants: [],
  };
  const attributes = productOptions.attributes || [];
  const selectedVariant = useMemo(
    () => productOptions.variants.find((variant) =>
      sameVariantCombination(variant, attributes, selectedValues)
    ),
    [productOptions.variants, attributes, selectedValues]
  );
  const currentPricingId = idOf(initialValues);
  const hasOtherPricing = selectedVariant && existingPricings.some(
    (pricing) =>
      pricing.isActive !== false &&
      idOf(pricing.productVariantId) === idOf(selectedVariant) &&
      idOf(pricing) !== currentPricingId
  );
  const canSave =
    Boolean(selectedVariant) &&
    !hasOtherPricing &&
    price !== "" &&
    Number.isFinite(Number(price)) &&
    Number(price) >= 0 &&
    !loading &&
    !saving;

  const handleProductChange = (nextProductId) => {
    setProductId(nextProductId);
    setSelectedValues({});
    setError("");
  };

  const handleSave = async () => {
    if (!selectedVariant || hasOtherPricing) return;
    setSaving(true);
    setError("");
    try {
      await onSubmit({
        productVariantId: idOf(selectedVariant),
        taxId: taxId || null,
        price: Number(price),
      });
    } catch (requestError) {
      setError(requestError.message || "Unable to save product pricing.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {error ? <Alert severity="error">{error}</Alert> : null}
          {loading ? <Skeleton variant="rounded" height={56} /> : <TextField
            select
            required
            label="Product"
            value={productId}
            onChange={(event) => handleProductChange(event.target.value)}
            disabled={loading || saving}
          >
            <MenuItem value="">Choose a product</MenuItem>
            {products.map((product) => (
              <MenuItem key={idOf(product)} value={idOf(product)}>
                {product.productName}
              </MenuItem>
            ))}
          </TextField>}

          {loading ? [0, 1].map((index) => <Skeleton key={`attribute-loading-${index}`} variant="rounded" height={56} />) : attributes.map((attribute) => (
            <TextField
              key={idOf(attribute)}
              select
              required
              label={attribute.attributeName}
              value={selectedValues[idOf(attribute)] || ""}
              onChange={(event) => {
                setSelectedValues((current) => ({
                  ...current,
                  [idOf(attribute)]: event.target.value,
                }));
              }}
              disabled={loading || saving}
            >
              <MenuItem value="">Choose {attribute.attributeName}</MenuItem>
              {(attribute.values || []).map((value) => (
                <MenuItem key={idOf(value)} value={idOf(value)}>
                  {value.value}
                </MenuItem>
              ))}
            </TextField>
          ))}

          {productId && attributes.length === 0 && !productOptions.variants.length ? (
            <Alert severity="info">
              No variants are configured for this product. Configure a variant before adding pricing.
            </Alert>
          ) : null}
          {productId && attributes.length > 0 && Object.keys(selectedValues).length === attributes.length && !selectedVariant ? (
            <Alert severity="warning">
              No matching variant exists for this selection. Configure the variant before adding pricing.
            </Alert>
          ) : null}
          {hasOtherPricing ? (
            <Alert severity="warning">
              This variant already has a pricing record. Choose another variant.
            </Alert>
          ) : null}

          {loading ? <Skeleton variant="rounded" height={56} /> : <TextField
            select
            label="Tax"
            value={taxId}
            onChange={(event) => setTaxId(event.target.value)}
            disabled={loading || saving}
          >
            <MenuItem value="">No tax</MenuItem>
            {taxes.map((tax) => (
              <MenuItem key={idOf(tax)} value={idOf(tax)}>
                {`${tax.state || ""}${tax.city ? `, ${tax.city}` : ""} · CGST ${Number(tax.cgstRate || 0)}% + SGST ${Number(tax.sgstRate || 0)}%`}
              </MenuItem>
            ))}
          </TextField>}

          {loading ? <Skeleton variant="rounded" height={56} /> : <TextField
            required
            type="number"
            label="Price"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            inputProps={{ min: 0, step: "0.01" }}
            disabled={loading || saving}
          />}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>Cancel</Button>
        <Button variant="contained" onClick={handleSave} disabled={!canSave}>
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ProductPricingDialog;
