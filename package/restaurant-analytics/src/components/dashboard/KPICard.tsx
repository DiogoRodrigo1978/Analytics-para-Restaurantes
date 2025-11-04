import { Card, CardContent, Typography, Box } from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: number;
  format?: 'currency' | 'number' | 'percentage' | 'time';
}

const formatValue = (value: number, format?: string) => {
  if (format === 'currency') {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  } else if (format === 'percentage') {
    return `${value.toFixed(2)}%`;
  } else if (format === 'time') {
    const minutes = Math.floor(value / 60);
    const seconds = Math.floor(value % 60);
    return `${minutes}min ${seconds}s`;
  } else {
    return new Intl.NumberFormat('pt-BR').format(value);
  }
};

export default function KPICard({ title, value, subtitle, trend, format }: KPICardProps) {
  const formattedValue = typeof value === 'number' ? formatValue(value, format) : value;

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <CardContent sx={{ flexGrow: 1 }}>
        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
          {title}
        </Typography>
        <Typography variant="h4" component="div" sx={{ mb: 1, fontWeight: 'bold' }}>
          {formattedValue}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary">
            {subtitle}
          </Typography>
        )}
        {trend !== undefined && (
          <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
            {trend >= 0 ? (
              <TrendingUpIcon sx={{ color: 'success.main', mr: 0.5 }} fontSize="small" />
            ) : (
              <TrendingDownIcon sx={{ color: 'error.main', mr: 0.5 }} fontSize="small" />
            )}
            <Typography
              variant="body2"
              sx={{ color: trend >= 0 ? 'success.main' : 'error.main' }}
            >
              {Math.abs(trend).toFixed(1)}% vs período anterior
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  );
}
