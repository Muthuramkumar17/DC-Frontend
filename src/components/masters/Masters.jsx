/**
 * @file Masters.jsx
 * @description Config-driven CRUD renderer for catalog and configuration resources.
 */
import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Alert from "@mui/material/Alert";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { COMMON, CONFIRM, MASTER_CONFIG } from "../../constants/Content.js";
import { listMaster, createMaster, updateMaster, removeMaster, setMasterActive } from "../../services/api.js";
import { useApi } from "../../hooks/useApi.js";
import { useDebounce } from "../../hooks/useDebounce.js";
import { usePermission } from "../../hooks/usePermission.js";
import { getMasterPermissionModule, PERMISSION_MODULE } from "../../constants/permissions.js";
import { useNotifier } from "../../context/NotifierContext.jsx";
import PageHeader from "../common/PageHeader.jsx";
import DataTable from "../common/DataTable.jsx";
import FormDialog from "../common/FormDialog.jsx";
import ConfirmDialog from "../common/ConfirmDialog.jsx";
import ProductPricingDialog from "./ProductPricingDialog.jsx";
import EmptyState from "../common/EmptyState.jsx";
import { ErrorBanner, FilterBar, PageStack } from "../../theme/styles/common.styles.js";

/** Renders a retryable API error. */
const ErrorPanel = ({ error, onRetry }) => (
  <ErrorBanner elevation={0}>
    <Typography color="error">{error?.message || "Request failed."}</Typography>
    <Button onClick={onRetry}>{COMMON.RETRY}</Button>
  </ErrorBanner>
);

/** Renders the selected master using its Content.js configuration. */
const Masters = ({ resourceKeyProp }) => {
  const { resourceKey: paramResourceKey } = useParams();
  const resourceKey = resourceKeyProp || paramResourceKey;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const selectedAttributeId = searchParams.get("attributeId");
  const config = MASTER_CONFIG[resourceKey];
  const { canWrite: canWritePermission, canDelete: canDeletePermission, canCreate, canUpdate } = usePermission();
  const permissionModule = getMasterPermissionModule(resourceKey);
  const canWrite = canWritePermission(permissionModule);
  const canCreateResource = canCreate(permissionModule);
  const canUpdateResource = canUpdate(permissionModule);
  const canDelete = canDeletePermission(permissionModule);
  const canCreateOrder = canCreate(PERMISSION_MODULE.ORDERS);
  const { notify } = useNotifier();
  const [showInactive, setShowInactive] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState("");
  const [productIdFilter, setProductIdFilter] = useState("");
  const [editor, setEditor] = useState(null);
  const [removeRow, setRemoveRow] = useState(null);
  const [attributeId, setAttributeId] = useState("");
  const [attributeResourceKey, setAttributeResourceKey] = useState(null);
  const [attributeError, setAttributeError] = useState("");
  const [isLoadingAttribute, setIsLoadingAttribute] = useState(false);
  const debouncedSearch = useDebounce(search);
  const resolvedAttributeId = attributeResourceKey === resourceKey ? attributeId : "";
  const {
    data: productOptions,
    isLoading: isLoadingProductOptions,
    error: productOptionsError,
    reload: reloadProductOptions,
  } = useApi(
    () => resourceKey === "pricing"
      ? listMaster("products", { includeInactive: showInactive })
      : Promise.resolve({ data: [] }),
    [resourceKey, showInactive]
  );

  useEffect(() => {
    let cancelled = false;
    setPage(1);
    setSearch("");
    setProductIdFilter("");
    setAttributeId("");
    setAttributeResourceKey(config?.attributeName ? resourceKey : null);
    setAttributeError("");
    if (!config?.attributeName) {
      setIsLoadingAttribute(false);
      return () => { cancelled = true; };
    }

    setIsLoadingAttribute(true);
    listMaster("product-attributes", { limit: 100 })
      .then((result) => {
        const attribute = (result.data || []).find(
          (row) => row.attributeName?.trim().toLowerCase() === config.attributeName.toLowerCase()
        );
        if (!attribute) throw new Error(`The ${config.attributeName} component is not configured.`);
        if (!cancelled) setAttributeId(attribute._id);
      })
      .catch((error) => {
        if (!cancelled) setAttributeError(error.message || "Unable to load the product component.");
      })
      .finally(() => {
        if (!cancelled) setIsLoadingAttribute(false);
      });
    return () => { cancelled = true; };
  }, [config, resourceKey]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, resourceKey, selectedAttributeId, productIdFilter]);
  const { data, meta, isLoading, error, reload } = useApi(
    () => (config && (!config.attributeName || resolvedAttributeId) ? listMaster(config.endpoint, {
      page,
      limit,
      includeInactive: showInactive,
      search: config.search ? debouncedSearch : undefined,
      productId: resourceKey === "pricing" ? productIdFilter || undefined : undefined,
      attributeId: config.attributeName
        ? resolvedAttributeId
        : resourceKey === "product-attribute-values" ? selectedAttributeId : undefined,
    }) : Promise.resolve({ data: [] })),
    [config, page, limit, showInactive, resourceKey, selectedAttributeId, resolvedAttributeId, debouncedSearch, productIdFilter]
  );

  if (!config) return <EmptyState message="This configuration resource does not exist." />;

  let tableRows = [...(data || [])];
  if (resourceKey === "pricing") {
    const searchTerm = debouncedSearch.trim().toLowerCase();
    tableRows = tableRows.filter((row) => {
      const product = row.productVariantId?.productId;
      const rowProductId = String(product?._id || product || "");
      const matchesProduct = !productIdFilter || rowProductId === productIdFilter;
      const matchesSearch = !searchTerm ||
        String(row.productVariantDisplay || "").toLowerCase().includes(searchTerm);
      return matchesProduct && matchesSearch;
    });
  }
  if (config.sortByDisplayOrder) {
    tableRows.sort((left, right) =>
      Number(left.displayOrder || 0) - Number(right.displayOrder || 0) ||
      String(left.value || left.attributeName || "").localeCompare(
        String(right.value || right.attributeName || ""),
        undefined,
        { numeric: true }
      )
    );
  }
  const tableColumns = [
    { key: "serialNumber", label: COMMON.SERIAL_NUMBER, serial: true, width: 80 },
    ...config.columns.filter((column) => column.key !== "displayOrder"),
  ];

  const handleSave = async (body) => {
    const payload = config.attributeName ? { ...body, attributeId: resolvedAttributeId } : body;
    if (editor?._id) await updateMaster(config.endpoint, editor._id, payload);
    else await createMaster(config.endpoint, payload);
    notify({ severity: "success", message: COMMON.SUCCESS });
    setEditor(null);
    reload();
  };

  const handleActivate = async (row) => {
    try {
      await setMasterActive(config.endpoint, row._id, true);
      notify({ severity: "success", message: COMMON.ACTIVATED });
      reload();
    } catch (error) {
      notify({ severity: "error", message: error.message || "Unable to activate this record." });
    }
  };

  return (
    <PageStack>
      <PageHeader
        title={config.title}
        subtitle={config.attributeName
          ? `Manage ${config.attributeName} values used by product variants.`
          : `Manage ${config.title.toLowerCase()} in one place.`}
        actions={canCreateResource && !isLoadingAttribute && !attributeError && (!config.attributeName || resolvedAttributeId) ? (
          <Button
            variant="contained"
            onClick={() => setEditor(
              config.attributeName
                ? { attributeId: resolvedAttributeId }
                : resourceKey === "product-attribute-values" && selectedAttributeId
                ? { attributeId: selectedAttributeId }
                : {}
            )}
          >
            {COMMON.CREATE}
          </Button>
        ) : null}
      />
      <FilterBar>
        {config.search ? (
          <TextField
            size="small"
            label={resourceKey === "pricing" ? "Search product or attributes" : COMMON.SEARCH}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        ) : null}
        {resourceKey === "pricing" ? (
          <TextField
            select
            size="small"
            label="Product"
            value={productIdFilter}
            onChange={(event) => setProductIdFilter(event.target.value)}
            disabled={isLoadingProductOptions}
          >
            <MenuItem value="">All products</MenuItem>
            {(productOptions || []).map((product) => (
              <MenuItem key={product._id} value={product._id}>
                {product.productName}
              </MenuItem>
            ))}
          </TextField>
        ) : null}
        <FormControlLabel
          control={
            <Switch
              checked={showInactive}
              onChange={(event) => {
                const nextShowInactive = event.target.checked;
                if (import.meta.env.DEV && resourceKey === "pricing") {
                  console.debug("[pricing] toggle", { showInactive: nextShowInactive, includeInactive: nextShowInactive });
                }
                setShowInactive(nextShowInactive);
                setPage(1);
              }}
            />
          }
          label={COMMON.SHOW_INACTIVE}
        />
      </FilterBar>
      {attributeError ? <Alert severity="error">{attributeError}</Alert> : null}
      {resourceKey === "pricing" && productOptionsError ? (
        <ErrorPanel error={productOptionsError} onRetry={reloadProductOptions} />
      ) : null}
      {error ? <ErrorPanel error={error} onRetry={reload} /> : null}
      {!isLoading && !isLoadingAttribute && !error && !attributeError && !tableRows.length ? <EmptyState message={COMMON.EMPTY} /> : null}
      {(isLoading || isLoadingAttribute || (resourceKey === "pricing" && isLoadingProductOptions) || tableRows.length > 0) ? (
        <DataTable
          columns={tableColumns}
          rows={tableRows}
          loading={isLoading || isLoadingAttribute || (resourceKey === "pricing" && isLoadingProductOptions)}
          meta={meta}
          onPageChange={(nextPage, nextLimit) => {
            setPage(nextPage);
            setLimit(nextLimit);
          }}
          canWrite={canWrite}
          canDelete={canDelete}
          actions={[
            ...(resourceKey === "products"
              ? [
                  { id: "create-order", label: "Create order", onClick: (row) => navigate("/orders/new", { state: { productId: row._id } }), hidden: (row) => row.isActive === false || !canCreateOrder },
                  { id: "variants", label: "Configure variants", require: "write", onClick: (row) => navigate(`/catalog/products/${row._id}/variants`), hidden: (row) => row.isActive === false || !canUpdateResource },
                ]
              : []),
            ...(resourceKey === "product-attributes"
              ? [{
                  id: "values",
                  label: "Manage values",
                  require: "write",
                  onClick: (row) => navigate(`/catalog/product-attribute-values?attributeId=${row._id}`),
                  hidden: () => !canUpdateResource,
                }]
              : []),
            { id: "activate", label: COMMON.ACTIVATE, require: "write", onClick: handleActivate, hidden: (row) => row.isActive !== false || !canUpdateResource },
            { id: "edit", label: COMMON.EDIT, require: "write", onClick: setEditor, hidden: () => !canUpdateResource },
            { id: "remove", label: COMMON.DELETE, require: "delete", onClick: setRemoveRow, hidden: (row) => row.isActive === false },
          ]}
        />
      ) : null}
      {resourceKey === "pricing" ? (
        <ProductPricingDialog
          open={Boolean(editor)}
          title={editor?._id ? COMMON.EDIT : config.title}
          initialValues={editor}
          onClose={() => setEditor(null)}
          onSubmit={handleSave}
        />
      ) : (
        <FormDialog
          open={Boolean(editor)}
          title={editor?._id ? COMMON.EDIT : config.title}
          fields={config.fields}
          initialValues={editor}
          onClose={() => setEditor(null)}
          onSubmit={handleSave}
        />
      )}
      <ConfirmDialog
        open={Boolean(removeRow)}
        title={CONFIRM.DELETE_TITLE}
        body={CONFIRM.DELETE_BODY}
        onClose={() => setRemoveRow(null)}
        onConfirm={async () => {
          await removeMaster(config.endpoint, removeRow._id);
          notify({ severity: "success", message: COMMON.DELETED });
          setRemoveRow(null);
          reload();
        }}
      />
    </PageStack>
  );
};

export default Masters;
