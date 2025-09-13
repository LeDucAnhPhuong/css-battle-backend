# Docker Deployment Guide

## Cấu trúc Docker

### Dockerfile
- Multi-stage build để tối ưu image size
- Security: Non-root user
- Health check tích hợp
- Production-ready configuration

### Docker Compose Services
- **app**: NestJS application
- **mongo**: MongoDB database with authentication
- **nginx**: Reverse proxy với SSL support

## Triển khai Development

```bash
# Clone repository
git clone <repository-url>
cd css-battle-backend

# Copy environment variables
cp .env.example .env

# Start development services
docker-compose up -d

# View logs
docker-compose logs -f app
```

## Triển khai Production trên VPS

### 1. Chuẩn bị VPS

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo apt install docker-compose-plugin

# Add user to docker group
sudo usermod -aG docker $USER
newgrp docker
```

### 2. Setup Environment Variables

```bash
# Create environment file
export JWT_SECRET="your-super-secure-jwt-secret-key-here"
export MONGO_ROOT_USER="admin"
export MONGO_ROOT_PASSWORD="your-secure-mongo-password"
```

### 3. Deploy

```bash
# Make deploy script executable
chmod +x deploy.sh

# Run deployment
./deploy.sh
```

### 4. SSL Certificate (Optional)

```bash
# Install Certbot
sudo apt install certbot

# Get SSL certificate
sudo certbot certonly --standalone -d your-domain.com

# Copy certificates
sudo mkdir -p ssl
sudo cp /etc/letsencrypt/live/your-domain.com/fullchain.pem ssl/
sudo cp /etc/letsencrypt/live/your-domain.com/privkey.pem ssl/

# Update nginx.conf to uncomment SSL lines
```

## API Endpoints

- **POST** `/auth/register` - Đăng ký
- **POST** `/auth/login` - Đăng nhập  
- **GET** `/auth/users` - Danh sách users (Admin only)

## Monitoring

```bash
# View all services status
docker-compose -f docker-compose.prod.yml ps

# View application logs
docker-compose -f docker-compose.prod.yml logs -f app

# View MongoDB logs
docker-compose -f docker-compose.prod.yml logs -f mongo

# View Nginx logs
docker-compose -f docker-compose.prod.yml logs -f nginx
```

## Database Management

```bash
# Access MongoDB shell
docker exec -it css-battle-mongo-prod mongosh -u admin -p

# Backup database
docker exec css-battle-mongo-prod mongodump --db css-battle --out /backup

# Restore database
docker exec css-battle-mongo-prod mongorestore /backup
```

## Scaling & Performance

### Horizontal Scaling
```yaml
# In docker-compose.prod.yml
app:
  deploy:
    replicas: 3
```

### Resource Limits
```yaml
app:
  deploy:
    resources:
      limits:
        cpus: '0.5'
        memory: 512M
```

## Security Best Practices

1. **Firewall**: Chỉ mở port 80, 443
2. **MongoDB**: Enable authentication
3. **JWT**: Sử dụng strong secret key
4. **SSL**: Always use HTTPS in production
5. **Updates**: Regularly update Docker images

## Troubleshooting

### Common Issues

```bash
# Container won't start
docker-compose -f docker-compose.prod.yml logs app

# MongoDB connection issues
docker exec -it css-battle-mongo-prod mongosh

# Nginx configuration test
docker exec css-battle-nginx-prod nginx -t

# Rebuild specific service
docker-compose -f docker-compose.prod.yml up -d --build app
```

### Health Checks

```bash
# Check application health
curl http://localhost/health

# Check all services
docker-compose -f docker-compose.prod.yml ps
```