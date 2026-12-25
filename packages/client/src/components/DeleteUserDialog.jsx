import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@mui/material";
import LoadingButton from "@mui/lab/LoadingButton";
import { useI18n } from "../i18n/I18nContext";

// Runtime prop validation is not used for internal components.
// eslint-disable-next-line react/prop-types
function DeleteUserDialog({ open, username, deleting, error, onCancel, onConfirm }) {
  const { t } = useI18n();

  return (
    <Dialog
      open={open}
      onClose={deleting ? undefined : onCancel}
      aria-labelledby="delete-user-dialog-title"
      aria-describedby="delete-user-dialog-description"
    >
      <DialogTitle id="delete-user-dialog-title">
        {t("deleteUser.dialogTitle")}
      </DialogTitle>
      <DialogContent>
        <DialogContentText id="delete-user-dialog-description">
          {t("deleteUser.dialogDescription", { username: username || "" })}
        </DialogContentText>
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel} disabled={deleting}>
          {t("deleteUser.cancel")}
        </Button>
        <LoadingButton
          color="error"
          variant="contained"
          loading={deleting}
          onClick={onConfirm}
        >
          {t("deleteUser.confirm")}
        </LoadingButton>
      </DialogActions>
    </Dialog>
  );
}

export default DeleteUserDialog;
