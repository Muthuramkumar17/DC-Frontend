import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useAuth } from "../context/AuthContext.jsx";
import PageHeader from "../components/common/PageHeader.jsx";
import { PageStack } from "../theme/styles/common.styles.js";

const Account = () => {
  const { user, logout } = useAuth();
  return (
    <PageStack>
      <PageHeader title="Account" />
      <Paper sx={{ p: 3, maxWidth: 620 }}>
        <Stack spacing={2}>
          <Typography variant="h3">Profile details</Typography>
          <Typography>
            <strong>Email:</strong> {user?.email || "—"}
          </Typography>
          <Typography>
            <strong>Role:</strong> {user?.roleId?.roleName || "—"}
          </Typography>
          <Button
            variant="contained"
            onClick={logout}
            sx={{ alignSelf: "flex-start" }}
          >
            Sign out
          </Button>
        </Stack>
      </Paper>
    </PageStack>
  );
};

export default Account;
