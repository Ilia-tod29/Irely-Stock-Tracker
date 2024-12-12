import React, { useState } from 'react';
import { IconButton, Modal, Box, Typography, Button, TextField, FormControlLabel, Checkbox } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { Item, LoadFormProps } from '../utils/interfaces';
import { ERROR_MESSAGES } from '../utils/constants';
import { ToastContainer } from 'react-toastify';

const formStyle = { 
    display: 'flex', 
    flexDirection: 'column', 
    gap: 2, 
    maxWidth: 500, 
    margin: 'auto', 
    marginTop: "25%",
    background:"#E5E5E5", 
    padding:"30px",
    borderRadius:"10px",
    '@media (max-width: 500px)': {
      mr: 5,
      ml: 5,
    }
};

const LoadForm: React.FC<LoadFormProps> = ({ currentItem, handler, formName, buttonName }) => {
    const [open, setOpen] = useState(false);
    const [movementCapacity, setMovementCapacity] = useState(buttonName === 'Зареди' ? String(currentItem.warehouseCapacity) : String(currentItem.availableSamples));
    const [resetMaxCapacity, setResetMaxCapacity] = useState(false);
    const [errors, setErrors] = useState({
        movementCapacity: false
    });
    const [submitLoading, setSubmitLoading] = useState(false);

    const handleOpen = () => setOpen(true);
    const handleClose = () => setOpen(false);

    const validateForm = () => {
        const newErrors = {
            movementCapacity: movementCapacity === '',      
        };

        setErrors(newErrors);
        return !Object.values(newErrors).some((error) => error);
    }

    const submit = async () => {
        setSubmitLoading(true);
        const isValid = validateForm();
        if (isValid) {
            await handler(currentItem, parseInt(movementCapacity), resetMaxCapacity, handleClose);
        }
        setSubmitLoading(false);
    }

    return (
        <div>
            <Button 
                variant={buttonName === 'Зареди' ? "contained" : "outlined"} 
                color={buttonName === 'Зареди' ? "primary" : "secondary"}  
                onClick={handleOpen} disabled={buttonName === 'Зареди' ? currentItem.warehouseCapacity <= 0 : currentItem.availableSamples <= 0}>
                    {buttonName}
            </Button>
            <Modal open={open} onClose={handleClose} sx={{maxWidth: 400, margin: 'auto', overflow: 'scroll'}}>
                <Box component="form" sx={formStyle}>
                        <Box sx={{display: 'flex'}}>
                            <Typography variant="h4" component="h1" sx={{ textAlign: 'center', mb: 2 }}>
                                {formName}: {currentItem.name}
                            </Typography>
                            {handleClose ? <IconButton onClick={handleClose} sx={{ color: 'red', alignSelf: 'flex-start' }}>
                                <CloseIcon />
                            </IconButton> : ''}
                        </Box>
                        <TextField
                            label="Наличност на склад"
                            value={movementCapacity}
                            onChange={(event) => {
                                setMovementCapacity(event.target.value)
                                let showError = event!.target!.value === "" ? true : false;
                                setErrors((prev) => ({ ...prev, movementCapacity: showError }));
                            }}
                            required
                            type="number"
                            error={errors.movementCapacity}
                            helperText={errors.movementCapacity ? ERROR_MESSAGES.default : ''}
                            />
                        <FormControlLabel
                            control={
                                <Checkbox
                                checked={resetMaxCapacity}
                                onChange={(e) => setResetMaxCapacity(e.target.checked)}
                                color="primary"
                                />
                            }
                            label="Приравни начало и налична стока"
                            sx={{margin: '0'}}
                        />
                        <Button variant="contained" color="primary" onClick={submit} disabled={submitLoading}>
                            Потвърди
                        </Button>
                    </Box>
            </Modal>
        </div>
    );
};

export default LoadForm;