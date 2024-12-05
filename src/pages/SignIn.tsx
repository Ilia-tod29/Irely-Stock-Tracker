import React, { useState } from 'react';
import { Box, Button, TextField, Typography, } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { ERROR_MESSAGES } from '../utils/constants';
import { signIn } from '../services/firebaseService';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { DefaultProps } from '../utils/interfaces'; 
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
    borderRadius:"10px"
};
const SignIn: React.FC<DefaultProps> = ({ user, setUser }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState({
      email: false,
      password: false,
    });
    const [errorMessages, setErrorMessages] = useState({
      emailErrorMessage: '',
      passwordErrorMessage: '',
    });

    const navigate = useNavigate();
  
    const handleChange = (event: any, errorProp: string, setter: Function) => {
      setter(event!.target!.value);
      let showError = event!.target!.value === "" ? true : false;
      setErrors((prev) => ({ ...prev, [errorProp]: showError }));
      setErrorMessages((prev) => ({...prev, [errorProp + "ErrorMessage"]: showError ? ERROR_MESSAGES.default : ''}));
    }
  
    const handleClear = () => {
      setEmail('');
      setPassword('');
      setErrors({
          email: false,
          password: false,
      });
      setErrorMessages({
          emailErrorMessage: '',
          passwordErrorMessage: '',
      });
    };
  
    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        const newErrors = {
          email: email === '',
          password: password === '',
        };
        const newErrorMessages = {
          passwordErrorMessage: password === '' ? ERROR_MESSAGES.default : '',
          emailErrorMessage: email === '' ? ERROR_MESSAGES.default : '',
        }

        setErrors(newErrors);
        setErrorMessages(newErrorMessages);
        const hasErrors = Object.values(newErrors).some((error) => error);
        if (!hasErrors) {
          try {
            const defaultProps = await signIn(email, password)
            setUser(defaultProps.user);
            navigate('/');
          } catch (error) {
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
          Влез в акаунт
        </Typography>
        <TextField
          label="Имейл"
          value={email}
          onChange={(e) => {
            handleChange(e, "email", setEmail);
          }}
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
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Button type="submit" variant="contained" color="primary" onClick={handleSubmit}>
            Влез
          </Button>
          <Button type="button" variant="outlined" color="error" onClick={handleClear}>
            Изчисти
          </Button>
        </Box>
        <ToastContainer />
      </Box>
    );
};

export default SignIn;