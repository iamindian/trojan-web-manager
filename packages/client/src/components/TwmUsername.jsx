import TextField from '@mui/material/TextField';
import { useI18n } from '../i18n/I18nContext';
const TwmUsername = (props) => {
    const { t } = useI18n();
    return (<TextField helperText={t("fields.usernameHelper")} {...props} id="standard-username" label={t("fields.username")} variant="standard" /> )
}
export default TwmUsername;