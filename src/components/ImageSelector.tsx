import React, { useEffect, useRef, useState } from 'react';
import { Modal, Box, ImageList, ImageListItem, Button, Typography, useMediaQuery, useTheme, TextField, CircularProgress } from '@mui/material';
import AddAPhotoIcon from '@mui/icons-material/AddAPhoto';
import { Image, ImageSelectorProps } from '../utils/interfaces';
import { addImage, deleteImage, getItemsUsingImage } from '../services/firebaseService';
import { deleteProductPhoto, isRepoPhoto, uploadProductPhoto } from '../services/productPhotoService';
import { ERROR_MESSAGES_NOTIFICATIONS } from '../utils/constants';
import { Timestamp } from 'firebase/firestore';
import { formNotificationErrorMessage, showNotification } from '../utils/utils';

// Firestore errors carry a code that formNotificationErrorMessage translates; the photo service's errors are already in Bulgarian.
const errorMessage = (error: any) => typeof error?.code === 'string'
  ? formNotificationErrorMessage(error)
  : error?.message || ERROR_MESSAGES_NOTIFICATIONS.default;

const formStyle = { 
  display: 'flex', 
  flexDirection: 'column', 
  gap: 2, 
  maxWidth: 600, 
  margin: 'auto', 
  mt: 2,
  background:"#E5E5E5", 
  padding:"30px",
  borderRadius:"10px",
  overflow: 'scroll',
    '@media (max-width: 500px)': {
    mb: 5,
    mr:2,
    ml:2,
  }
};
  
  const ImageSelector: React.FC<ImageSelectorProps> = ({ images, formSelectedImage, onSelect, fetchImages }) => {
    const [selectedImage, setSelectedImage] = useState<Image | null>(null);
    const [open, setOpen] = useState(false);
    const [newImage, setNewImage] = useState<Image | null>(null);
    const [actualImages, setActualImages] = useState<string[]>(images.map(image => image.url));
    const [busy, setBusy] = useState<'upload' | 'delete' | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
      setActualImages(images.map(image => image.url));
    }, [images]);

  
    const theme = useTheme();
    const isSmallScreen = useMediaQuery(theme.breakpoints.down('sm'));
    const isMediumScreen = useMediaQuery(theme.breakpoints.between('sm', 'md'));
  
    const handleOpen = () => setOpen(true);
    const handleClose = () => setOpen(false);
    const handleClearSelection = () => {
      setSelectedImage(null);
      onSelect(null);
    };
  
    const handleSelect = () => {
        if (selectedImage) {
            onSelect(selectedImage.url);
            handleClose();
        }
    };
  
    const getCols = () => {
        if (isSmallScreen) return 1;
        if (isMediumScreen) return 2;
        return 3;
    };
  
    const handleUpload = async () => {
        if (newImage) {
          if (actualImages.includes(newImage.url)) {
            showNotification('error', ERROR_MESSAGES_NOTIFICATIONS.imageAlreadyExist);
            setNewImage(null);
            return;
          }
          try {
            await addImage(newImage);
            setNewImage(null);
            fetchImages();
          } catch(error) {
            showNotification('error', formNotificationErrorMessage(error));
            setNewImage(null);
          }
        }
    };

    const handleFileChosen = async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      // Lets the same file be picked again after a failed upload.
      event.target.value = '';
      if (!file) {
        return;
      }
      setBusy('upload');
      try {
        const url = await uploadProductPhoto(file);
        const uploaded = { uploadTime: Timestamp.fromDate(new Date()), url } as Image;
        uploaded.id = await addImage(uploaded);
        setSelectedImage(uploaded);
        fetchImages();
        showNotification('success', 'Снимката е качена.');
      } catch(error) {
        showNotification('error', errorMessage(error));
      } finally {
        setBusy(null);
      }
    };

    // A photo from the repo is deleted from GitHub too, so it must not be in use by any item.
    // A pasted link to another site only leaves the list.
    const handleDelete = async (image: Image | null) => {
      if (!image?.id) {
        showNotification('error', ERROR_MESSAGES_NOTIFICATIONS.imageNotSelected);
        return;
      }
      const removesFile = isRepoPhoto(image.url);
      setBusy('delete');
      try {
        if (removesFile) {
          const itemsUsingImage = await getItemsUsingImage(image.url);
          if (itemsUsingImage.length > 0) {
            const names = itemsUsingImage.map(item => item.isArchived ? `${item.name} (архивиран)` : item.name).join(', ');
            showNotification('error', `Снимката се използва от: ${names}. Първо сменете снимката им.`);
            return;
          }
        }
        if (!window.confirm('Сигурни ли сте, че искате да изтриете снимката?')) {
          return;
        }
        if (removesFile) {
          await deleteProductPhoto(image.url);
        }
        await deleteImage(image.id);
        setSelectedImage(null);
        fetchImages();
        showNotification('success', 'Успешно изтрита снимка.');
      } catch(error) {
        showNotification('error', errorMessage(error));
      } finally {
        setBusy(null);
      }
    }
      
    return (
      <div>
        { !formSelectedImage ?
          <Button variant="outlined" color="secondary" onClick={handleOpen} sx={{width: '100%'}}>
            Изберете снимка*
          </Button>
          :
          <Button variant="outlined" color="secondary" onClick={handleClearSelection} sx={{width: '100%'}}>
            Изчисти
          </Button>
        }
        <Modal open={open} onClose={handleClose} sx={{overflow: 'scroll'}}>
          <Box sx={formStyle}>
            <Typography variant="h5" component="h2" sx={{ mb: 2 }}>
              Избиране на снимка
            </Typography>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handleFileChosen}
            />
            <Button
              variant="contained"
              color="primary"
              startIcon={busy === 'upload' ? <CircularProgress size={20} color="inherit" /> : <AddAPhotoIcon />}
              onClick={() => fileInputRef.current?.click()}
              disabled={busy !== null}
            >
              {busy === 'upload' ? 'Качване...' : 'Качи от устройството'}
            </Button>
            <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
              <TextField
                label="Адрес на снимката"
                value={newImage ? newImage.url : ''}
                onChange={(e) => {
                  if (e.target.value === '') {
                    setNewImage(null)
                    return;
                  }
                  setNewImage({
                    uploadTime: Timestamp.fromDate(new Date()),
                    url: e.target.value
                  } as Image)
                }}
                fullWidth
              />
              <Button variant="contained" color="primary" onClick={handleUpload} disabled={busy !== null}>
                Добави
              </Button>
            </Box>
            <ImageList cols={getCols()} gap={8} sx={{height: "60vh", overflow: 'scroll'}}>
              {images.map((image, index) => (
                <ImageListItem key={index} 
                                onClick={() => {
                                  if (image.url === selectedImage?.url) {
                                    setSelectedImage(null);
                                    return;
                                  }
                                  setSelectedImage(image)}
                                } 
                                sx={{ 
                                  display: 'flex', 
                                  alignItems: 'center', 
                                  cursor: 'pointer', 
                                  width: '100%'
                                }}>
                  <img
                    src={image.url}
                    alt={`img-${index}`}
                    style={{
                      width: '190px', 
                      maxHeight: '190px',
                      padding: 'auto',
                      border: selectedImage?.url === image.url ? '2px solid blue' : '2px solid transparent',
                    }}
                  />
                </ImageListItem>
              ))}
            </ImageList>
            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between' }}>
              <Button variant="contained" color="error" onClick={() => {handleDelete(selectedImage)}} disabled={!selectedImage || busy !== null}>
                {busy === 'delete' ? 'Изтриване...' : 'Изтрий'}
              </Button>
              <Button variant="contained" color="primary" onClick={handleSelect} disabled={!selectedImage || busy !== null}>
                Избери
              </Button>
              <Button variant="outlined" color="secondary" onClick={handleClose}>
                Затвори
              </Button>
            </Box>
          </Box>
        </Modal>
      </div>
    );
  };
  
  export default ImageSelector;