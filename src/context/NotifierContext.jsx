/**
 * @file NotifierContext.jsx
 * @description Global success/error snackbar.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import IconButton from "@mui/material/IconButton";
import { alpha } from "@mui/material/styles";
import { AnimatePresence, motion } from "framer-motion";
import CloseRounded from "@mui/icons-material/CloseRounded";
import { setNotifyHandler } from "../services/api.js";

const NotifierContext = createContext(null);

/** Provides notify({ severity, message }) to the tree. */
export const NotifierProvider = ({ children }) => {
  const [toast, setToast] = useState(null);

  const notify = useCallback((payload, severity = "info") => {
    if (typeof payload === "string") {
      setToast({ id: Date.now(), message: payload, severity: severity || "info" });
    } else if (payload && typeof payload === "object") {
      setToast({ id: Date.now(), severity: "info", ...payload });
    }
  }, []);

  const handleClose = () => setToast(null);

  useEffect(() => {
    if (!toast) return undefined;
    const timeoutId = window.setTimeout(handleClose, 3200);
    return () => window.clearTimeout(timeoutId);
  }, [toast]);

  useEffect(() => {
    setNotifyHandler(notify);
    return () => setNotifyHandler(null);
  }, [notify]);

  const value = useMemo(() => {
    const fn = (payload, severity) => notify(payload, severity);
    fn.notify = notify;
    return fn;
  }, [notify]);

  return (
    <NotifierContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        style={{
          position: "fixed",
          top: "max(24px, env(safe-area-inset-top))",
          left: 0,
          right: 0,
          zIndex: 1500,
          pointerEvents: "none",
          display: "flex",
          justifyContent: "flex-end",
          width: "100%",
          boxSizing: "border-box",
          padding: "0 16px",
        }}
      >
        <AnimatePresence mode="wait">
          {toast ? (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 22 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 18 }}
              transition={{
                duration: 0.26,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{
                display: "inline-flex",
                width: "fit-content",
                maxWidth: "100%",
                pointerEvents: "auto",
              }}
            >
              <Alert
                severity={toast.severity || "info"}
                variant="standard"
                action={
                  <IconButton
                    aria-label="Close notification"
                    onClick={handleClose}
                    size="small"
                    sx={{
                      color: "text.secondary",
                      p: 0.35,
                      mt: 0.1,
                      "&:hover": { bgcolor: "action.hover", color: "text.primary" },
                    }}
                  >
                    <CloseRounded sx={{ fontSize: 17 }} />
                  </IconButton>
                }
                sx={{
                  display: "flex",
                  width: "fit-content",
                  minWidth: { xs: 220, sm: 240 },
                  maxWidth: "min(440px, calc(100vw - 32px))",
                  boxSizing: "border-box",
                  border: 0,
                  borderLeft: (theme) => `3px solid ${theme.palette[toast.severity || "info"]?.main || theme.palette.primary.main}`,
                  borderRadius: "7px",
                  boxShadow: "none",
                  bgcolor: (theme) => alpha(theme.palette[toast.severity || "info"]?.main || theme.palette.primary.main, 0.1),
                  color: "text.primary",
                  px: 1.25,
                  py: 0.5,
                  alignItems: "center",
                  "& .MuiAlert-icon": {
                    py: 0.25,
                    color: (theme) => theme.palette[toast.severity || "info"]?.main || theme.palette.primary.main,
                  },
                  "& .MuiAlert-message": {
                    py: 0.5,
                    fontWeight: 600,
                    lineHeight: 1.35,
                    flex: "0 1 auto",
                    minWidth: 0,
                    whiteSpace: "normal",
                    overflowWrap: "anywhere",
                  },
                  "& .MuiAlert-action": { py: 0, mr: 0, ml: 1.25, flexShrink: 0 },
                }}
              >
                {toast.message}
              </Alert>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </NotifierContext.Provider>
  );
};

/** Reads the notifier. */
export const useNotifier = () => {
  const ctx = useContext(NotifierContext);
  if (!ctx) throw new Error("useNotifier must be used within NotifierProvider");
  return ctx;
};

export default NotifierProvider;
