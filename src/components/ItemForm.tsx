import React, { useEffect, useState } from 'react';
import { Button, Typography, Box, TextField, IconButton, Tooltip } from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import { Image, Item, ItemFormProps } from '../utils/interfaces';
import ImageSelector from '../components/ImageSelector';
import {  getImages } from '../services/firebaseService';
import { ERROR_MESSAGES, UNKNOWN_IMAGE_URL } from '../utils/constants';
import CloseIcon from '@mui/icons-material/Close';
import { getDefaultItem, showNotification } from '../utils/utils';
import { useCurrency } from '../context/CurrencyContext';

const formStyle = { 
    display: 'flex', 
    flexDirection: 'column', 
    gap: 2, 
    maxWidth: 500, 
    margin: 'auto', 
    mt: 2,
    background:"#E5E5E5", 
    padding:"30px",
    borderRadius:"10px",
    '@media (max-width: 500px)': {
      mr: 5,
      ml: 5,
    }
};

// Rounds to cents and drops trailing zeros, the way a number input shows its value.
const toPriceInput = (amount: number) => String(Math.round(amount * 100) / 100);

const isUnknownImage = (image: Image) => image.url.trim() === UNKNOWN_IMAGE_URL;

// Newest first, but the "Няма снимка" placeholder stays on top however many photos come after it.
const byUnknownThenNewest = (a: Image, b: Image) =>
    Number(isUnknownImage(b)) - Number(isUnknownImage(a)) || b.uploadTime.seconds - a.uploadTime.seconds;

const ItemForm: React.FC<ItemFormProps> = ({ 
    formName,
    defaultItem,
    resetItem = getDefaultItem(),
    submitData,
    handleClose,
}) => {
    const { currency, fromEur, toEur } = useCurrency();
    const [selectedImage, setSelectedImage] = useState<string | null>(defaultItem.image !== '' ? defaultItem.image : null);
    const [itemName, setItemName] = useState(defaultItem.name);
    const [maxCapacity, setMaxCapacity] = useState(String(defaultItem.capacity));
    const [warehouseCapacity, setWarehouseCapacity] = useState(String(defaultItem.warehouseCapacity));
    // The field shows the price in the selected currency; priceEur keeps the exact amount saved.
    // An untouched price is saved unchanged, not rounded to what the field shows.
    const [price, setPrice] = useState(() => toPriceInput(fromEur(defaultItem.price)));
    const [priceEur, setPriceEur] = useState(defaultItem.price);
    const [serialNumber, setSerialNumber] = useState(String(defaultItem.serialNumber));
    const [availableImages, setAvailableImages] = useState<Image[]>([]);
    const [errors, setErrors] = useState({
        image: false,
        itemName: false,
        warehouseCapacity: false,
        price: false,
        serialNumber: false,
    });
    const [errorMessages, setErrorMessages] = useState({
        warehouseCapacityErrorMessage: '',
        priceErrorMessage: '',
    });
    const [saveLoading, setSaveLoading] = useState(false);


    // Loads once. Adding or deleting a photo calls fetchImages itself, so the list needs no polling.
    useEffect(() => {
        fetchImages()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // When the currency changes while the form is open, show the same price in the new currency.
    useEffect(() => {
        setPrice(toPriceInput(fromEur(priceEur)));
        // priceEur is left out on purpose: re-running on every keystroke would reformat what the user types.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currency]);

    const handlePriceChange = (value: string) => {
        setPrice(value);
        setPriceEur(value === '' ? 0 : toEur(parseFloat(value)));
    };

    const fetchImages = async () => {
        const dbImages = await getImages();
        setAvailableImages(dbImages.sort(byUnknownThenNewest));
    }

    // const onDrop = (acceptedFiles: File[]) => {
    //   setFile(acceptedFiles[0]);
    //   setErrors((prev) => ({ ...prev, file: false }));
    // };

    // const { getRootProps, getInputProps } = useDropzone({
    //   onDrop,
    //   accept: {
    //     'image/webp': ['.webp'],
    //   },
    // });

    // const dropZoneStyle = { 
    //   border: '2px dashed #ccc', 
    //   padding: 2, 
    //   textAlign: 'center', 
    //   cursor: 'pointer',
    //   borderColor: errors.file ? 'red' : '#ccc',
    // };

    const handleChange = (event: any, errorProp: string, setter: Function) => {
        setter(event!.target!.value);
        let showError = event!.target!.value === "" ? true : false;
        setErrors((prev) => ({ ...prev, [errorProp]: showError }));
        setErrorMessages((prev) => ({...prev, [errorProp + "ErrorMessage"]: showError ? ERROR_MESSAGES.default : ''}));
    }

    const handleClear = () => {
        setSelectedImage(resetItem.image !== '' ? resetItem.image : null);
        setItemName(resetItem.name);
        setWarehouseCapacity(String(resetItem.warehouseCapacity));
        setPrice(toPriceInput(fromEur(resetItem.price)));
        setPriceEur(resetItem.price);
        setSerialNumber(String(resetItem.serialNumber));
        setErrors({
            image: false,
            itemName: false,
            warehouseCapacity: false,
            price: false,
            serialNumber: false,
        });
        setErrorMessages({
            warehouseCapacityErrorMessage: '',
            priceErrorMessage: '',
        });
    };

    const validateForm = () => {
        const newErrors = {
            image: selectedImage === null,
            itemName: itemName === '',
            warehouseCapacity: warehouseCapacity === '',
            price: price === '',
            serialNumber: serialNumber === '',            
        };
        const newErrorMessages = {
            warehouseCapacityErrorMessage: warehouseCapacity === '' ? ERROR_MESSAGES.default : '',
            priceErrorMessage: price === '' ? ERROR_MESSAGES.default : '',
            serialNumberErrorMessage: serialNumber === '' ? ERROR_MESSAGES.default : '',
        }

        if (parseFloat(warehouseCapacity) < 0) {
            newErrors.warehouseCapacity = true;
            newErrorMessages.warehouseCapacityErrorMessage = ERROR_MESSAGES.invalidNumber;
        }

        if (parseFloat(price) < 0) {
            newErrors.price = true;
            newErrorMessages.priceErrorMessage = ERROR_MESSAGES.invalidNumber;
        }

        setErrors(newErrors);
        setErrorMessages(newErrorMessages);
        if (newErrors.image) {
            showNotification('error', ERROR_MESSAGES.selectAnImage);
        }

        return !Object.values(newErrors).some((error) => error);
    }

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        const isValid = validateForm();
        if (isValid) {
            setSaveLoading(true);
            const newItem: Item = {
                id: '',
                warehouseCapacity: parseFloat(warehouseCapacity),
                capacity: parseFloat(maxCapacity),
                availableSamples: parseFloat(maxCapacity),
                image: selectedImage!,
                name: itemName,
                price: priceEur,
                serialNumber: parseFloat(serialNumber),
            }

            submitData(newItem);
            handleClear();
            setSaveLoading(false);
        }
    };

    return (
        <Box component="form" onSubmit={handleSubmit} sx={formStyle}>
            <Box sx={{display: 'flex'}}>
                <Typography variant="h4" component="h1" sx={{ textAlign: 'center', mb: 2 }}>
                    {formName}
                </Typography>
                {handleClose ? <IconButton onClick={handleClose} sx={{ color: 'red', alignSelf: 'flex-start' }}>
                    <CloseIcon />
                </IconButton> : ''}
            </Box>
            {/* <Box {...getRootProps()} sx={dropZoneStyle}>
            <input {...getInputProps()} />
            {file ? (
            <Typography>{file.name}</Typography>
            ) : (
            <Typography>Drag 'n' drop a file here, or click to select a file</Typography>
            )}
            </Box> */}
            <ImageSelector images={availableImages} formSelectedImage={selectedImage} onSelect={setSelectedImage} fetchImages={fetchImages}></ImageSelector>
            {selectedImage && (
                <Box sx={{ mt: 4, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                    <Typography variant="h6" component="h2">
                        Избрана снимка:
                    </Typography>
                    <img src={selectedImage} alt="Selected" style={{ width: '150px', marginTop: '10px' }} />
                </Box>
            )}
            <TextField
                label="Име на артикул"
                value={itemName}
                onChange={(e) => {
                    handleChange(e, "itemName", setItemName);
                }}
                required
                error={errors.itemName}
                helperText={errors.itemName ? ERROR_MESSAGES.default : ''}
            />
            <Box sx={{display: 'flex', justifyContent: 'space-between'}}>
                <TextField
                    label="Сериен номер"
                    value={serialNumber}
                    onChange={(e) => {
                        handleChange(e, "serialNumber", setSerialNumber);
                    }}
                    required
                    type="number"
                    error={errors.serialNumber}
                    helperText={errors.serialNumber ? ERROR_MESSAGES.default : ''}
                    sx={{width: '90%', '@media (max-width: 500px)': {width: '80%'}}}
                />
                <Tooltip title="Това число ще бъде използвано за подредбата на стоките." sx={{mt: 1}}>
                    <IconButton>
                        <InfoOutlinedIcon sx={{ color: '#6c757d', width: '20px', height: '20px' }} />
                    </IconButton>
                </Tooltip>
            </Box>
            <TextField
                label="Наличност на склад"
                value={warehouseCapacity}
                onChange={(e) => {
                    handleChange(e, "warehouseCapacity", setWarehouseCapacity);
                }}
                required
                type="number"
                error={errors.warehouseCapacity}
                helperText={errorMessages.warehouseCapacityErrorMessage}
            />
            <TextField
                label={`Цена (${currency === 'EUR' ? '€' : 'лв.'})`}
                value={price}
                onChange={(e) => {
                    handleChange(e, "price", handlePriceChange);
                }}
                required
                type="number"
                error={errors.price}
                helperText={errorMessages.priceErrorMessage}
            />
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Button type="button" variant="outlined" color="error" onClick={handleClear}>
                    Изчисти
                </Button>
                <Button type="submit" variant="contained" color="primary" onClick={handleSubmit} disabled={saveLoading}>
                    Потвърди
                </Button>
            </Box>
        </Box>
    );
};
  
export default ItemForm;