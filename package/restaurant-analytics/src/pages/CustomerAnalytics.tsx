import { useState, useEffect } from 'react';
import {
  Container,
  Box,
  Typography,
  CircularProgress,
  Alert,
  Card,
  CardContent,
  CardHeader,
  Grid,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import { Doughnut, Bar } from 'react-chartjs-2';
import { fetchCustomerAnalytics } from '@/lib/supabase';

export default function CustomerAnalytics() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rfmData, setRfmData] = useState<any>(null);
  const [ltvData, setLtvData] = useState<any[]>([]);
  const [atRiskData, setAtRiskData] = useState<any[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);

    try {
      const [rfm, ltv, atRisk] = await Promise.all([
        fetchCustomerAnalytics('rfm'),
        fetchCustomerAnalytics('ltv'),
        fetchCustomerAnalytics('at-risk'),
      ]);

      setRfmData(rfm);
      setLtvData(ltv);
      setAtRiskData(atRisk);
    } catch (err: any) {
      console.error('Erro ao carregar customer analytics:', err);
      setError(err.message || 'Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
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
        <Alert severity="error">{error}</Alert>
      </Container>
    );
  }

  const segmentColors = {
    'Champions': '#4caf50',
    'Loyal Customers': '#2196f3',
    'New Customers': '#ff9800',
    'At Risk': '#f44336',
    'Lost Customers': '#9e9e9e',
    'Big Spenders': '#9c27b0',
    'Regular': '#607d8b',
  };

  const segmentChartData = rfmData?.segments ? {
    labels: rfmData.segments.map((s: any) => s.segment),
    datasets: [{
      data: rfmData.segments.map((s: any) => s.count),
      backgroundColor: rfmData.segments.map((s: any) => segmentColors[s.segment as keyof typeof segmentColors] || '#999'),
    }],
  } : null;

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 4 }}>
      <Container maxWidth="xl">
        <Typography variant="h3" component="h1" gutterBottom fontWeight="bold">
          Customer Analytics
        </Typography>
        <Typography variant="subtitle1" color="text.secondary" mb={4}>
          Análise de Clientes: RFM, LTV e Clientes em Risco
        </Typography>

        {/* RFM Segmentation */}
        <Box sx={{ mb: 4, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>
          <Card>
            <CardHeader title="Segmentação RFM" subheader={`Total: ${rfmData?.total_customers || 0} clientes`} />
            <CardContent sx={{ height: 400 }}>
              {segmentChartData && (
                <Doughnut
                  data={segmentChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { position: 'right' as const },
                    },
                  }}
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader title="Segmentos por Faturamento" />
            <CardContent sx={{ height: 400 }}>
              {rfmData?.segments && (
                <Bar
                  data={{
                    labels: rfmData.segments.map((s: any) => s.segment),
                    datasets: [{
                      label: 'Faturamento Total',
                      data: rfmData.segments.map((s: any) => s.total_revenue),
                      backgroundColor: rfmData.segments.map((s: any) => segmentColors[s.segment as keyof typeof segmentColors] || '#999'),
                    }],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                      y: {
                        ticks: {
                          callback: (value: any) => formatCurrency(value),
                        },
                      },
                    },
                  }}
                />
              )}
            </CardContent>
          </Card>
        </Box>

        {/* Top LTV Customers */}
        <Card sx={{ mb: 4 }}>
          <CardHeader title="Top 10 Clientes por Lifetime Value (LTV)" />
          <CardContent>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Cliente</TableCell>
                    <TableCell align="right">Total Pedidos</TableCell>
                    <TableCell align="right">Faturamento Total</TableCell>
                    <TableCell align="right">Ticket Médio</TableCell>
                    <TableCell align="right">Valor Anual Estimado</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {ltvData.slice(0, 10).map((customer: any, index: number) => (
                    <TableRow key={index}>
                      <TableCell>{customer.customer_name}</TableCell>
                      <TableCell align="right">{customer.total_orders}</TableCell>
                      <TableCell align="right">{formatCurrency(customer.total_revenue)}</TableCell>
                      <TableCell align="right">{formatCurrency(customer.avg_order_value)}</TableCell>
                      <TableCell align="right">{formatCurrency(customer.estimated_annual_value || 0)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>

        {/* At Risk Customers */}
        <Card>
          <CardHeader 
            title="Clientes em Risco" 
            subheader="Clientes que compraram 3+ vezes mas não voltam há mais de 30 dias"
          />
          <CardContent>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Cliente</TableCell>
                    <TableCell align="right">Freq. de Compras</TableCell>
                    <TableCell align="right">Faturamento Total</TableCell>
                    <TableCell align="right">Dias desde última compra</TableCell>
                    <TableCell align="right">Score RFM</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {atRiskData.slice(0, 10).map((customer: any, index: number) => (
                    <TableRow key={index}>
                      <TableCell>{customer.customer_name}</TableCell>
                      <TableCell align="right">{customer.frequency}</TableCell>
                      <TableCell align="right">{formatCurrency(customer.monetary)}</TableCell>
                      <TableCell align="right">
                        <Chip 
                          label={`${customer.recency_days} dias`} 
                          color="error" 
                          size="small" 
                        />
                      </TableCell>
                      <TableCell align="right">{customer.rfm_score?.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}
