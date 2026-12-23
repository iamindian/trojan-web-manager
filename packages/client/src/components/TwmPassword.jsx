import TextField from '@mui/material/TextField';
import { useI18n } from '../i18n/I18nContext';
const TwmPassword = (props) => {
    const { t } = useI18n();
    return <TextField helperText={t("fields.passwordHelper")} {...props} id="standard-password" label={t("fields.password")} variant="standard" /> 
}
export default TwmPassword;