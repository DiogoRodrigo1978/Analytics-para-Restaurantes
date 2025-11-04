import {
  Card,
  CardContent,
  CardHeader,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
} from '@mui/material';
import { DeliveryPerformance, ProductRanking } from '@/types/analytics';

interface ProductTableProps {
  products: ProductRanking[];
}

export function ProductTable({ products }: ProductTableProps) {
  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);

  return (
    <Card>
      <CardHeader title="Ranking Completo de Produtos" />
      <CardContent>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Ranking</TableCell>
                <TableCell>Produto</TableCell>
                <TableCell align="right">Vendas</TableCell>
                <TableCell align="right">Quantidade</TableCell>
                <TableCell align="right">Faturamento</TableCell>
                <TableCell align="right">Preço Médio</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {products.map((product) => (
                <TableRow key={product.product_id}>
                  <TableCell>
                    <Chip
                      label={`#${product.ranking}`}
                      size="small"
                      color={product.ranking <= 3 ? 'primary' : 'default'}
                    />
                  </TableCell>
                  <TableCell>{product.product_name}</TableCell>
                  <TableCell align="right">{product.times_sold}</TableCell>
                  <TableCell align="right">{product.total_quantity}</TableCell>
                  <TableCell align="right">{formatCurrency(product.total_revenue)}</TableCell>
                  <TableCell align="right">{formatCurrency(product.avg_price)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </CardContent>
    </Card>
  );
}

interface DeliveryTableProps {
  deliveries: DeliveryPerformance[];
}

export function DeliveryTable({ deliveries }: DeliveryTableProps) {
  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    return `${minutes}min`;
  };

  const getOnTimeColor = (rate: number) => {
    if (rate >= 90) return 'success';
    if (rate >= 70) return 'warning';
    return 'error';
  };

  return (
    <Card>
      <CardHeader title="Performance de Delivery por Região" />
      <CardContent>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Cidade</TableCell>
                <TableCell>Bairro</TableCell>
                <TableCell align="right">Total Entregas</TableCell>
                <TableCell align="right">Tempo Médio</TableCell>
                <TableCell align="right">P90</TableCell>
                <TableCell align="right">Taxa Pontualidade</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {deliveries.map((delivery, index) => (
                <TableRow key={`${delivery.city}-${delivery.neighborhood}-${index}`}>
                  <TableCell>{delivery.city}</TableCell>
                  <TableCell>{delivery.neighborhood}</TableCell>
                  <TableCell align="right">{delivery.total_deliveries}</TableCell>
                  <TableCell align="right">{formatTime(delivery.avg_delivery_time)}</TableCell>
                  <TableCell align="right">{formatTime(delivery.p90_delivery_time)}</TableCell>
                  <TableCell align="right">
                    <Chip
                      label={`${delivery.on_time_rate.toFixed(1)}%`}
                      size="small"
                      color={getOnTimeColor(delivery.on_time_rate)}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </CardContent>
    </Card>
  );
}
