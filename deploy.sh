#!/bin/bash

# CSS Battle Backend Deployment Script

set -e

echo "🚀 Starting CSS Battle Backend Deployment..."

# Check if environment variables are set
if [ -z "$JWT_SECRET" ] || [ -z "$MONGO_ROOT_USER" ] || [ -z "$MONGO_ROOT_PASSWORD" ]; then
    echo "❌ Error: Missing required environment variables"
    echo "Please set: JWT_SECRET, MONGO_ROOT_USER, MONGO_ROOT_PASSWORD"
    exit 1
fi

# Stop existing containers
echo "🛑 Stopping existing containers..."
docker-compose -f docker-compose.prod.yml down

# Pull latest images
echo "📦 Pulling latest images..."
docker-compose -f docker-compose.prod.yml pull

# Build and start services
echo "🔨 Building and starting services..."
docker-compose -f docker-compose.prod.yml up -d --build

# Check if services are running
echo "🔍 Checking service status..."
sleep 10

if docker-compose -f docker-compose.prod.yml ps | grep -q "Up"; then
    echo "✅ Deployment successful!"
    echo "🌐 Application is running on port 80"
    docker-compose -f docker-compose.prod.yml ps
else
    echo "❌ Deployment failed!"
    docker-compose -f docker-compose.prod.yml logs
    exit 1
fi

# Clean up unused images
echo "🧹 Cleaning up unused Docker images..."
docker image prune -f

echo "🎉 Deployment completed successfully!"
echo "📊 To view logs: docker-compose -f docker-compose.prod.yml logs -f"
echo "🔧 To stop services: docker-compose -f docker-compose.prod.yml down"