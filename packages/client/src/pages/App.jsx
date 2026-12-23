import Typography from '@mui/material/Typography';
import { useSelector, useDispatch } from 'react-redux'
import { useOutletContext } from 'react-router-dom';
import { getExpiration } from "../api/userService";
import LoadingButton from '@mui/lab/LoadingButton';
import Stack from '@mui/material/Stack';
import SendIcon from '@mui/icons-material/Send';
import TwmUsername from '../components/TwmUsername';
import useCheckUsername from '../hooks/useCheckUsername';
import { useI18n } from '../i18n/I18nContext';
function App() {
  const { t } = useI18n();
  const [username, usernameError, checkUsername] = useCheckUsername();
  const { openAlert } = useOutletContext();
  const expReducer = useSelector((state) => state.expReducer)
  const dispatch = useDispatch();
  const update = value => {
    if (value && value.length > 0) {
      return {
        type: "update",
        payload: value[0]
      }
    } else {
      return {
        type: "update",
        payload: { expiration: '--' }
      }
    }

  }
  const loaded = () => ({
    type: "loaded"
  })
  const loading = () => ({
    type: "loading"
  })
  const fetchExpiration = async () => {
    try {
      const response = await getExpiration(username)
      dispatch(update(response.data))
    } catch (error) {
      openAlert(error.response?.data?.error || error.message || t("alerts.queryError"));
    } finally {
      dispatch(loaded());
    }
  }


  return (

    <div style={{
      display: "flex", justifyContent: "center", alignItem: "center", flexWrap: "wrap", padding: "16px"
    }}>
      <Stack spacing={2} direction="column">
        <TwmUsername error={usernameError} onBlur={checkUsername} />
        <LoadingButton style={{ marginTop: "24px" }} size="small" onClick={() => {
          if (!username || usernameError) {
            return;
          }
          dispatch(loading());
          fetchExpiration();
        }} variant="contained" loading={expReducer.loading} endIcon={<SendIcon />}>{t("query.submit")}</LoadingButton>
        <Typography sx={{ fontSize: 18 }} color="text.secondary">
          {t("query.expiration", { days: expReducer.expiration })}
        </Typography>
      </Stack>
    </div >
  )
}
export function Component() {
  return App();
}
Component.displayName = "App";
