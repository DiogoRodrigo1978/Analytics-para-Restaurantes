# Guia de Deployment e Infraestrutura - Plataforma de Analytics

## Resumo Executivo

Este guia fornece instruções detalhadas para deployment e configuração da infraestrutura da plataforma de analytics para restaurantes, incluindo configurações de produção, escalabilidade, monitoramento e práticas de DevOps.

## Ambiente de Desenvolvimento

### Docker Setup

```yaml
# docker-compose.dev.yml
version: '3.8'

services:
  postgres:
    image: postgres:14-alpine
    environment:
      POSTGRES_DB: analytics_dev
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: dev_password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./database/init.sql:/docker-entrypoint-initdb.d/init.sql

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data

  backend:
    build: 
      context: ./backend
      dockerfile: Dockerfile.dev
    ports:
      - "3001:3001"
    environment:
      NODE_ENV: development
      DATABASE_URL: postgresql://admin:dev_password@postgres:5432/analytics_dev
      REDIS_URL: redis://redis:6379
      JWT_SECRET: dev_jwt_secret
    volumes:
      - ./backend:/app
      - /app/node_modules
    depends_on:
      - postgres
      - redis

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.dev
    ports:
      - "3000:3000"
    environment:
      REACT_APP_API_URL: http://localhost:3001/api
    volumes:
      - ./frontend:/app
      - /app/node_modules
    depends_on:
      - backend

volumes:
  postgres_data:
  redis_data:
```

### Scripts de Desenvolvimento

```bash
#!/scripts/setup-dev.sh
#!/bin/bash

echo "🚀 Setup Ambiente de Desenvolvimento"

# Docker services
docker-compose -f docker-compose.dev.yml up -d postgres redis

echo "⏳ Aguardando PostgreSQL..."
sleep 10

echo "📦 Installando dependências Backend..."
cd backend && npm install && cd ..

echo "📦 Installando dependências Frontend..."
cd frontend && npm install && cd ..

echo "🏗️ Buildando imagens..."
docker-compose -f docker-compose.dev.yml build

echo "✅ Ambiente de desenvolvimento pronto!"
echo "🌐 Frontend: http://localhost:3000"
echo "🔧 Backend: http://localhost:3001"
echo "📊 PostgreSQL: localhost:5432"
```

## Ambiente de Produção

### Arquitetura de Produção

```
[CDN/Load Balancer]
       ↓
[Load Balancer (Nginx/ALB)]
       ↓
[Frontend (S3 + CDN)]
       ↓
[API Gateway]
       ↓
[Backend Services (ECS/Lambda)]
       ↓
[Database (RDS PostgreSQL)]
       ↓
[Redis Cache (ElastiCache)]
```

### Docker Production Setup

```yaml
# docker-compose.prod.yml
version: '3.8'

services:
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf
      - ./nginx/ssl:/etc/nginx/ssl
      - ./frontend/build:/usr/share/nginx/html
    depends_on:
      - backend
    restart: unless-stopped

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile.prod
    environment:
      NODE_ENV: production
      DATABASE_URL: ${DATABASE_URL}
      REDIS_URL: ${REDIS_URL}
      JWT_SECRET: ${JWT_SECRET}
      PORT: 3001
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3001/health"]
      interval: 30s
      timeout: 10s
      retries: 3
    restart: unless-stopped
    deploy:
      replicas: 3
      resources:
        limits:
          memory: 1G
          cpus: '0.5'
        reservations:
          memory: 512M
          cpus: '0.25'

  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    restart: unless-stopped
    deploy:
      resources:
        limits:
          memory: 512M
          cpus: '0.25'

volumes:
  redis_data:
```

### Nginx Configuration

```nginx
# nginx/nginx.conf
events {
    worker_connections 1024;
}

http {
    upstream backend {
        server backend:3001;
    }

    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
    limit_req_zone $binary_remote_addr zone=login:10m rate=5r/m;

    server {
        listen 80;
        server_name analytics.platform.com;

        # Security headers
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-XSS-Protection "1; mode=block" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header Referrer-Policy "no-referrer-when-downgrade" always;
        add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;

        # Static files (Frontend)
        location / {
            root /usr/share/nginx/html;
            try_files $uri $uri/ /index.html;
            
            # Cache static assets
            location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
                expires 1y;
                add_header Cache-Control "public, immutable";
            }
        }

        # API routes
        location /api/ {
            limit_req zone=api burst=20 nodelay;
            
            proxy_pass http://backend;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_cache_bypass $http_upgrade;
        }

        # Login endpoint with stricter rate limiting
        location /api/auth/login {
            limit_req zone=login burst=10 nodelay;
            proxy_pass http://backend;
            proxy_http_version 1.1;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        # Health check
        location /health {
            access_log off;
            return 200 "healthy\n";
            add_header Content-Type text/plain;
        }
    }

    # HTTPS server (production)
    server {
        listen 443 ssl http2;
        server_name analytics.platform.com;

        ssl_certificate /etc/nginx/ssl/cert.pem;
        ssl_certificate_key /etc/nginx/ssl/key.pem;

        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512;
        ssl_prefer_server_ciphers off;

        # Include same location blocks as HTTP server
        include /etc/nginx/conf.d/locations.conf;
    }
}
```

### Backend Production Dockerfile

```dockerfile
# backend/Dockerfile.prod
FROM node:18-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

FROM node:18-alpine AS runtime

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Create app user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nextjs -u 1001

WORKDIR /app

# Copy built application
COPY --from=builder --chown=nextjs:nodejs /app/node_modules ./node_modules
COPY --chown=nextjs:nodejs . .

USER nextjs

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node healthcheck.js

CMD ["dumb-init", "node", "server.js"]
```

## Database Configuration

### PostgreSQL Production Setup

```sql
-- database/init.sql
-- Performance optimizations
ALTER SYSTEM SET shared_preload_libraries = 'pg_stat_statements';
ALTER SYSTEM SET max_connections = 200;
ALTER SYSTEM SET shared_buffers = '256MB';
ALTER SYSTEM SET effective_cache_size = '1GB';
ALTER SYSTEM SET maintenance_work_mem = '64MB';
ALTER SYSTEM SET checkpoint_completion_target = 0.9;
ALTER SYSTEM SET wal_buffers = '16MB';
ALTER SYSTEM SET default_statistics_target = 100;
ALTER SYSTEM SET random_page_cost = 1.1;
ALTER SYSTEM SET effective_io_concurrency = 200;

-- Extensions for analytics
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";

-- Enable pg_stat_statements tracking
ALTER SYSTEM SET pg_stat_statements.max = 10000;
ALTER SYSTEM SET pg_stat_statements.track = all;

-- Performance monitoring
CREATE EXTENSION IF NOT EXISTS "pg_stat_monitor";
```

### Database Migration Scripts

```sql
-- migrations/001_create_optimized_schema.sql
-- Create analytics-specific indexes
CREATE INDEX CONCURRENTLY idx_sales_analytics_composite 
ON sales(created_at, store_id, channel_id) 
WHERE sale_status_desc = 'COMPLETED';

CREATE INDEX CONCURRENTLY idx_product_sales_analytics 
ON product_sales(product_id, created_at) 
INCLUDE (quantity, total_price);

CREATE INDEX CONCURRENTLY idx_delivery_addresses_geo 
ON delivery_addresses USING GIST(ST_Point(longitude, latitude));

-- Materialized views for common analytics queries
CREATE MATERIALIZED VIEW mv_daily_sales_summary AS
SELECT 
    DATE_TRUNC('day', s.created_at) as sale_date,
    s.store_id,
    s.channel_id,
    COUNT(*) as total_sales,
    SUM(s.total_amount) as total_revenue,
    AVG(s.total_amount) as avg_ticket
FROM sales s 
WHERE s.sale_status_desc = 'COMPLETED'
GROUP BY DATE_TRUNC('day', s.created_at), s.store_id, s.channel_id;

CREATE UNIQUE INDEX ON mv_daily_sales_summary (sale_date, store_id, channel_id);

-- Refresh function for materialized views
CREATE OR REPLACE FUNCTION refresh_analytics_mv()
RETURNS void AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_daily_sales_summary;
    -- Add other materialized views as needed
END;
$$ LANGUAGE plpgsql;
```

## CI/CD Pipeline

### GitHub Actions Configuration

```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

env:
  REGISTRY: your-registry.com
  IMAGE_NAME: analytics-platform

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:14
        env:
          POSTGRES_PASSWORD: test_password
          POSTGRES_DB: test_db
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
      redis:
        image: redis:7
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
          cache-dependency-path: 'backend/package-lock.json'
      
      - name: Install backend dependencies
        working-directory: backend
        run: npm ci
      
      - name: Install frontend dependencies
        working-directory: frontend
        run: npm ci
      
      - name: Run backend tests
        working-directory: backend
        run: npm test
        env:
          DATABASE_URL: postgresql://postgres:test_password@localhost:5432/test_db
          REDIS_URL: redis://localhost:6379
          
      - name: Run frontend tests
        working-directory: frontend
        run: npm test -- --coverage --watchAll=false
      
      - name: Build backend
        working-directory: backend
        run: npm run build
      
      - name: Build frontend
        working-directory: frontend
        run: npm run build

  security-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Run Trivy vulnerability scanner
        uses: aquasecurity/trivy-action@master
        with:
          scan-type: 'fs'
          scan-ref: '.'
          format: 'sarif'
          output: 'trivy-results.sarif'
          
      - name: Upload Trivy scan results
        uses: github/codeql-action/upload-sarif@v2
        with:
          sarif_file: 'trivy-results.sarif'

  build-and-push:
    needs: [test, security-scan]
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-east-1
      
      - name: Login to Amazon ECR
        id: login-ecr
        uses: aws-actions/amazon-ecr-login@v1
      
      - name: Build, tag, and push backend image
        env:
          ECR_REGISTRY: ${{ steps.login-ecr.outputs.registry }}
          ECR_REPOSITORY: backend
          IMAGE_TAG: ${{ github.sha }}
        run: |
          docker build -t $ECR_REGISTRY/$ECR_REPOSITORY:$IMAGE_TAG -t $ECR_REGISTRY/$ECR_REPOSITORY:latest ./backend
          docker push $ECR_REGISTRY/$ECR_REPOSITORY:$IMAGE_TAG
          docker push $ECR_REGISTRY/$ECR_REPOSITORY:latest
      
      - name: Build, tag, and push frontend image
        env:
          ECR_REGISTRY: ${{ steps.login-ecr.outputs.registry }}
          ECR_REPOSITORY: frontend
          IMAGE_TAG: ${{ github.sha }}
        run: |
          docker build -t $ECR_REGISTRY/$ECR_REPOSITORY:$IMAGE_TAG -t $ECR_REGISTRY/$ECR_REPOSITORY:latest ./frontend
          docker push $ECR_REGISTRY/$ECR_REPOSITORY:$IMAGE_TAG
          docker push $ECR_REGISTRY/$ECR_REPOSITORY:latest

  deploy:
    needs: build-and-push
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-east-1
      
      - name: Deploy to ECS
        uses: aws-actions/amazon-ecs-deploy-task-definition@v1
        with:
          task-definition: ecs-task-definition.json
          service: analytics-service
          cluster: analytics-cluster
          wait-for-service-stability: true
```

### ECS Task Definition

```json
{
  "family": "analytics-platform",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "1024",
  "memory": "2048",
  "executionRoleArn": "arn:aws:iam::account:role/ecsTaskExecutionRole",
  "containerDefinitions": [
    {
      "name": "backend",
      "image": "your-registry.com/backend:latest",
      "portMappings": [
        {
          "containerPort": 3001,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {
          "name": "NODE_ENV",
          "value": "production"
        }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/analytics-platform",
          "awslogs-region": "us-east-1",
          "awslogs-stream-prefix": "backend"
        }
      },
      "healthCheck": {
        "command": [
          "CMD-SHELL",
          "curl -f http://localhost:3001/health || exit 1"
        ],
        "interval": 30,
        "timeout": 5,
        "retries": 3,
        "startPeriod": 60
      }
    }
  ]
}
```

## Monitoring e Observabilidade

### Prometheus Configuration

```yaml
# monitoring/prometheus.yml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

rule_files:
  - "alerts.yml"

scrape_configs:
  - job_name: 'backend'
    static_configs:
      - targets: ['backend:3001']
    metrics_path: '/metrics'
    scrape_interval: 30s

  - job_name: 'postgres'
    static_configs:
      - targets: ['postgres-exporter:9187']

  - job_name: 'redis'
    static_configs:
      - targets: ['redis-exporter:9121']

alerting:
  alertmanagers:
    - static_configs:
        - targets:
          - alertmanager:9093
```

### AlertManager Configuration

```yaml
# monitoring/alertmanager.yml
global:
  smtp_smarthost: 'smtp.gmail.com:587'
  smtp_from: 'alerts@analytics.platform.com'

route:
  group_by: ['alertname']
  group_wait: 10s
  group_interval: 10s
  repeat_interval: 1h
  receiver: 'web.hook'
  routes:
  - match:
      severity: critical
    receiver: 'critical-alerts'

receivers:
- name: 'web.hook'
  webhook_configs:
  - url: 'http://webhook:5000/alerts'
  
- name: 'critical-alerts'
  email_configs:
  - to: 'tech-team@analytics.platform.com'
    subject: '[CRITICAL] Analytics Platform Alert'
    body: |
      Alert: {{ .GroupLabels.alertname }}
      Summary: {{ range .Alerts }}{{ .Annotations.summary }}{{ end }}
      Description: {{ range .Alerts }}{{ .Annotations.description }}{{ end }}
```

### Grafana Dashboard

```json
{
  "dashboard": {
    "title": "Analytics Platform Dashboard",
    "panels": [
      {
        "title": "API Response Time",
        "type": "graph",
        "targets": [
          {
            "expr": "histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))",
            "legendFormat": "p95 Response Time"
          }
        ]
      },
      {
        "title": "Database Connections",
        "type": "graph",
        "targets": [
          {
            "expr": "pg_stat_database_numbackends",
            "legendFormat": "Active Connections"
          }
        ]
      },
      {
        "title": "Error Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(http_requests_total{status=~\"5..\"}[5m])",
            "legendFormat": "5xx Errors"
          }
        ]
      }
    ]
  }
}
```

## Segurança

### Security Headers Configuration

```javascript
// backend/src/middleware/security.js
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const securityMiddleware = {
  // Helmet configuration
  helmet: helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"],
      },
    },
    crossOriginEmbedderPolicy: false
  }),

  // Rate limiting
  apiLimiter: rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000, // limit each IP to 1000 requests per windowMs
    message: 'Too many requests from this IP',
    standardHeaders: true,
    legacyHeaders: false,
  }),

  loginLimiter: rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // limit each IP to 10 login requests per windowMs
    message: 'Too many login attempts from this IP',
    skipSuccessfulRequests: true,
  })
};

module.exports = securityMiddleware;
```

### Database Security

```sql
-- Security configurations
-- Create dedicated analytics user
CREATE USER analytics_app WITH PASSWORD 'secure_password';

-- Grant specific permissions
GRANT SELECT, INSERT, UPDATE ON sales TO analytics_app;
GRANT SELECT, INSERT, UPDATE ON product_sales TO analytics_app;
GRANT SELECT, INSERT, UPDATE ON customers TO analytics_app;
-- (continue for other necessary tables)

-- Deny direct access to sensitive tables
REVOKE ALL ON pg_stat_statements FROM analytics_app;

-- Enable row-level security
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;

-- Create policies for tenant isolation
CREATE POLICY sales_tenant_isolation ON sales
  FOR ALL TO analytics_app
  USING (brand_id = current_setting('app.current_tenant')::int);

-- Log security events
CREATE EXTENSION IF NOT EXISTS pgaudit;
ALTER SYSTEM SET pgaudit.log = 'all';
```

## Backup e Recovery

### Automated Backup Script

```bash
#!/scripts/backup.sh
#!/bin/bash

BACKUP_DIR="/backups/$(date +%Y-%m-%d)"
S3_BUCKET="analytics-backups"
DATABASE_URL="postgresql://admin:password@postgres:5432/analytics"

mkdir -p $BACKUP_DIR

echo "🗄️ Starting database backup..."

# Database backup
pg_dump $DATABASE_URL --verbose --clean --create \
  --format=custom \
  --file=$BACKUP_DIR/database_backup.dump

# Compress backup
gzip $BACKUP_DIR/database_backup.dump

# Upload to S3
aws s3 cp $BACKUP_DIR/database_backup.dump.gz \
  s3://$S3_BUCKET/database-backups/$(date +%Y%m%d)/

# Clean old backups (keep 30 days)
find /backups -type d -mtime +30 -exec rm -rf {} +

# Cleanup old S3 backups
aws s3 ls s3://$S3_BUCKET/database-backups/ | \
  while read -r line; do
    fileName=$(echo $line | awk '{print $4}')
    fileDate=$(echo $fileName | grep -o '[0-9]\{8\}')
    if [[ $(date -d "$fileDate" +%s) -lt $(date -d '30 days ago' +%s) ]]; then
      aws s3 rm s3://$S3_BUCKET/database-backups/$fileName
    fi
  done

echo "✅ Backup completed successfully"
```

### Health Check Script

```bash
#!/scripts/health-check.sh
#!/bin/bash

API_URL="https://analytics.platform.com/api/health"
TIMEOUT=30

# Check API health
response=$(curl -s -o /dev/null -w "%{http_code}" --max-time $TIMEOUT $API_URL)

if [ $response -eq 200 ]; then
  echo "✅ API is healthy"
  exit 0
else
  echo "❌ API is unhealthy (HTTP $response)"
  exit 1
fi
```

## Scaling Strategies

### Horizontal Scaling

```yaml
# kubernetes/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: analytics-backend
spec:
  replicas: 3
  selector:
    matchLabels:
      app: analytics-backend
  template:
    metadata:
      labels:
        app: analytics-backend
    spec:
      containers:
      - name: backend
        image: analytics-platform:latest
        ports:
        - containerPort: 3001
        resources:
          requests:
            memory: "512Mi"
            cpu: "250m"
          limits:
            memory: "1Gi"
            cpu: "500m"
        env:
        - name: NODE_ENV
          value: "production"
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: database-secret
              key: url
---
apiVersion: v1
kind: Service
metadata:
  name: analytics-backend-service
spec:
  selector:
    app: analytics-backend
  ports:
  - protocol: TCP
    port: 80
    targetPort: 3001
  type: ClusterIP
```

### Auto Scaling Configuration

```yaml
# kubernetes/hpa.yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: analytics-backend-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: analytics-backend
  minReplicas: 3
  maxReplicas: 20
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 300
      policies:
      - type: Percent
        value: 10
        periodSeconds: 60
    scaleUp:
      stabilizationWindowSeconds: 60
      policies:
      - type: Percent
        value: 100
        periodSeconds: 15
```

## Cost Optimization

### AWS Cost Management

```json
{
  "recommendations": {
    "compute": [
      {
        "service": "ECS",
        "action": "Right-size instances",
        "description": "Current CPU utilization is 35%, reduce instance size",
        "potential_savings": "$200/month"
      },
      {
        "service": "RDS",
        "action": "Use reserved instances",
        "description": "Consider 1-year reserved instances for predictable workloads",
        "potential_savings": "$150/month"
      }
    ],
    "storage": [
      {
        "service": "S3",
        "action": "Archive old logs",
        "description": "Move logs older than 30 days to Glacier",
        "potential_savings": "$50/month"
      }
    ]
  }
}
```

## Troubleshooting Guide

### Common Issues

1. **High Database CPU Usage**
   ```bash
   # Check long-running queries
   SELECT pid, now() - pg_stat_activity.query_start AS duration, query 
   FROM pg_stat_activity 
   WHERE (now() - pg_stat_activity.query_start) > interval '5 minutes';
   ```

2. **Memory Issues in Node.js**
   ```bash
   # Monitor memory usage
   node --max-old-space-size=1024 server.js
   ```

3. **Redis Connection Issues**
   ```bash
   # Test Redis connectivity
   redis-cli -h redis-host -p 6379 ping
   ```

### Performance Monitoring

```javascript
// backend/src/middleware/performance.js
const prometheus = require('prom-client');

// Custom metrics
const httpRequestDuration = new prometheus.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10]
});

const activeConnections = new prometheus.Gauge({
  name: 'active_database_connections',
  help: 'Number of active database connections'
});

module.exports = {
  httpRequestDuration,
  activeConnections
};
```

Este guia fornece uma base sólida para o deployment e operação da plataforma de analytics em produção, com foco em performance, segurança e escalabilidade.