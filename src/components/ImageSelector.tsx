import React, { useState } from 'react';
import { Modal, Box, ImageList, ImageListItem, Button, Typography, useMediaQuery, useTheme, TextField } from '@mui/material';
import { ImageSelectorProps } from '../utils/interfaces';
import { addImage } from '../services/firebaseService';

const modalStyle = {
    position: 'absolute' as 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: '90%',
    maxWidth: 600,
    maxHeight: '80vh',
    bgcolor: 'background.paper',
    boxShadow: 24,
    p: 4,
    overflowY: 'auto',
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
          Select Image*
        </Button>
        <Modal open={open} onClose={handleClose}>
          <Box sx={modalStyle}>
            <Typography variant="h5" component="h2" sx={{ mb: 2 }}>
              Select an Image
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
            <TextField
              label="Image URL"
              value={newImage}
              onChange={(e) => setNewImage(e.target.value)}
              fullWidth
            />
            <Button variant="contained" color="primary" onClick={handleUpload}>
              Upload
            </Button>
          </Box>
            <ImageList cols={getCols()} gap={8}>
              {images.map((image, index) => (
                <ImageListItem key={index} onClick={() => setSelectedImage(image)} sx={{ cursor: 'pointer', width: 190, height: 190 }}>
                  <img
                    src={image}
                    alt={`img-${index}`}
                    style={{
                      width: '100%',
                      border: selectedImage === image ? '2px solid blue' : '2px solid transparent',
                    }}
                  />
                </ImageListItem>
              ))}
            </ImageList>
            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between' }}>
              <Button variant="outlined" color="secondary" onClick={handleClose}>
                Cancel
              </Button>
              <Button variant="contained" color="primary" onClick={handleSelect} disabled={!selectedImage}>
                Select
              </Button>
            </Box>
          </Box>
        </Modal>
      </div>
    );
  };
  
  export default ImageSelector;