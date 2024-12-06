import React, { useState } from 'react';
import { Modal, Box, ImageList, ImageListItem, Button, Typography, useMediaQuery, useTheme, TextField } from '@mui/material';
import { ImageSelectorProps } from '../utils/interfaces';
import { addImage } from '../services/firebaseService';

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
    mr: 5,
    ml: 5,
    mb: 5
  }
};
  
  const ImageSelector: React.FC<ImageSelectorProps> = ({ images, onSelect }) => {
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [open, setOpen] = useState(false);
    const [newImage, setNewImage] = useState<string>('');

  
    const theme = useTheme();
    const isSmallScreen = useMediaQuery(theme.breakpoints.down('sm'));
    const isMediumScreen = useMediaQuery(theme.breakpoints.between('sm', 'md'));
  
    const handleOpen = () => setOpen(true);
    const handleClose = () => setOpen(false);
  
    const handleSelect = () => {
        if (selectedImage) {
            onSelect(selectedImage);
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
            await addImage(newImage);
            setNewImage('');
        }
    };
      
    return (
      <div>
        <Button variant="outlined" color="secondary" onClick={handleOpen} sx={{width: '100%'}}>
          Изберете снаимка*
        </Button>
        <Modal open={open} onClose={handleClose} sx={{overflow: 'scroll'}}>
          <Box sx={formStyle}>
            <Typography variant="h5" component="h2" sx={{ mb: 2 }}>
              Избиране на снимка
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
              <TextField
                label="Адрес на снимката"
                value={newImage}
                onChange={(e) => setNewImage(e.target.value)}
                fullWidth
              />
              <Button variant="contained" color="primary" onClick={handleUpload}>
                Качване
              </Button>
            </Box>
            <ImageList cols={getCols()} gap={8}>
              {images.map((image, index) => (
                <ImageListItem key={index} onClick={() => setSelectedImage(image)} sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer', width: '100%' }}>
                  <img
                    src={image}
                    alt={`img-${index}`}
                    style={{
                      width: 190, 
                      height: 190,
                      padding: 'auto',
                      border: selectedImage === image ? '2px solid blue' : '2px solid transparent',
                    }}
                  />
                </ImageListItem>
              ))}
            </ImageList>
            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between' }}>
              <Button variant="contained" color="primary" onClick={handleSelect} disabled={!selectedImage}>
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