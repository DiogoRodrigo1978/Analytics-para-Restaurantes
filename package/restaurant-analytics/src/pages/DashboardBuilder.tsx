import { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  IconButton,
  Alert,
} from '@mui/material';
import { MdAdd, MdSave, MdDelete } from 'react-icons/md';
import GridLayout from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import KPICard from '@/components/dashboard/KPICard';
import { ProductRankingChart, PaymentMixChart } from '@/components/dashboard/Charts';
import { createDashboard, getDashboards, updateDashboard, deleteDashboard } from '@/lib/supabase';

interface Widget {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  type: string;
  config: any;
}

const WIDGET_TYPES = [
  { type: 'kpi_card', name: 'KPI Card', icon: '📊', defaultW: 3, defaultH: 2 },
  { type: 'bar_chart', name: 'Gráfico de Barras', icon: '📊', defaultW: 6, defaultH: 4 },
  { type: 'pie_chart', name: 'Gráfico de Pizza', icon: '🥧', defaultW: 6, defaultH: 4 },
  { type: 'data_table', name: 'Tabela', icon: '📋', defaultW: 12, defaultH: 4 },
];

export default function DashboardBuilder() {
  const [dashboardName, setDashboardName] = useState('Meu Dashboard');
  const [widgets, setWidgets] = useState<Widget[]>([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedDashboards, setSavedDashboards] = useState<any[]>([]);
  const [currentDashboardId, setCurrentDashboardId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  // Carregar dashboards salvos ao montar componente
  useEffect(() => {
    loadDashboards();
  }, []);

  const loadDashboards = async () => {
    try {
      const dashboards = await getDashboards();
      setSavedDashboards(dashboards || []);
    } catch (error) {
      console.error('Erro ao carregar dashboards:', error);
    }
  };

  const handleAddWidget = (widgetType: any) => {
    const newWidget: Widget = {
      i: `widget-${Date.now()}`,
      x: (widgets.length * 3) % 12,
      y: Infinity, // Coloca no final
      w: widgetType.defaultW,
      h: widgetType.defaultH,
      type: widgetType.type,
      config: {},
    };
    setWidgets([...widgets, newWidget]);
    setOpenDialog(false);
  };

  const handleRemoveWidget = (widgetId: string) => {
    setWidgets(widgets.filter((w) => w.i !== widgetId));
  };

  const handleLayoutChange = (layout: any[]) => {
    const updatedWidgets = widgets.map((widget) => {
      const layoutItem = layout.find((l) => l.i === widget.i);
      return layoutItem
        ? { ...widget, x: layoutItem.x, y: layoutItem.y, w: layoutItem.w, h: layoutItem.h }
        : widget;
    });
    setWidgets(updatedWidgets);
  };

  const handleSaveDashboard = async () => {
    setLoading(true);
    setSaveError(null);
    
    try {
      const dashboardData = {
        name: dashboardName,
        description: `Dashboard personalizado criado em ${new Date().toLocaleDateString('pt-BR')}`,
        is_public: false,
        config: {
          widgets: widgets,
          layout_version: '1.0'
        }
      };
      
      if (currentDashboardId) {
        // Atualizar dashboard existente
        await updateDashboard(currentDashboardId, dashboardData);
      } else {
        // Criar novo dashboard
        const created = await createDashboard(dashboardData);
        setCurrentDashboardId(created.id);
      }
      
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      
      // Recarregar lista de dashboards
      await loadDashboards();
    } catch (error: any) {
      console.error('Erro ao salvar dashboard:', error);
      setSaveError(error.message || 'Erro ao salvar dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteDashboard = async (dashboardId: number) => {
    if (!confirm('Tem certeza que deseja deletar este dashboard?')) {
      return;
    }
    
    setLoading(true);
    try {
      await deleteDashboard(dashboardId);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      
      // Se deletou o dashboard atual, limpar estado
      if (currentDashboardId === dashboardId) {
        setCurrentDashboardId(null);
        setDashboardName('Meu Dashboard');
        setWidgets([]);
      }
      
      await loadDashboards();
    } catch (error: any) {
      console.error('Erro ao deletar dashboard:', error);
      setSaveError(error.message || 'Erro ao deletar dashboard');
    } finally {
      setLoading(false);
    }
  };

  const renderWidget = (widget: Widget) => {
    switch (widget.type) {
      case 'kpi_card':
        return (
          <KPICard
            title="Faturamento"
            value={100000}
            format="currency"
          />
        );
      case 'bar_chart':
        return (
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6">Gráfico de Barras</Typography>
              <Typography variant="body2" color="text.secondary">
                Widget de gráfico de barras
              </Typography>
            </CardContent>
          </Card>
        );
      case 'pie_chart':
        return (
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6">Gráfico de Pizza</Typography>
              <Typography variant="body2" color="text.secondary">
                Widget de gráfico de pizza
              </Typography>
            </CardContent>
          </Card>
        );
      case 'data_table':
        return (
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6">Tabela de Dados</Typography>
              <Typography variant="body2" color="text.secondary">
                Widget de tabela
              </Typography>
            </CardContent>
          </Card>
        );
      default:
        return (
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography>Widget desconhecido</Typography>
            </CardContent>
          </Card>
        );
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 4 }}>
      <Container maxWidth="xl">
        {/* Header */}
        <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            <TextField
              value={dashboardName}
              onChange={(e) => setDashboardName(e.target.value)}
              variant="standard"
              sx={{ fontSize: '2rem', fontWeight: 'bold', mb: 1 }}
              InputProps={{
                style: { fontSize: '2rem', fontWeight: 'bold' },
              }}
            />
            <Typography variant="body2" color="text.secondary">
              Arraste e solte widgets para criar seu dashboard personalizado
            </Typography>
          </Box>
          <Box>
            <Button
              variant="outlined"
              startIcon={<MdAdd />}
              onClick={() => setOpenDialog(true)}
              sx={{ mr: 2 }}
            >
              Adicionar Widget
            </Button>
            <Button
              variant="contained"
              startIcon={<MdSave />}
              onClick={handleSaveDashboard}
              disabled={loading}
            >
              {loading ? 'Salvando...' : 'Salvar Dashboard'}
            </Button>
          </Box>
        </Box>

        {saveSuccess && (
          <Alert severity="success" sx={{ mb: 2 }}>
            Dashboard salvo com sucesso!
          </Alert>
        )}

        {saveError && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setSaveError(null)}>
            {saveError}
          </Alert>
        )}

        {/* Grid Layout */}
        {widgets.length === 0 ? (
          <Box
            sx={{
              height: 400,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px dashed #ccc',
              borderRadius: 2,
            }}
          >
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Nenhum widget adicionado
              </Typography>
              <Button
                variant="contained"
                startIcon={<MdAdd />}
                onClick={() => setOpenDialog(true)}
              >
                Adicionar Primeiro Widget
              </Button>
            </Box>
          </Box>
        ) : (
          <GridLayout
            className="layout"
            layout={widgets}
            cols={12}
            rowHeight={30}
            width={1200}
            onLayoutChange={handleLayoutChange}
            draggableHandle=".drag-handle"
          >
            {widgets.map((widget) => (
              <div key={widget.i} style={{ position: 'relative' }}>
                <Box
                  className="drag-handle"
                  sx={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: 30,
                    bgcolor: 'primary.main',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    px: 1,
                    cursor: 'move',
                    zIndex: 1,
                  }}
                >
                  <Typography variant="caption">{widget.type}</Typography>
                  <IconButton
                    size="small"
                    onClick={() => handleRemoveWidget(widget.i)}
                    sx={{ color: 'white' }}
                  >
                    <MdDelete />
                  </IconButton>
                </Box>
                <Box sx={{ height: '100%', pt: '30px' }}>
                  {renderWidget(widget)}
                </Box>
              </div>
            ))}
          </GridLayout>
        )}

        {/* Dashboards Salvos */}
        {savedDashboards.length > 0 && (
          <Box sx={{ mt: 6 }}>
            <Typography variant="h5" gutterBottom>
              Dashboards Salvos
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' }, gap: 2, mt: 2 }}>
              {savedDashboards.map((dashboard) => (
                <Card key={dashboard.id}>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      {dashboard.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {dashboard.description || 'Sem descrição'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Criado em: {new Date(dashboard.created_at).toLocaleDateString('pt-BR')}
                    </Typography>
                    <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => {
                          setDashboardName(dashboard.name);
                          setWidgets(dashboard.config?.widgets || []);
                          setCurrentDashboardId(dashboard.id);
                        }}
                      >
                        Carregar
                      </Button>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDeleteDashboard(dashboard.id)}
                      >
                        <MdDelete />
                      </IconButton>
                    </Box>
                  </CardContent>
                </Card>
              ))}
            </Box>
          </Box>
        )}

        {/* Add Widget Dialog */}
        <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="md" fullWidth>
          <DialogTitle>Adicionar Widget</DialogTitle>
          <DialogContent>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mt: 1 }}>
              {WIDGET_TYPES.map((widgetType) => (
                <Box key={widgetType.type}>
                  <Card
                    sx={{
                      cursor: 'pointer',
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                    onClick={() => handleAddWidget(widgetType)}
                  >
                    <CardContent>
                      <Typography variant="h4" gutterBottom>
                        {widgetType.icon}
                      </Typography>
                      <Typography variant="h6">{widgetType.name}</Typography>
                      <Chip
                        label={`${widgetType.defaultW}x${widgetType.defaultH}`}
                        size="small"
                        sx={{ mt: 1 }}
                      />
                    </CardContent>
                  </Card>
                </Box>
              ))}
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
}
