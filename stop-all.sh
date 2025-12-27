#!/bin/bash

# Stop All Servers Script

echo "🛑 Stopping Daily AI Social Media Platform..."

# Kill backend
pkill -f "node.*dist/main" && echo "✅ Backend stopped" || echo "⚠️  Backend not running"

# Kill frontend
pkill -f "next-server" && echo "✅ Frontend stopped" || echo "⚠️  Frontend not running"

# Stop Docker services
docker-compose down && echo "✅ Docker services stopped" || echo "⚠️  Docker services not running"

echo ""
echo "✅ All services stopped"
