/**
 * @file Subscriptions.jsx
 * @description Subscription list, visit progress drawer, and cancel.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import LinearProgress from "@mui/material/LinearProgress";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import { COMMON, CONFIRM, ORDERS, SUBSCRIPTIONS, VISITS } from "../../constants/Content.js";
import { cancelSubscription, confirmSubscriptionDraft, getAvailableSlots, getSubscription, listSubscriptions } from "../../services/api.js";
import { useApi } from "../../hooks/useApi.js";
import { useDebounce } from "../../hooks/useDebounce.js";
import { usePermission } from "../../hooks/usePermission.js";
import { PERMISSION_MODULE } from "../../constants/permissions.js";
import { useNotifier } from "../../context/NotifierContext.jsx";
import { formatCurrency, humanize, todayIstDate } from "../../utils/format.js";
import PageHeader from "../common/PageHeader.jsx";
import DataTable from "../common/DataTable.jsx";
import EmptyState from "../common/EmptyState.jsx";
import ConfirmDialog from "../common/ConfirmDialog.jsx";
import StatusChip from "../common/StatusChip.jsx";
import { ErrorBanner, FilterBar, GrowBox, PageStack } from "../../theme/styles/common.styles.js";
import { DrawerPaper, SideDrawer, SnapshotBox } from "../../theme/styles/feature.styles.js";
import SubscriptionCalendar from "./SubscriptionCalendar.jsx";

/** Retryable error strip. */
const ErrorPanel = ({ error, onRetry }) => (
  <ErrorBanner elevation={0}>
    <Typography color="error">{error?.message}</Typography>
    <Button onClick={onRetry}>{COMMON.RETRY}</Button>
  </ErrorBanner>
);

/** Subscription list and detail. */
export const Subscriptions = () => {
  const navigate = useNavigate();
  const { canCreate, canUpdate } = usePermission();
  const canCreateSubscription = canCreate(PERMISSION_MODULE.SUBSCRIPTIONS);
  const canUpdateSubscription = canUpdate(PERMISSION_MODULE.SUBSCRIPTIONS);
  const canWrite = canUpdateSubscription;
  const { notify } = useNotifier();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState("");
  const [detail, setDetail] = useState(null);
  const [cancelRow, setCancelRow] = useState(null);
  const [reason, setReason] = useState("");
  const [view, setView] = useState("list");
  const [confirmValues, setConfirmValues] = useState({ date: todayIstDate(), startTime: "" });
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState(null);
  const debounced = useDebounce(search);
  useEffect(() => setPage(1), [debounced]);
  const { data, meta, isLoading, error, reload } = useApi(
    () => listSubscriptions({ page, limit, search: debounced }),
    [page, limit, debounced]
  );

  const handleOpen = async (row) => {
    const result = await getSubscription(row._id);
    setDetail(result.data);
    setConfirmValues({ date: todayIstDate(), startTime: "" });
  };

  useEffect(() => {
    const subscription = detail?.subscription;
    if (subscription?.status !== "DRAFT" || !confirmValues.date) {
      setSlots([]);
      setSlotsError(null);
      setSlotsLoading(false);
      return undefined;
    }
    let active = true;
    const productId = subscription.productId?._id || subscription.productId;
    const planId = subscription.subscriptionPlan?._id || subscription.subscriptionPlan;
    setSlots([]);
    setSlotsError(null);
    setSlotsLoading(true);
    getAvailableSlots({
      date: confirmValues.date,
      productId: productId || undefined,
      subscriptionPlanId: productId ? undefined : planId || undefined,
      addressId: subscription.address?._id || subscription.address,
      bathroomCountId: subscription.bathroomCount?._id || subscription.bathroomCount,
      propertySizeId: subscription.propertySize?._id || subscription.propertySize,
      visitType: (subscription.productId?.requiresSiteVisit || subscription.subscriptionPlan?.requiresSiteVisit)
        ? "SITE_VISIT"
        : "SERVICE",
    }).then((result) => {
      if (active) setSlots((result.data || []).filter((slot) => slot.available));
    }).catch((requestError) => {
      if (active) setSlotsError(requestError);
    }).finally(() => {
      if (active) setSlotsLoading(false);
    });
    return () => { active = false; };
  }, [detail?.subscription, confirmValues.date]);

  const handleConfirmDraft = async () => {
    try {
      await confirmSubscriptionDraft(detail.subscription._id, {
        startDate: confirmValues.date,
        preferredStartTime: confirmValues.startTime,
      });
      notify({ severity: "success", message: "Subscription scheduled." });
      await handleOpen({ _id: detail.subscription._id });
      reload();
    } catch (requestError) {
      notify({ severity: "error", message: requestError.message });
    }
  };

  const handleCancel = async () => {
    try {
      await cancelSubscription(cancelRow._id, { cancelReason: reason });
      notify({ severity: "success", message: COMMON.SUCCESS });
      setCancelRow(null);
      setDetail(null);
      reload();
    } catch (err) {
      notify({ severity: "error", message: err.message });
    }
  };

  const visits = detail?.visits || [];
  const serviceVisits = visits.filter((visit) => visit.visitType === "SERVICE");
  const done = serviceVisits.filter((visit) => visit.status === "COMPLETED").length;
  const progress = serviceVisits.length ? Math.round((done / serviceVisits.length) * 100) : 0;

  return (
    <PageStack>
      <PageHeader
        title={SUBSCRIPTIONS.TITLE}
        actions={
          canCreateSubscription ? (
            <Button variant="contained" onClick={() => navigate("/subscriptions/new")}>
              {SUBSCRIPTIONS.NEW}
            </Button>
          ) : null
        }
      />
      <Tabs value={view} onChange={(_, value) => setView(value)}><Tab value="list" label="Subscriptions list" /><Tab value="calendar" label="Calendar" /></Tabs>
      {view === "calendar" ? <SubscriptionCalendar /> : null}
      {view === "list" ? <>
      <FilterBar>
        <GrowBox>
          <TextField label={SUBSCRIPTIONS.SEARCH} value={search} onChange={(event) => setSearch(event.target.value)} />
        </GrowBox>
      </FilterBar>
      {error ? <ErrorPanel error={error} onRetry={reload} /> : null}
      {!isLoading && !error && !(data || []).length ? <EmptyState message={SUBSCRIPTIONS.EMPTY} /> : null}
      {(isLoading || (data || []).length > 0) ? (
        <DataTable
          columns={SUBSCRIPTIONS.COLUMNS}
          rows={data || []}
          loading={isLoading}
          meta={meta}
          onPageChange={(nextPage, nextLimit) => {
            setPage(nextPage);
            setLimit(nextLimit);
          }}
          onRowClick={handleOpen}
          canWrite={canWrite}
          actions={[
            { id: "open", label: "View", onClick: handleOpen },
            {
              id: "cancel",
              label: SUBSCRIPTIONS.CANCEL,
              require: "write",
              onClick: setCancelRow,
              hidden: (row) => !canUpdateSubscription || row.status === "CANCELLED" || row.isCompleted,
            },
          ]}
        />
      ) : null}
      </> : null}

      <SideDrawer anchor="right" open={Boolean(detail)} onClose={() => setDetail(null)}>
        {detail ? (
          <DrawerPaper>
            <Typography variant="h2">{detail.subscription.subscriptionNumber}</Typography>
            <StatusChip code={detail.subscription.status} />
            <SnapshotBox elevation={0}>
              <Typography>{ORDERS.TOTAL}: {formatCurrency(detail.subscription.totalAmount)}</Typography>
            </SnapshotBox>
            <Typography variant="body2">{progress}%</Typography>
            <LinearProgress variant="determinate" value={progress} />
            {canWrite && detail.subscription.status === "DRAFT" ? (
              <>
                <TextField
                  type="date"
                  label="First visit date"
                  value={confirmValues.date}
                  onChange={(event) => setConfirmValues({ date: event.target.value, startTime: "" })}
                  InputLabelProps={{ shrink: true }}
                />
                <TextField
                  select
                  label="Start time"
                  value={confirmValues.startTime}
                  onChange={(event) => setConfirmValues((current) => ({ ...current, startTime: event.target.value }))}
                  disabled={slotsLoading || !slots.length}
                  error={Boolean(slotsError)}
                  helperText={slotsError?.message || undefined}
                >
                  <MenuItem value="" disabled>
                    {slotsError ? "Unable to load times" : slots.length ? "Select a time" : "No available times"}
                  </MenuItem>
                  {slots.map((slot) => <MenuItem key={slot.startTime} value={slot.startTime}>{slot.startTime} – {slot.endTime}</MenuItem>)}
                </TextField>
                <Button variant="contained" onClick={handleConfirmDraft} disabled={!confirmValues.startTime || slotsLoading}>
                  Schedule subscription
                </Button>
              </>
            ) : null}
            {visits.map((visit) => (
              <Typography key={visit._id} variant="body2">
                #{visit.sequenceNo} {humanize(visit.visitType)} · {humanize(visit.status)}
                {visit.isAllocated === false ? ` · ${VISITS.UNALLOCATED}` : ""}
              </Typography>
            ))}
          </DrawerPaper>
        ) : null}
      </SideDrawer>

      <ConfirmDialog
        open={Boolean(cancelRow)}
        title={CONFIRM.CANCEL_TITLE}
        body={CONFIRM.CANCEL_BODY}
        onClose={() => setCancelRow(null)}
        onConfirm={handleCancel}
      >
        <TextField label={VISITS.REASON} value={reason} onChange={(event) => setReason(event.target.value)} />
      </ConfirmDialog>
    </PageStack>
  );
};

export default Subscriptions;
