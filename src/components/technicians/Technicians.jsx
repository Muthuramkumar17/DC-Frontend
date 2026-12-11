/**
 * @file Technicians.jsx
 * @description Technician CRUD, availability toggle, and skill matrix.
 */
import { useEffect, useState } from "react";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";
import Skeleton from "@mui/material/Skeleton";
import { COMMON, CONFIRM, TECHNICIANS } from "../../constants/Content.js";
import {
  createTechnician,
  getTechnicianSkills,
  getMyTechnician,
  listTechnicians,
  putTechnicianSkills,
  removeTechnician,
  setTechnicianAvailability,
  updateTechnician,
} from "../../services/api.js";
import { useApi } from "../../hooks/useApi.js";
import { useDebounce } from "../../hooks/useDebounce.js";
import { usePermission } from "../../hooks/usePermission.js";
import { PERMISSION_MODULE } from "../../constants/permissions.js";
import { useNotifier } from "../../context/NotifierContext.jsx";
import PageHeader from "../common/PageHeader.jsx";
import DataTable from "../common/DataTable.jsx";
import FormDialog from "../common/FormDialog.jsx";
import ConfirmDialog from "../common/ConfirmDialog.jsx";
import EmptyState from "../common/EmptyState.jsx";
import { ErrorBanner, FilterBar, FormStack, GrowBox, PageStack } from "../../theme/styles/common.styles.js";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";

/** Retryable error strip. */
const ErrorPanel = ({ error, onRetry }) => (
  <ErrorBanner elevation={0}>
    <Typography color="error">{error?.message}</Typography>
    <Button onClick={onRetry}>{COMMON.RETRY}</Button>
  </ErrorBanner>
);

const WEEK_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const emptyWorkingHours = () => WEEK_DAYS.map((_, dayOfWeek) => ({
  dayOfWeek,
  enabled: false,
  startTime: "09:00",
  endTime: "18:00",
}));

const ScheduleDialog = ({ technician, onClose, onSave, busy }) => {
  const [serviceAreas, setServiceAreas] = useState("");
  const [dailyCapacity, setDailyCapacity] = useState(8);
  const [useCustomHours, setUseCustomHours] = useState(false);
  const [workingHours, setWorkingHours] = useState(emptyWorkingHours);

  useEffect(() => {
    if (!technician) return;
    setServiceAreas((technician.serviceAreas || []).join(", "));
    setDailyCapacity(technician.dailyCapacity || 8);
    setUseCustomHours(Boolean(technician.workingHours?.length));
    const savedHours = new Map((technician.workingHours || []).map((window) => [window.dayOfWeek, window]));
    setWorkingHours(emptyWorkingHours().map((day) => ({
      ...day,
      enabled: savedHours.has(day.dayOfWeek),
      startTime: savedHours.get(day.dayOfWeek)?.startTime || day.startTime,
      endTime: savedHours.get(day.dayOfWeek)?.endTime || day.endTime,
    })));
  }, [technician]);

  const save = () => onSave({
    serviceAreas: serviceAreas.split(",").map((area) => area.trim()).filter(Boolean),
    dailyCapacity: Number(dailyCapacity),
    workingHours: useCustomHours
      ? workingHours.filter((day) => day.enabled).map(({ dayOfWeek, startTime, endTime }) => ({ dayOfWeek, startTime, endTime }))
      : [],
  });
  const invalidHours = useCustomHours && (
    !workingHours.some((day) => day.enabled) ||
    workingHours.some((day) => day.enabled && day.startTime >= day.endTime)
  );

  return (
    <Dialog open={Boolean(technician)} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>Availability · {technician?.name}</DialogTitle>
      <DialogContent>
        <FormStack>
          <TextField
            label="Service areas"
            value={serviceAreas}
            onChange={(event) => setServiceAreas(event.target.value)}
            helperText="Comma-separated; leave empty to allow all areas."
          />
          <TextField
            type="number"
            label="Daily visit capacity"
            value={dailyCapacity}
            onChange={(event) => setDailyCapacity(event.target.value)}
            inputProps={{ min: 1, step: 1 }}
          />
          <FormControlLabel
            control={<Switch checked={useCustomHours} onChange={(event) => setUseCustomHours(event.target.checked)} />}
            label="Use custom weekly working hours"
          />
          {useCustomHours ? workingHours.map((day) => (
            <Box key={day.dayOfWeek} sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1.2fr 1fr 1fr" }, gap: 1, alignItems: "center" }}>
              <FormControlLabel
                control={<Switch checked={day.enabled} onChange={(event) => setWorkingHours((current) => current.map((item) => item.dayOfWeek === day.dayOfWeek ? { ...item, enabled: event.target.checked } : item))} />}
                label={WEEK_DAYS[day.dayOfWeek]}
              />
              <TextField
                type="time"
                label="Starts"
                value={day.startTime}
                disabled={!day.enabled}
                onChange={(event) => setWorkingHours((current) => current.map((item) => item.dayOfWeek === day.dayOfWeek ? { ...item, startTime: event.target.value } : item))}
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                type="time"
                label="Ends"
                value={day.endTime}
                disabled={!day.enabled}
                onChange={(event) => setWorkingHours((current) => current.map((item) => item.dayOfWeek === day.dayOfWeek ? { ...item, endTime: event.target.value } : item))}
                InputLabelProps={{ shrink: true }}
              />
            </Box>
          )) : null}
          {invalidHours ? <Typography variant="caption" color="error">Enable at least one day and make each end time later than its start time.</Typography> : null}
        </FormStack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>{COMMON.CANCEL}</Button>
        <Button variant="contained" onClick={save} disabled={busy || invalidHours || !Number.isInteger(Number(dailyCapacity)) || Number(dailyCapacity) < 1}>
          {COMMON.SAVE}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

/** Skill true/false matrix dialog. */
const SkillsDialog = ({ technician, onClose, onSaved }) => {
  const [rows, setRows] = useState([]);
  const [isBusy, setIsBusy] = useState(false);

  useApi(async () => {
    if (!technician) return { data: [] };
    const result = await getTechnicianSkills(technician._id);
    setRows(result.data || []);
    return result;
  }, [technician]);

  const handleSave = async () => {
    setIsBusy(true);
    await putTechnicianSkills(
      technician._id,
      rows.map((row) => ({ skill: row.skill, isSkilled: row.isSkilled }))
    );
    onSaved();
    setIsBusy(false);
  };

  return (
    <Dialog open={Boolean(technician)} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{TECHNICIANS.SKILLS}</DialogTitle>
      <DialogContent>
        <FormStack>
          {rows.map((row) => (
            <FormControlLabel
              key={row.skill}
              control={
                <Switch
                  checked={Boolean(row.isSkilled)}
                  onChange={(event) =>
                    setRows((current) =>
                      current.map((item) =>
                        item.skill === row.skill ? { ...item, isSkilled: event.target.checked } : item
                      )
                    )
                  }
                />
              }
              label={row.name}
            />
          ))}
        </FormStack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{COMMON.CANCEL}</Button>
        <Button variant="contained" onClick={handleSave} disabled={isBusy}>
          {COMMON.SAVE}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

/** Technician directory. */
export const Technicians = () => {
  const { canWrite: canWritePermission, canDelete: canDeletePermission, canCreate, canUpdate } = usePermission();
  const canWrite = canWritePermission(PERMISSION_MODULE.TECHNICIANS);
  const canCreateTechnicians = canCreate(PERMISSION_MODULE.TECHNICIANS);
  const canUpdateTechnicians = canUpdate(PERMISSION_MODULE.TECHNICIANS);
  const canDelete = canDeletePermission(PERMISSION_MODULE.TECHNICIANS);
  const { notify } = useNotifier();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState(null);
  const [removeRow, setRemoveRow] = useState(null);
  const [skillsFor, setSkillsFor] = useState(null);
  const [scheduleFor, setScheduleFor] = useState(null);
  const [scheduleBusy, setScheduleBusy] = useState(false);
  const debounced = useDebounce(search);
  const { data, meta, isLoading, error, reload } = useApi(
    () => listTechnicians({ page, limit, search: debounced }),
    [page, limit, debounced]
  );

  const handleSave = async (body) => {
    const result = editor?._id ? await updateTechnician(editor._id, body) : await createTechnician(body);
    notify({ severity: "success", message: COMMON.SUCCESS });
    setEditor(null);
    if (!editor?._id && result?.data?._id) setSkillsFor(result.data);
    reload();
  };

  const handleScheduleSave = async (body) => {
    setScheduleBusy(true);
    try {
      await updateTechnician(scheduleFor._id, body);
      notify({ severity: "success", message: COMMON.SUCCESS });
      setScheduleFor(null);
      reload();
    } catch (requestError) {
      notify({ severity: "error", message: requestError.message });
    } finally {
      setScheduleBusy(false);
    }
  };

  return (
    <PageStack>
      <PageHeader
        title={TECHNICIANS.TITLE}
        actions={
          canCreateTechnicians ? (
            <Button variant="contained" onClick={() => setEditor({})}>
              {TECHNICIANS.NEW}
            </Button>
          ) : null
        }
      />
      <FilterBar>
        <GrowBox>
          <TextField label={COMMON.SEARCH} value={search} onChange={(event) => setSearch(event.target.value)} />
        </GrowBox>
      </FilterBar>
      {error ? <ErrorPanel error={error} onRetry={reload} /> : null}
      {!isLoading && !(data || []).length ? <EmptyState message={TECHNICIANS.EMPTY} /> : null}
      {(isLoading || (data || []).length > 0) ? (
        <DataTable
          columns={TECHNICIANS.COLUMNS}
          rows={data || []}
          loading={isLoading}
          meta={meta}
          onPageChange={(next, nextLimit) => {
            setPage(next);
            setLimit(nextLimit);
          }}
          canWrite={canWrite}
          canDelete={canDelete}
          actions={[
            { id: "edit", label: COMMON.EDIT, require: "write", onClick: setEditor, hidden: () => !canUpdateTechnicians },
            { id: "skills", label: TECHNICIANS.SKILLS, require: "write", onClick: setSkillsFor, hidden: () => !canUpdateTechnicians },
            { id: "remove", label: COMMON.DELETE, require: "delete", onClick: setRemoveRow },
          ]}
        />
      ) : null}
      <FormDialog
        open={Boolean(editor)}
        title={editor?._id ? COMMON.EDIT : TECHNICIANS.NEW}
        fields={TECHNICIANS.FIELDS}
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
          await removeTechnician(removeRow._id);
          notify({ severity: "success", message: COMMON.DELETED });
          setRemoveRow(null);
          reload();
        }}
      />
      <SkillsDialog
        technician={skillsFor}
        onClose={() => setSkillsFor(null)}
        onSaved={() => {
          notify({ severity: "success", message: COMMON.SUCCESS });
          setSkillsFor(null);
        }}
      />
      <ScheduleDialog
        technician={scheduleFor}
        busy={scheduleBusy}
        onClose={() => setScheduleFor(null)}
        onSave={handleScheduleSave}
      />
    </PageStack>
  );
};

/** Technician self-service availability screen; the backend resolves the profile from the session. */
export const TechnicianAvailability = () => {
  const { canWrite: canWritePermission } = usePermission();
  const canWrite = canWritePermission(PERMISSION_MODULE.TECHNICIANS);
  const { notify } = useNotifier();
  const query = useApi(() => getMyTechnician(), []);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const save = async (isAvailable) => {
    if (!query.data?._id || busy) return;
    setBusy(true);
    setMessage("");
    try {
      await setTechnicianAvailability(query.data._id, isAvailable);
      notify({ severity: "success", message: "Availability updated." });
      setMessage("Availability updated.");
      query.reload();
    } catch (error) {
      setMessage(error.message || "Unable to update availability.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageStack>
      <PageHeader title="Availability" />
      {query.error ? <ErrorPanel error={query.error} onRetry={query.reload} /> : null}
      {query.isLoading ? (
        <Box sx={{ p: { xs: 2, sm: 3 }, border: 1, borderColor: "divider", bgcolor: "background.paper" }}>
          <Skeleton variant="text" width="36%" height={40} />
          <Skeleton variant="text" width="64%" />
          <Skeleton variant="rounded" width={140} height={36} sx={{ mt: 2 }} />
        </Box>
      ) : null}
      {!query.isLoading && query.data ? (
        <Box sx={{ p: { xs: 2, sm: 3 }, border: 1, borderColor: "divider", bgcolor: "background.paper" }}>
          <Typography variant="h3">{query.data.name}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Set whether you can receive new assigned visits.</Typography>
          <FormControlLabel
            sx={{ mt: 2 }}
            control={<Switch checked={Boolean(query.data.isAvailable)} disabled={!canWrite || busy} onChange={(event) => save(event.target.checked)} inputProps={{ "aria-label": "Technician availability" }} />}
            label={query.data.isAvailable ? "Available" : "Not available"}
          />
          {message ? <Typography role="status" aria-live="polite" color="text.secondary">{message}</Typography> : null}
        </Box>
      ) : null}
    </PageStack>
  );
};

export default Technicians;
