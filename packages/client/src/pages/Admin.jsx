import { useState, useEffect, Suspense } from 'react'

import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import { useSelector, useDispatch } from 'react-redux'
import { extendById, addUser, resetPasswordById, deleteUserById } from "../api/userService";
import LoadingButton from '@mui/lab/LoadingButton';
import Stack from '@mui/material/Stack';
import SendIcon from '@mui/icons-material/Send';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import useCheckPassword from '../hooks/useCheckPassword';
import useCheckUsername from '../hooks/useCheckUsername';
import TwmUsername from '../components/TwmUsername';
// import ReactJson from 'react-json-view'
import { useLoaderData, useParams, useNavigate, Await, useOutletContext } from 'react-router-dom';
import TwmPassword from '../components/TwmPassword';
import DeleteUserDialog from '../components/DeleteUserDialog';
import { useI18n } from '../i18n/I18nContext';

function Admin() {
  const { t } = useI18n();
  let user = useLoaderData();
  const { id } = useParams();
  const navigate = useNavigate();
  const [username, usernameError, checkUsername] = useCheckUsername();
  const [quantity, setQuantity] = useState(0);
  const [password, passwordError, checkPassword] = useCheckPassword();
  const [newPassword, setNewPassword] = useState("");
  const [resettingPassword, setResettingPassword] = useState(false);
  const [resetPasswordError, setResetPasswordError] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const extReducer = useSelector((state) => state.extReducer)
  const dispatch = useDispatch();
  const { openAlert } = useOutletContext();

  useEffect(() => {
    setDeleteDialogOpen(false);
    setDeleteError("");
  }, [id]);

  const update = value => {
    return {
      type: "update",
      payload: value
    }
  }
  const loaded = () => ({
    type: "loaded"
  })
  const loading = () => ({
    type: "loading"
  })
  const extendExpiration = async () => {
    try {
      const resp = await user.userPromise;
      const response = await extendById(resp.data.users[0].id, quantity);
      dispatch(update(response.data));
      openAlert(t("admin.renewSuccess", { username: response.data.username, quantity }));
    } catch (error) {
      openAlert(error.response?.data?.error || error.message || t("admin.renewError"));
    } finally {
      dispatch(loaded());
    }
  }
  const add = async () => {
    try {
      const response = await addUser(username, password);
      dispatch(loaded());
      openAlert(t("admin.addSuccess", { username: response.data.username }));
    } catch (e) {
      openAlert(e?.response?.data?.error || e?.message || t("admin.addError"));
      dispatch(loaded());
    }
  }
  const resetPassword = async (event) => {
    event.preventDefault();
    if (!/^[0-9]+$/.test(newPassword)) {
      setResetPasswordError(t("admin.resetPasswordValidation"));
      return;
    }
    setResettingPassword(true);
    setResetPasswordError("");
    try {
      await resetPasswordById(id, newPassword);
      setNewPassword("");
      openAlert(t("admin.resetPasswordSuccess"));
    } catch (error) {
      setResetPasswordError(error.response?.data?.error || t("admin.resetPasswordError"));
    } finally {
      setResettingPassword(false);
    }
  };
  const confirmDeleteUser = async (targetUser) => {
    if (!targetUser) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteUserById(targetUser.id);
      setDeleteDialogOpen(false);
      openAlert(t("deleteUser.success", { username: targetUser.username }));
      navigate("/users", { replace: true });
    } catch (error) {
      setDeleteError(error.response?.data?.error || t("deleteUser.error"));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div style={{
      display: "flex", justifyContent: "center", alignItem: "center", padding: "16px"
    }}>
      <Stack spacing={2}>
        <Suspense fallback={<div>{t("admin.loadingUser")}</div>}>
          <Await resolve={user.userPromise} errorElement={
            <div>{t("admin.loadUserError")}</div>
          }>
            {(data) => {
              const currentUser = data?.data?.users?.[0];
              if (id && !currentUser) {
                return <div>{t("admin.loadUserError")}</div>;
              }
              return (
                <Stack spacing={2} direction="column">
                  <TwmUsername disabled={!!id} defaultValue={currentUser?.username || ""} error={usernameError} onBlur={checkUsername} />
                  {id ? "" : <TwmPassword error={passwordError} onBlur={checkPassword} />}
                  {id && (
                    <>
                      <Stack spacing={1}>
                        <Typography variant="h6">{t("admin.renewTitle")}</Typography>
                        <Divider sx={{ borderStyle: "dashed" }} />
                      </Stack>
                      <TextField
                        onChange={(e) => {
                          setQuantity(e.target.value);
                        }} variant="standard" type="number" defaultValue={0} label={t("admin.monthQuantity")} inputProps={{ min: 0, max: 255, inputMode: 'numeric', pattern: '[0-9]*' }} />
                    </>
                  )}

                  <LoadingButton style={{ marginTop: "24px" }} size="small" onClick={() => {
                    if (!usernameError && !passwordError) {
                      dispatch(loading());
                      id ? extendExpiration() : add();
                    }

                  }} variant="contained" loading={extReducer.loading} endIcon={<SendIcon />}>{id ? t("admin.renew") : t("admin.add")}</LoadingButton>
                  {id && (
                    <Stack component="form" spacing={2} onSubmit={resetPassword}>
                      <Stack spacing={1}>
                        <Typography variant="h6">{t("admin.resetPasswordTitle")}</Typography>
                        <Divider sx={{ borderStyle: "dashed" }} />
                      </Stack>
                      <TextField
                        label={t("admin.newPassword")}
                        type="password"
                        variant="standard"
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(event) => {
                          setNewPassword(event.target.value);
                          setResetPasswordError("");
                        }}
                        error={Boolean(resetPasswordError)}
                        helperText={resetPasswordError || t("admin.numbersOnly")}
                        inputProps={{ inputMode: "numeric" }}
                        disabled={resettingPassword}
                      />
                      <LoadingButton type="submit" variant="contained" loading={resettingPassword}>
                        {t("admin.resetPasswordSubmit")}
                      </LoadingButton>
                    </Stack>
                  )}
                  {id && (
                    <Stack spacing={2}>
                      <Stack spacing={1}>
                        <Typography variant="h6" color="error">{t("deleteUser.sectionTitle")}</Typography>
                        <Divider sx={{ borderStyle: "dashed" }} />
                      </Stack>
                      <Button
                        variant="outlined"
                        color="error"
                        startIcon={<DeleteOutlineIcon />}
                        onClick={() => {
                          setDeleteError("");
                          setDeleteDialogOpen(true);
                        }}
                      >
                        {t("deleteUser.button")}
                      </Button>
                      <DeleteUserDialog
                        open={deleteDialogOpen}
                        username={currentUser.username}
                        deleting={deleting}
                        error={deleteError}
                        onCancel={() => {
                          if (!deleting) {
                            setDeleteDialogOpen(false);
                            setDeleteError("");
                          }
                        }}
                        onConfirm={() => confirmDeleteUser(currentUser)}
                      />
                    </Stack>
                  )}
                  {/* <ReactJson style={{ marginTop: "24px" }} src={extReducer.user} /> */}
                </Stack>)
            }}

          </Await>
        </Suspense>
      </Stack>
    </div >
  )
}
export function Component() {
  return Admin();
}
Component.displayName = "Admin";
