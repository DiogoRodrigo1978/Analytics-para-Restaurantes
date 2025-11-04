import { useState } from 'react';
import {
  Box,
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Menu,
  MenuItem,
} from '@mui/material';
import { MdAccountCircle, MdDashboard, MdPeople, MdAdd, MdMenu } from 'react-icons/md';
import { useAuth } from '@/contexts/AuthContext';
import Dashboard from './Dashboard';
import CustomerAnalytics from './CustomerAnalytics';
import DashboardBuilder from './DashboardBuilder';

export default function MainApp() {
  const { user, signOut } = useAuth();
  const [currentPage, setCurrentPage] = useState<'dashboard' | 'customer' | 'builder'>('dashboard');
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleSignOut = async () => {
    await signOut();
    handleMenuClose();
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />;
      case 'customer':
        return <CustomerAnalytics />;
      case 'builder':
        return <DashboardBuilder />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <AppBar position="static">
        <Toolbar>
          <Box sx={{ mr: 2, display: 'flex', alignItems: 'center' }}>
            <MdMenu size={24} />
          </Box>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Analytics Restaurantes
          </Typography>

          <Button
            color="inherit"
            startIcon={<MdDashboard />}
            onClick={() => setCurrentPage('dashboard')}
            sx={{ mr: 1 }}
          >
            Dashboard
          </Button>

          <Button
            color="inherit"
            startIcon={<MdPeople />}
            onClick={() => setCurrentPage('customer')}
            sx={{ mr: 1 }}
          >
            Clientes
          </Button>

          <Button
            color="inherit"
            startIcon={<MdAdd />}
            onClick={() => setCurrentPage('builder')}
            sx={{ mr: 2 }}
          >
            Criar Dashboard
          </Button>

          <IconButton
            size="large"
            edge="end"
            color="inherit"
            onClick={handleMenuOpen}
          >
            <MdAccountCircle />
          </IconButton>
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
          >
            <MenuItem disabled>{user?.email}</MenuItem>
            <MenuItem onClick={handleSignOut}>Sair</MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      <Box sx={{ flexGrow: 1 }}>
        {renderPage()}
      </Box>
    </Box>
  );
}
