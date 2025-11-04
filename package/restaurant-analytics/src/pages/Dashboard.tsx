import { useState, useEffect } from 'react';
import {
  Container,
  Box,
  Typography,
  CircularProgress,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Paper,
  SelectChangeEvent,
  Stack,
} from '@mui/material';
import KPICard from '@/components/dashboard/KPICard';
import { ProductRankingChart, PaymentMixChart } from '@/components/dashboard/Charts';
import { ProductTable, DeliveryTable } from '@/components/dashboard/Tables';
import { fetchKPIs, fetchProductRanking, fetchDeliveryPerformance, fetchPaymentMix } from '@/lib/supabase';
import { KPIs, ProductRanking, DeliveryPerformance, PaymentMix } from '@/types/analytics';

export default function Dashboard() {
  const [period, setPeriod] = useState('D-7');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [kpis, setKpis] = useState<KPIs | null>(null);
  const [products, setProducts] = useState<ProductRanking[]>([]);
  const [deliveries, setDeliveries] = useState<DeliveryPerformance[]>([]);
  const [payments, setPayments] = useState<PaymentMix | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, [period]);

  const loadDashboardData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const [kpisData, productsData, deliveriesData, paymentsData] = await Promise.all([
        fetchKPIs(period),
        fetchProductRanking(20, period),
        fetchDeliveryPerformance(period),
        fetchPaymentMix(period),
      ]);

      setKpis(kpisData);
      setProducts(productsData);
      setDeliveries(deliveriesData);
      setPayments(paymentsData);
    } catch (err: any) {
      console.error('Erro ao carregar dashboard:', err);
      setError(err.message || 'Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handlePeriodChange = (event: SelectChangeEvent) => {
    setPeriod(event.target.value);
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4 }}>
        <Alert severity="error">
          {error}
        </Alert>
      </Container>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 4 }}>
      <Container maxWidth="xl">
        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="h3" component="h1" gutterBottom fontWeight="bold">
            Analytics de Restaurantes
          </Typography>
          <Typography variant="subtitle1" color="text.secondary">
            Plataforma completa de análise de vendas, delivery e performance operacional
          </Typography>
        </Box>

        {/* Period Selector */}
        <Paper sx={{ p: 2, mb: 3 }}>
          <FormControl sx={{ minWidth: 200 }}>
            <InputLabel>Período</InputLabel>
            <Select value={period} onChange={handlePeriodChange} label="Período">
              <MenuItem value="D-1">Último Dia</MenuItem>
              <MenuItem value="D-7">Últimos 7 Dias</MenuItem>
              <MenuItem value="D-30">Últimos 30 Dias</MenuItem>
            </Select>
          </FormControl>
        </Paper>

        {/* KPIs */}
        {kpis && (
          <Box sx={{ mb: 4, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 3 }}>
            <KPICard
              title="Faturamento Total"
              value={kpis.faturamento_total}
              format="currency"
              subtitle={`${kpis.total_vendas} vendas`}
            />
            <KPICard
              title="Ticket Médio"
              value={kpis.ticket_medio}
              format="currency"
            />
            <KPICard
              title="Taxa de Cancelamento"
              value={kpis.taxa_cancelamento}
              format="percentage"
              subtitle={`${kpis.vendas_canceladas} canceladas`}
            />
            <KPICard
              title="Tempo Médio Entrega"
              value={kpis.tempo_medio_entrega || 0}
              format="time"
            />
          </Box>
        )}

        {/* Charts */}
        <Box sx={{ mb: 4, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>
          {products.length > 0 && <ProductRankingChart data={products} />}
          {payments && payments.mix && <PaymentMixChart data={payments.mix} />}
        </Box>

        {/* Tables */}
        <Stack spacing={3}>
          {products.length > 0 && <ProductTable products={products} />}
          {deliveries.length > 0 && <DeliveryTable deliveries={deliveries} />}
        </Stack>
      </Container>
    </Box>
  );
}
