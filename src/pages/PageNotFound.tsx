import React from 'react';
import { Box, Typography, Button } from '@mui/material';
import { Link } from 'react-router-dom';

const PageNotFound: React.FC = () => {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        textAlign: 'center',
        backgroundColor: '#C9DFD3',
      }}
    >
      <Typography variant="h1" component="div" sx={{ fontSize: '6rem', fontWeight: 'bold', color: '#FFFFFF' }}>
        404
      </Typography>
      <Typography variant="h4" component="div" sx={{ mb: 2 }}>
        Страницата не е намерена.
      </Typography>
      <Typography variant="body1" component="div" sx={{ mb: 4 }}>
        Страницата, която търсите може да е премахната, с променено име или временно недостъпна.
      </Typography>
      <Button variant="contained" color="primary" component={Link} to="/">
        Начална страница
      </Button>
    </Box>
  );
};

export default PageNotFound;