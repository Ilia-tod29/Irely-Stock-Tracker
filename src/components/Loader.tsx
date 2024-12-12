import React, { useState } from 'react';
import { Modal, Box } from '@mui/material';
import { keyframes } from '@emotion/react';
import styled from '@emotion/styled';
import { LoaderProps } from '../utils/interfaces';

const flash = keyframes`
  0%, 100% { opacity: 0.5; }
  50% { opacity: 0; }
`;

const LoadingContainer = styled(Box)`
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
`;

const LoadingImage = styled('img')`
  width: 200px; /* Adjust the size as needed */
  animation: ${flash} 2s infinite;
`;

const Loader: React.FC<LoaderProps> = ({ isLoading }) => {
  return (
    <Modal open={isLoading}>
      <LoadingContainer>
        <LoadingImage src="/irely-logo.png" alt="Loading" />
      </LoadingContainer>
    </Modal>
  );
};

export default Loader;