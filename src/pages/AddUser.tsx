import React, { useState } from 'react';
import { Box, Button, TextField, Typography, FormControlLabel, Checkbox, Tooltip, IconButton } from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import { ERROR_MESSAGES } from '../utils/constants';
import { signUp } from '../services/firebaseService';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { formNotificationErrorMessage } from '../utils/utils';

const formStyle = { 
    display: 'flex', 
    flexDirection: 'column', 
    gap: 2, 
    maxWidth: 400, 
    margin: 'auto', 
    mt: 5, 
    background:"#E5E5E5", 
    padding:"30px",
    borderRadius:"10px",
    '@media (max-width: 500px)': {
      mr: 5,
      ml: 5,
    }
};
const AddUser: React.FC = () => {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [repeatPassword, setRepeatPassword] = useState('');
    const [isAdmin, setIsAdmin] = useState(false);
    const [errors, setErrors] = useState({
      username: false,
      email: false,
      password: false,
      repeatPassword: false,
    });
    const [errorMessages, setErrorMessages] = useState({
        usernameErrorMessage: '',
        passwordErrorMessage: '',
        repeatPasswordErrorMessage: '',
        emailErrorMessage: ''
      });
  
    const handleChange = (event: any, errorProp: string, setter: Function) => {
        setter(event!.target!.value);
        let showError = event!.target!.value === "" ? true : false;
        setErrors((prev) => ({ ...prev, [errorProp]: showError }));
        setErrorMessages((prev) => ({...prev, [errorProp + "ErrorMessage"]: showError ? ERROR_MESSAGES.default : ''}));
    }

    function validateEmail(email: string): boolean {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }
  
    const handleClear = () => {
        setUsername('');
        setEmail('');
        setPassword('');
        setRepeatPassword('');
        setErrors({
            username: false,
            email: false,
            password: false,
            repeatPassword: false,
        });
        setErrorMessages({
            usernameErrorMessage: '',
            passwordErrorMessage: '',
            repeatPasswordErrorMessage: '',
            emailErrorMessage: ''
        });
    };
  
    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        const newErrors = {
            username: username === '',
            email: false,
            password: password === '',
            repeatPassword: repeatPassword === '',
        };
        const newErrorMessages = {
            usernameErrorMessage: username === '' ? ERROR_MESSAGES.default : '',
            passwordErrorMessage: password === '' ? ERROR_MESSAGES.default : '',
            repeatPasswordErrorMessage: repeatPassword === '' ? ERROR_MESSAGES.default : '',
            emailErrorMessage: ''
        }

        if (password !== repeatPassword) {
            newErrors.repeatPassword = true;
            newErrorMessages.repeatPasswordErrorMessage = ERROR_MESSAGES.passwordsDoesNotMatch;
        }

        if (password.length < 8) {
            newErrors.password = true;
            newErrorMessages.passwordErrorMessage = ERROR_MESSAGES.invalidPassword;
        }

        if (email !== '' && !validateEmail(email)) {
            newErrors.email = true;
            newErrorMessages.emailErrorMessage = ERROR_MESSAGES.invalidEmail;
        }
        
        setErrors(newErrors);
        setErrorMessages(newErrorMessages);
        const hasErrors = Object.values(newErrors).some((error) => error);
        if (!hasErrors) {
            try {
              await signUp(email, password, username, isAdmin);
              toast.success(`Имейл: ${email} беше успешно регистриран.`, {
                position: "top-center",
              });
              handleClear();
            } catch (error: any) {
              const errorMessage = formNotificationErrorMessage(error);
              toast.error(errorMessage, {
                position: "top-center",
              });
            }
        }
    };
  
    return (
      <Box component="form" onSubmit={handleSubmit} sx={formStyle}>
        <Typography variant="h4" component="h1" sx={{ textAlign: 'center', mb: 2 }}>
          Добавяне на потребител
        </Typography>
        <TextField
          label="Име"
          value={username}
          onChange={(e) => {
              handleChange(e, "username", setUsername);
            }}
          required
          error={errors.username}
          helperText={errorMessages.usernameErrorMessage}
        />
        <TextField
          label="Имейл"
          value={email}
          onChange={(e) => { setEmail(e.target.value); }}
          type="email"
          error={errors.email}
          helperText={errorMessages.emailErrorMessage}
        />
        <TextField
          label="Парола"
          value={password}
          onChange={(e) => {
              handleChange(e, "password", setPassword);
            }}
          required
          type="password"
          error={errors.password}
          helperText={errorMessages.passwordErrorMessage}
        />
        <TextField
          label="Повторете парола"
          value={repeatPassword}
          onChange={(e) => {
              handleChange(e, "repeatPassword", setRepeatPassword);
            }}
          required
          type="password"
          error={errors.repeatPassword}
          helperText={errorMessages.repeatPasswordErrorMessage}
        />
        <Box>
          <FormControlLabel
          control={
              <Checkbox
              checked={isAdmin}
              onChange={(e) => setIsAdmin(e.target.checked)}
              color="default"
              />
          }
          label="Администратор"
          sx={{margin: '0'}}
          />
          <Tooltip title="Отбележете това поле за отметка ако искате новия потребител да има привилегии на Администратор.">
              <IconButton>
              <InfoOutlinedIcon sx={{ color: '#6c757d', width: '20px', height: '20px' }} />
              </IconButton>
          </Tooltip>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Button type="submit" variant="contained" color="primary" onClick={handleSubmit}>
            Потвърди
          </Button>
          <Button type="button" variant="outlined" color="error" onClick={handleClear}>
            Изчисти
          </Button>
        </Box>
        <ToastContainer />
      </Box>
    );
};

export default AddUser;