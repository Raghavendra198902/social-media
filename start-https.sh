#!/bin/bash

echo "🚀 Starting Daily AI Social Media Platform with HTTPS..."
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Kill existing processes
echo -e "${YELLOW}Stopping existing processes...${NC}"
pkill -f "nest start" 2>/dev/null
pkill -f "node server.js" 2>/dev/null
sleep 2

# Start Backend with HTTPS
echo -e "${BLUE}Starting Backend (HTTPS)...${NC}"
cd /home/rrd/MYS
npm run build > /dev/null 2>&1
PORT=3002 node dist/main.js > backend-https.log 2>&1 &
BACKEND_PID=$!
echo "Backend PID: $BACKEND_PID"
sleep 5

# Check if backend started
if ps -p $BACKEND_PID > /dev/null; then
    echo -e "${GREEN}✓ Backend started successfully${NC}"
else
    echo -e "${YELLOW}⚠ Backend may have issues, check backend-https.log${NC}"
fi

# Start Frontend with HTTPS
echo -e "${BLUE}Starting Frontend (HTTPS)...${NC}"
cd /home/rrd/MYS/frontend
PORT=3001 npm run dev:https > frontend-https.log 2>&1 &
FRONTEND_PID=$!
echo "Frontend PID: $FRONTEND_PID"
sleep 5

# Check if frontend started
if ps -p $FRONTEND_PID > /dev/null; then
    echo -e "${GREEN}✓ Frontend started successfully${NC}"
else
    echo -e "${YELLOW}⚠ Frontend may have issues, check frontend/frontend-https.log${NC}"
fi

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}   Application Started Successfully!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "${BLUE}📱 Access from your device:${NC}"
echo ""
echo -e "  Frontend: ${GREEN}https://192.168.1.9:3001${NC}"
echo -e "  Backend:  ${GREEN}https://192.168.1.9:3002${NC}"
echo -e "  API Docs: ${GREEN}https://192.168.1.9:3002/api${NC}"
echo ""
echo -e "${BLUE}💻 Access from this machine:${NC}"
echo ""
echo -e "  Frontend: ${GREEN}https://localhost:3001${NC}"
echo -e "  Backend:  ${GREEN}https://localhost:3002${NC}"
echo ""
echo -e "${YELLOW}⚠️  Certificate Warning:${NC}"
echo -e "  Your browser will show a security warning because"
echo -e "  we're using a self-signed certificate. Click 'Advanced'"
echo -e "  and 'Proceed' to continue."
echo ""
echo -e "${BLUE}📋 Demo Login:${NC}"
echo -e "  Email:    ${GREEN}demo@example.com${NC}"
echo -e "  Password: ${GREEN}Demo123456${NC}"
echo ""
echo -e "${YELLOW}📊 Logs:${NC}"
echo -e "  Backend:  tail -f /home/rrd/MYS/backend-https.log"
echo -e "  Frontend: tail -f /home/rrd/MYS/frontend/frontend-https.log"
echo ""
echo -e "${GREEN}========================================${NC}"
