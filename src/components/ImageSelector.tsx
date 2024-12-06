import React, { useEffect, useState } from 'react';
import { Modal, Box, ImageList, ImageListItem, Button, Typography, useMediaQuery, useTheme, TextField } from '@mui/material';
import { Image, ImageSelectorProps } from '../utils/interfaces';
import { addImage, deleteImage } from '../services/firebaseService';
import { toast } from 'react-toastify';
import { ERROR_MESSAGES, ERROR_MESSAGES_NOTIFICATIONS } from '../utils/constants';
import { Timestamp } from 'firebase/firestore';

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
            toast.error(ERROR_MESSAGES_NOTIFICATIONS.imageAlreadyExist, {
              position: "top-center",
            });
            setNewImage(null);
            return;
          }
          try {
            await addImage(newImage);
            setNewImage(null);  
          } catch(error) {
            toast.error(ERROR_MESSAGES.default, {
              position: "top-center",
            });
            setNewImage(null);
          }
        }
    };

    const handleDelete = async (imageId: string | undefined) => {
      if (window.confirm('Сигурни ли сте, че искате да изтриете снимката?')) {
        if (imageId === undefined) {
          toast.error(ERROR_MESSAGES_NOTIFICATIONS.imageNotSelected, {
            position: "top-center",
          });
          return
        }
        try {
          await deleteImage(imageId);
          setSelectedImage(null);
          fetchImages();
          toast.success('Успешно изтрита снимка.', {
            position: "top-center",
          });
        } catch(error) {
          toast.error(ERROR_MESSAGES_NOTIFICATIONS.default, {
            position: "top-center",
          });
        }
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
              <Button variant="contained" color="primary" onClick={handleUpload}>
                Качване
              </Button>
            </Box>
            <ImageList cols={getCols()} gap={8} sx={{height: "60vh", overflow: 'scroll'}}>
              {images.map((image, index) => (
                <ImageListItem key={index} 
                                onClick={() => {
                                  if (image.url == selectedImage?.url) {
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
              <Button variant="contained" color="primary" onClick={handleSelect} disabled={!selectedImage}>
                Избери
              </Button>
              <Button variant="contained" color="error" onClick={() => {handleDelete(selectedImage?.id)}} disabled={!selectedImage}>
                Изтрий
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