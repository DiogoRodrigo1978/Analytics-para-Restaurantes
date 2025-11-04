import { Card, CardContent, CardHeader, Typography } from '@mui/material';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

interface ProductRankingChartProps {
  data: Array<{
    product_name: string;
    total_revenue: number;
    times_sold: number;
  }>;
}

export function ProductRankingChart({ data }: ProductRankingChartProps) {
  const topProducts = data.slice(0, 10);

  const chartData = {
    labels: topProducts.map((p) => p.product_name),
    datasets: [
      {
        label: 'Faturamento (R$)',
        data: topProducts.map((p) => p.total_revenue),
        backgroundColor: 'rgba(54, 162, 235, 0.6)',
        borderColor: 'rgba(54, 162, 235, 1)',
        borderWidth: 1,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'top' as const,
      },
      title: {
        display: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: (value: any) => {
            return new Intl.NumberFormat('pt-BR', {
              style: 'currency',
              currency: 'BRL',
            }).format(value);
          },
        },
      },
    },
  };

  return (
    <Card>
      <CardHeader title="Top 10 Produtos por Faturamento" />
      <CardContent sx={{ height: 400 }}>
        <Bar data={chartData} options={options} />
      </CardContent>
    </Card>
  );
}

interface PaymentMixChartProps {
  data: Array<{
    payment_type_name: string;
    total_value: number;
    percent_by_value: number;
  }>;
}

export function PaymentMixChart({ data }: PaymentMixChartProps) {
  const chartData = {
    labels: data.map((p) => p.payment_type_name),
    datasets: [
      {
        label: 'Participação (%)',
        data: data.map((p) => p.percent_by_value),
        backgroundColor: [
          'rgba(255, 99, 132, 0.6)',
          'rgba(54, 162, 235, 0.6)',
          'rgba(255, 206, 86, 0.6)',
          'rgba(75, 192, 192, 0.6)',
          'rgba(153, 102, 255, 0.6)',
        ],
        borderColor: [
          'rgba(255, 99, 132, 1)',
          'rgba(54, 162, 235, 1)',
          'rgba(255, 206, 86, 1)',
          'rgba(75, 192, 192, 1)',
          'rgba(153, 102, 255, 1)',
        ],
        borderWidth: 1,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const,
      },
      tooltip: {
        callbacks: {
          label: (context: any) => {
            const label = context.label || '';
            const value = context.parsed || 0;
            return `${label}: ${value.toFixed(1)}%`;
          },
        },
      },
    },
  };

  return (
    <Card>
      <CardHeader title="Mix de Formas de Pagamento" />
      <CardContent sx={{ height: 400 }}>
        <Doughnut data={chartData} options={options} />
      </CardContent>
    </Card>
  );
}
