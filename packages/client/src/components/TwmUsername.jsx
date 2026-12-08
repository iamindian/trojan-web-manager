import TextField from '@mui/material/TextField';
const TwmUsername = (props) => {
    const userErrorMessage = "a-z,A-Z,0-9,@,_,.";
    return (<TextField helperText={userErrorMessage} {...props} id="standard-username" label="Username" variant="standard" /> )
}
export default TwmUsername;