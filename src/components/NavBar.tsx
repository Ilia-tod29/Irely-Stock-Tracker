import React from 'react';
import { NavLink } from 'react-router-dom';
import { AppBar, Toolbar, Typography, Button, Menu, MenuItem, IconButton, Drawer, List, ListItemButton, ListItemText, Box, Divider, MenuList, ListItemIcon } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import ArrowDropUpIcon from '@mui/icons-material/ArrowDropUp';
import CheckIcon from '@mui/icons-material/Check';
import { Currency, DefaultProps } from '../utils/interfaces'; 
import { useCurrency } from '../context/CurrencyContext';
import { signOutUser } from '../services/firebaseService';
import { DEFAULT_USER_STATE } from '../utils/constants';

const navLinkStyles = {
    position: 'relative',
    '&::after': {
      content: '""',
      position: 'absolute',
      width: '100%',
      height: '2px',
      bottom: 0,
      left: 0,
      backgroundColor: 'white',
      transform: 'scaleX(0)',
      transformOrigin: 'bottom right',
      transition: 'transform 0.25s ease-out',
    },
    '&:hover::after': {
      transform: 'scaleX(1)',
      transformOrigin: 'bottom left',
    },
    '&.active::after': {
        transform: 'scaleX(1)',
        transformOrigin: 'bottom left',
    },
  };

  const CURRENCY_OPTIONS: { value: Currency, symbol: string, label: string }[] = [
    { value: 'EUR', symbol: '€', label: 'Евро (€)' },
    { value: 'BGN', symbol: 'лв.', label: 'Лева (лв.)' },
  ];

  const menuStyles = { '& .MuiPaper-root': { backgroundColor: '#C9DFD3' } };

  const drawerItemStyles = {
    fontWeight: 'bold',
    '&.active::after': {
        transform: 'scaleX(1)',
        transformOrigin: 'bottom left',
    },
  };

const NavBar: React.FC<DefaultProps> = ({ user, setUser }) => {
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [currencyAnchorEl, setCurrencyAnchorEl] = React.useState<null | HTMLElement>(null);
  const { currency, setCurrency } = useCurrency();
  const currencySymbol = CURRENCY_OPTIONS.find(option => option.value === currency)!.symbol;

  const selectCurrency = (newCurrency: Currency) => {
    setCurrency(newCurrency);
    setCurrencyAnchorEl(null);
  };

  const handleMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = async () => {
    setAnchorEl(null);
  };

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const drawer = (
    <Box sx={{ backgroundColor: '#C9DFD3', height: '100%' }}>
      <List>
        <ListItemButton component={NavLink}
                        sx={drawerItemStyles} 
                        onClick={handleDrawerToggle}
                        to="/">
          <ListItemText primary="Начало" />
        </ListItemButton>
        <Divider />
        <ListItemButton component={NavLink}
                        sx={drawerItemStyles} 
                        onClick={handleDrawerToggle}
                        to="/price-list">
          <ListItemText primary="Ценоразпис" />
        </ListItemButton>
        <Divider />
        <ListItemButton component={NavLink}
                        sx={drawerItemStyles} 
                        onClick={handleDrawerToggle}
                        to="/sells">
        <ListItemText primary="Продажби" />
        </ListItemButton>
        <Divider />
        <ListItemButton component={NavLink}
                        sx={drawerItemStyles} 
                        onClick={handleDrawerToggle}
                        to="/reports">
          <ListItemText primary="Отчети" />
        </ListItemButton>
        <Divider />
        {user.isAdmin && (
          <>
            <ListItemButton component={NavLink}
                            sx={drawerItemStyles} 
                            onClick={handleDrawerToggle}
                            to="/loads">
              <ListItemText primary="Зареждания" />
            </ListItemButton>
            <Divider />
            <ListItemButton component={NavLink}
                            sx={drawerItemStyles} 
                            onClick={handleDrawerToggle}
                            to="/archive">
              <ListItemText primary="Архив" />
            </ListItemButton>
            <Divider />
            <ListItemButton component={NavLink}
                            sx={drawerItemStyles} 
                            onClick={handleDrawerToggle}
                            to="/add-stock">
              <ListItemText primary="Добави стока" />
            </ListItemButton>
            <Divider />
          </>
        )}
      </List>
    </Box>
  );

  return (
    <AppBar position="sticky" sx={{background:"#41513B"}}>
        <Toolbar>
            <IconButton edge="start" color="inherit" aria-label="menu" onClick={handleDrawerToggle} sx={{ display: { xs: 'block', sm: 'none' } }}>
                <MenuIcon />
            </IconButton>
            <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
                <NavLink to="/" style={{height: '0px'}}>
                    <img src="https://irely.bg/wp-content/uploads/2023/12/cropped-unnamed-1.png" alt="Logo" style={{ height: '80px', paddingTop: '10px' }} />
                </NavLink>
            </Typography>
            <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
                <Button color="inherit" sx={navLinkStyles} component={NavLink} to="/">Начало</Button>
                <Button color="inherit" sx={navLinkStyles} component={NavLink} to="/price-list">Ценоразпис</Button>
                <Button color="inherit" sx={navLinkStyles} component={NavLink} to="/sells">Продажби</Button>
                <Button color="inherit" sx={navLinkStyles} component={NavLink} to="/reports">Отчети</Button>
                {user.isAdmin && (
                    <>
                        <Button color="inherit" sx={navLinkStyles} component={NavLink} to="/loads">Зареждания</Button>
                        <Button color="inherit" sx={navLinkStyles} component={NavLink} to="/archive">Архив</Button>
                        <Button color="inherit" sx={navLinkStyles} component={NavLink} to="/add-stock">Добави стока</Button>
                        </>
                )}
            </Box>
            <Button color="inherit" onClick={(event) => setCurrencyAnchorEl(event.currentTarget)} aria-label={`Валута: ${currencySymbol}`}>
                {currencySymbol}
                {currencyAnchorEl ? <ArrowDropUpIcon /> : <ArrowDropDownIcon />}
            </Button>
            <Menu
                anchorEl={currencyAnchorEl}
                open={Boolean(currencyAnchorEl)}
                onClose={() => setCurrencyAnchorEl(null)}
                sx={menuStyles}
            >
              <MenuList>
                {CURRENCY_OPTIONS.map(option => (
                  <MenuItem key={option.value} selected={option.value === currency} onClick={() => selectCurrency(option.value)}>
                    <ListItemIcon>{option.value === currency && <CheckIcon fontSize="small" />}</ListItemIcon>
                    {option.label}
                  </MenuItem>
                ))}
              </MenuList>
            </Menu>
            <Button color="inherit" onClick={handleMenu}>
                {user.name}
                {anchorEl ? <ArrowDropUpIcon /> : <ArrowDropDownIcon />}
            </Button>
            <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl) && user != null}
                onClose={handleClose}
                sx={menuStyles}
            >
              <MenuList>
                {user.isAdmin && (
                  <>
                    <MenuItem color="inherit" component={NavLink} to="/add-user" onClick={handleClose}>Добави потребител</MenuItem>
                  </>
                )}
                <MenuItem onClick={async () => {
                  handleClose()
                  await signOutUser();
                  setUser(DEFAULT_USER_STATE);
                }} sx={{ backgroundColor: '#C9DFD3'}}>Изход</MenuItem>
              </MenuList>
            </Menu>
            <Drawer
                variant="temporary"
                open={mobileOpen}
                onClose={handleDrawerToggle}
                ModalProps={{
                    keepMounted: true, // Better open performance on mobile.
                }}
                sx={{
                    display: { xs: 'block', sm: 'none' },
                    '& .MuiDrawer-paper': { boxSizing: 'border-box', width: 240 },
                }}
            >
            {drawer}
            </Drawer>
        </Toolbar>
    </AppBar>
  );
};

export default NavBar;