#!/bin/bash

# Start All Servers Script
# Daily AI Social Media Platform

set -e

echo "🚀 Starting Daily AI Social Media Platform..."
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# 1. Start Docker services
echo -e "${YELLOW}📦 Starting Docker services (PostgreSQL & Redis)...${NC}"
docker-compose up -d postgres redis
sleep 3

# 2. Check Docker services
if docker-compose ps | grep -q "Up"; then
    echo -e "${GREEN}✅ Docker services started${NC}"
else
    echo -e "${RED}❌ Docker services failed to start${NC}"
    exit 1
fi

# 3. Start Backend
echo -e "${YELLOW}🔧 Starting Backend Server (Port 3000)...${NC}"
cd /home/rrd/MYS
if pgrep -f "node.*dist/main" > /dev/null; then
    echo -e "${YELLOW}⚠️  Backend already running${NC}"
else
    nohup npm start > server.log 2>&1 &
    echo "Backend PID: $!"
fi

# 4. Wait for backend
sleep 8
for i in {1..15}; do
    if curl -s http://localhost:3000/health > /dev/null 2>&1; then
        echo -e "${GREEN}✅ Backend is running${NC}"
        break
    fi
    if [ $i -eq 15 ]; then
        echo -e "${RED}❌ Backend failed to start${NC}"
        tail -20 server.log
        exit 1
    fi
    echo "Waiting for backend... ($i/15)"
    sleep 2
done

# 5. Start Frontend
echo -e "${YELLOW}🎨 Starting Frontend Server (Port 3001)...${NC}"
cd /home/rrd/MYS/frontend
if pgrep -f "next-server" > /dev/null; then
    echo -e "${YELLOW}⚠️  Frontend already running${NC}"
else
    nohup npm run dev > frontend.log 2>&1 &
    echo "Frontend PID: $!"
fi

# 6. Wait for frontend
sleep 8
for i in {1..15}; do
    if curl -s http://localhost:3001 > /dev/null 2>&1; then
        echo -e "${GREEN}✅ Frontend is running${NC}"
        break
    fi
    if [ $i -eq 15 ]; then
        echo -e "${RED}❌ Frontend failed to start${NC}"
        tail -20 frontend.log
        exit 1
    fi
    echo "Waiting for frontend... ($i/15)"
    sleep 2
done

# 7. Final Status
echo ""
echo -e "${GREEN}==================================${NC}"
echo -e "${GREEN}✅ All Servers Started Successfully!${NC}"
echo -e "${GREEN}==================================${NC}"
echo ""
echo "🌐 Services:"
echo "   - Backend:  http://localhost:3000"
echo "   - Frontend: http://localhost:3001"
echo "   - Health:   http://localhost:3000/health"
echo ""
echo "📊 Docker Services:"
docker-compose ps
echo ""
echo "📝 Logs:"
echo "   - Backend:  tail -f /home/rrd/MYS/server.log"
echo "   - Frontend: tail -f /home/rrd/MYS/frontend/frontend.log"
echo ""
echo "🛑 To stop all: ./stop-all.sh"
