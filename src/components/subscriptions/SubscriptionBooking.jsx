/**
 * @file SubscriptionBooking.jsx
 * @description New-subscription wizard using plan pricingBasis for bathroom vs property.
 */
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import Alert from "@mui/material/Alert";
import Skeleton from "@mui/material/Skeleton";
import { COMMON, ORDERS, SUBSCRIPTIONS } from "../../constants/Content.js";
import { ROUTES } from "../../constants/routes.js";
import {
  createSubscription,
  getAvailableSlots,
  getQuote,
  listAddresses,
  listCustomers,
  listMaster,
} from "../../services/api.js";
import { useNotifier } from "../../context/NotifierContext.jsx";
import { formatCurrency, idOf, todayIstDate } from "../../utils/format.js";
import PageHeader from "../common/PageHeader.jsx";
import { FilterRow, PageStack } from "../../theme/styles/common.styles.js";
import { SnapshotBox, WizardCard } from "../../theme/styles/feature.styles.js";
import CustomerFormDialog from "../customers/CustomerFormDialog.jsx";
import ProductConfigurator from "../orders/ProductConfigurator.jsx";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";

const NEW_CUSTOMER_OPTION = "__new_customer__";

/** Creates a subscription from customer, plan, term, frequency, slot, and quote. */
export const SubscriptionBooking = ({ embedded = false }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { notify } = useNotifier();
  const [customers, setCustomers] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [plans, setPlans] = useState([]);
  const [products, setProducts] = useState([]);
  const [productConfigured, setProductConfigured] = useState(true);
  const [terms, setTerms] = useState([]);
  const [frequencies, setFrequencies] = useState([]);
  const [bathrooms, setBathrooms] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [slots, setSlots] = useState([]);
  const [slotsError, setSlotsError] = useState("");
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [dependencyError, setDependencyError] = useState(null);
  const [isLoadingDependencies, setIsLoadingDependencies] = useState(true);
  const [isCustomerFormOpen, setIsCustomerFormOpen] = useState(false);
  const [values, setValues] = useState({
    customer: "",
    address: "",
    subscriptionPlan: "",
    productId: "",
    variantId: "",
    subscriptionTerm: "",
    serviceFrequency: "",
    bathroomCount: "",
    propertySize: "",
    startDate: todayIstDate(),
    preferredStartTime: "",
  });

  const plan = plans.find((row) => idOf(row) === values.subscriptionPlan);
  const usesProductCatalog = products.length > 0;
  const isBathroom = plan?.pricingBasis === "BATHROOM_COUNT";

  useEffect(() => {
    const customerId = location.state?.customerId;
    if (customerId) setValues((current) => ({ ...current, customer: customerId }));
  }, [location.state?.customerId]);

  const loadDependencies = async () => {
    setIsLoadingDependencies(true);
    setDependencyError(null);
    try {
      const [c, p, t, f, b, s, productsResult] = await Promise.all([
        listCustomers({ limit: 100 }),
        listMaster("subscription-plans", { limit: 100 }),
        listMaster("subscription-terms", { limit: 100 }),
        listMaster("service-frequencies", { limit: 100 }),
        listMaster("bathroom-counts", { limit: 100 }),
        listMaster("property-sizes", { limit: 100 }),
        listMaster("products", { limit: 100 }),
      ]);
      setCustomers(c.data || []);
      setPlans(p.data || []);
      setProducts((productsResult.data || []).filter((row) => ["SUBSCRIPTION", "BOTH"].includes(row.productType)));
      setTerms(t.data || []);
      setFrequencies(f.data || []);
      setBathrooms(b.data || []);
      setSizes(s.data || []);
    } catch (error) {
      setDependencyError(error);
    } finally {
      setIsLoadingDependencies(false);
    }
  };

  useEffect(() => {
    loadDependencies();
  }, []);

  useEffect(() => {
    if (!values.customer) return;
    listAddresses(values.customer).then((result) => setAddresses(result.data || []));
  }, [values.customer]);

  useEffect(() => {
    setSlots([]);
    setSlotsError("");
    if ((!values.productId && !values.subscriptionPlan) || !values.startDate) return;
    if (values.productId && !values.variantId) return;
    const params = values.productId
      ? { date: values.startDate, productId: values.productId, variantId: values.variantId }
      : { date: values.startDate, subscriptionPlanId: values.subscriptionPlan };
    if (values.bathroomCount) params.bathroomCountId = values.bathroomCount;
    if (values.propertySize) params.propertySizeId = values.propertySize;
    getAvailableSlots(params)
      .then((result) => setSlots((result.data || []).filter((slot) => slot.available)))
      .catch((error) => {
        setSlots([]);
        setSlotsError(error.message || "Unable to load available time slots.");
      });
  }, [values.productId, values.variantId, values.subscriptionPlan, values.startDate, values.bathroomCount, values.propertySize]);

  useEffect(() => {
    if ((!values.productId && !values.subscriptionPlan) || !values.address || !values.subscriptionTerm || !values.serviceFrequency ||
      (values.productId && !values.variantId)) {
      setQuote(null);
      setQuoteError("");
      return;
    }
    setQuoteError("");
    const params = values.productId
      ? {
          productId: values.productId,
          variantId: values.variantId,
          bookingType: "SUBSCRIPTION",
          addressId: values.address,
        }
      : {
          subscriptionPlanId: values.subscriptionPlan,
          subscriptionTermId: values.subscriptionTerm,
          serviceFrequencyId: values.serviceFrequency,
          addressId: values.address,
        };
    if (values.bathroomCount) params.bathroomCountId = values.bathroomCount;
    if (values.propertySize) params.propertySizeId = values.propertySize;
    getQuote(params)
      .then((result) => setQuote(result.data))
      .catch((error) => {
        setQuote(null);
        setQuoteError(error.message || "Unable to calculate this quote.");
      });
  }, [
    values.subscriptionPlan,
    values.productId,
    values.variantId,
    values.address,
    values.subscriptionTerm,
    values.serviceFrequency,
    values.bathroomCount,
    values.propertySize,
  ]);

  const handleChange = (name, value) => setValues((current) => ({ ...current, [name]: value }));

  const handleCreate = async () => {
    setIsBusy(true);
    try {
      const body = {
        customer: values.customer,
        address: values.address,
        subscriptionTerm: values.subscriptionTerm,
        serviceFrequency: values.serviceFrequency,
        startDate: values.startDate,
        preferredStartTime: values.preferredStartTime,
      };
      if (values.productId) {
        body.productId = values.productId;
        body.variantId = values.variantId;
      } else {
        body.subscriptionPlan = values.subscriptionPlan;
        if (isBathroom) body.bathroomCount = values.bathroomCount;
        else body.propertySize = values.propertySize;
      }
      await createSubscription(body);
      notify({ severity: "success", message: COMMON.SUCCESS });
      navigate(ROUTES.SUBSCRIPTIONS);
    } catch (err) {
      notify({ severity: "error", message: err.message });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <PageStack>
      {!embedded ? <PageHeader title="New Recurring Service Subscription" subtitle="Configure a recurring service plan, frequency and preferred schedule." /> : null}
      {dependencyError ? (
        <Alert severity="error" action={<Button color="inherit" onClick={loadDependencies}>{COMMON.RETRY}</Button>}>
          Unable to load subscription setup data: {dependencyError.message}
        </Alert>
      ) : null}
      {isLoadingDependencies ? (
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1fr) 360px" }, gap: 2 }}>
          <Skeleton variant="rounded" height={180} />
          <Skeleton variant="rounded" height={180} />
        </Box>
      ) : null}
      {!isLoadingDependencies && !dependencyError && !customers.length ? <Alert severity="warning">No customers configured. Create a customer before creating a subscription.</Alert> : null}
      {!isLoadingDependencies && !dependencyError && !plans.length && !products.length ? <Alert severity="warning">No subscription products configured. Add products and variants in Catalog &amp; configuration.</Alert> : null}
      {!isLoadingDependencies && !dependencyError && (!terms.length || !frequencies.length) ? <Alert severity="warning">Subscription terms or service frequencies are missing from the catalog.</Alert> : null}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1fr) 360px" }, gap: { xs: 2, lg: 3 }, alignItems: "start" }}>
      <WizardCard elevation={1} sx={{ gridColumn: { xs: 1, lg: 1 }, gridRow: 1, order: { xs: 2, lg: 1 }, width: "100%" }}>
        <Typography variant="overline" color="text.secondary">Customer</Typography>
        <TextField
          select
          label={ORDERS.WIZARD.CUSTOMER}
          value={values.customer}
          onChange={(event) => {
            if (event.target.value === NEW_CUSTOMER_OPTION) {
              setIsCustomerFormOpen(true);
              return;
            }
            handleChange("customer", event.target.value);
          }}
        >
          {customers.map((row) => (
            <MenuItem key={row._id} value={row._id}>{row.fullName}</MenuItem>
          ))}
          <MenuItem divider value={NEW_CUSTOMER_OPTION}>+ New customer</MenuItem>
        </TextField>
        <TextField select label={ORDERS.WIZARD.ADDRESS} value={values.address} onChange={(event) => handleChange("address", event.target.value)}>
          {addresses.map((row) => (
            <MenuItem key={row._id} value={row._id}>{row.label} — {row.city}</MenuItem>
          ))}
        </TextField>
        {usesProductCatalog ? (
          <ProductConfigurator
            products={products}
            productId={values.productId}
            variantId={values.variantId}
            bookingType="SUBSCRIPTION"
            onChange={({ productId, variantId }) => {
              if (productId !== values.productId) setProductConfigured(false);
              setValues((current) => ({ ...current, productId, variantId, subscriptionPlan: "" }));
            }}
            onValidityChange={setProductConfigured}
          />
        ) : (
          <>
            <TextField select label={SUBSCRIPTIONS.WIZARD.PLAN} value={values.subscriptionPlan} onChange={(event) => handleChange("subscriptionPlan", event.target.value)}>
              {plans.map((row) => (
                <MenuItem key={row._id} value={row._id}>{row.name}</MenuItem>
              ))}
            </TextField>
            {isBathroom ? (
          <TextField select label={SUBSCRIPTIONS.WIZARD.BATHROOM} value={values.bathroomCount} onChange={(event) => handleChange("bathroomCount", event.target.value)}>
            {bathrooms.map((row) => (
              <MenuItem key={row._id} value={row._id}>{row.name}</MenuItem>
            ))}
          </TextField>
            ) : (
          <TextField select label={SUBSCRIPTIONS.WIZARD.PROPERTY} value={values.propertySize} onChange={(event) => handleChange("propertySize", event.target.value)}>
            {sizes.map((row) => (
              <MenuItem key={row._id} value={row._id}>{row.name}</MenuItem>
            ))}
          </TextField>
            )}
          </>
        )}
        <Typography variant="overline" color="text.secondary" sx={{ mt: 1 }}>Configuration &amp; schedule</Typography>
        <TextField select label={SUBSCRIPTIONS.WIZARD.TERM} value={values.subscriptionTerm} onChange={(event) => handleChange("subscriptionTerm", event.target.value)}>
          {terms.map((row) => (
            <MenuItem key={row._id} value={row._id}>{row.name}</MenuItem>
          ))}
        </TextField>
        <TextField select label={SUBSCRIPTIONS.WIZARD.FREQUENCY} value={values.serviceFrequency} onChange={(event) => handleChange("serviceFrequency", event.target.value)}>
          {frequencies.map((row) => (
            <MenuItem key={row._id} value={row._id}>{row.name}</MenuItem>
          ))}
        </TextField>
        <TextField type="date" label={SUBSCRIPTIONS.WIZARD.START} value={values.startDate} onChange={(event) => handleChange("startDate", event.target.value)} InputLabelProps={{ shrink: true }} />
        <TextField select label={SUBSCRIPTIONS.WIZARD.SLOT} value={values.preferredStartTime} onChange={(event) => handleChange("preferredStartTime", event.target.value)}>
          {slots.map((slot) => (
            <MenuItem key={slot.startTime} value={slot.startTime}>{slot.startTime} – {slot.endTime}</MenuItem>
          ))}
        </TextField>
        {quote ? (
          <SnapshotBox elevation={0}>
            <Typography>{ORDERS.TOTAL}: {formatCurrency(quote.totalAmount)}</Typography>
            <Typography>{ORDERS.CGST}: {formatCurrency(quote.cgstAmount)}</Typography>
          </SnapshotBox>
        ) : null}
        {slotsError ? <Alert severity="error">{slotsError}</Alert> : null}
        {quoteError ? <Alert severity="error">{quoteError}</Alert> : null}
        <FilterRow>
          <Button onClick={() => navigate(ROUTES.SUBSCRIPTIONS)}>{COMMON.CANCEL}</Button>
          <Button variant="contained" disabled={isBusy || !values.customer || !values.address ||
            !(values.productId || values.subscriptionPlan) || !values.subscriptionTerm || !values.serviceFrequency ||
            (values.productId && (!values.variantId || !productConfigured)) || !values.preferredStartTime} onClick={handleCreate}>
            {SUBSCRIPTIONS.WIZARD.SUBMIT}
          </Button>
        </FilterRow>
      </WizardCard>
      <Paper elevation={0} sx={{ p: { xs: 2, md: 2.5 }, border: 1, borderColor: "divider", position: { lg: "sticky" }, top: 16, gridColumn: { xs: 1, lg: 2 }, gridRow: 1, order: { xs: 1, lg: 2 } }}>
        <Typography variant="h3">Booking summary</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{values.customer ? "Recurring service subscription" : "Select a customer and plan to continue."}</Typography>
        {quote ? <Box sx={{ mt: 2 }}><Typography variant="body2">{values.subscriptionPlan ? "Plan selected" : "Product selected"}</Typography><Typography variant="h4" sx={{ mt: 1 }}>{formatCurrency(quote.totalAmount)}</Typography></Box> : null}
      </Paper>
      </Box>
      <CustomerFormDialog
        open={isCustomerFormOpen}
        onClose={() => setIsCustomerFormOpen(false)}
        onSaved={(customer, address) => {
          setCustomers((current) => [customer, ...current]);
          handleChange("customer", customer._id);
          handleChange("address", address._id);
          setAddresses([address]);
          notify({ severity: "success", message: COMMON.SUCCESS });
        }}
      />
    </PageStack>
  );
};

export default SubscriptionBooking;
