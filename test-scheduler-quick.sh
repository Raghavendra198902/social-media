#!/bin/bash

echo "📊 Daily Scheduler - Quick Test Guide"
echo "======================================"
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check server
echo -e "${BLUE}Checking server status...${NC}"
if ! curl -s http://localhost:3000/api/v1/scheduler/stats > /dev/null; then
    echo -e "${YELLOW}⚠️  Server not running. Start with: npm run start:dev${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Server is running${NC}"
echo ""

# 1. Get stats
echo -e "${BLUE}1️⃣ Current Scheduler Statistics${NC}"
curl -s http://localhost:3000/api/v1/scheduler/stats | jq '.'
echo ""

# 2. Login
echo -e "${BLUE}2️⃣ Logging in...${NC}"
LOGIN=$(curl -s -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user99@test.com","password":"Pass123456"}')

TOKEN=$(echo $LOGIN | jq -r '.token')
USER_ID=$(echo $LOGIN | jq -r '.user.id')

if [ "$TOKEN" == "null" ]; then
  echo -e "${YELLOW}⚠️  User not found. Create one first:${NC}"
  echo "curl -X POST http://localhost:3000/api/v1/auth/register \\"
  echo "  -H 'Content-Type: application/json' \\"
  echo "  -d '{\"email\":\"user99@test.com\",\"password\":\"Pass123456\",\"name\":\"Test User\"}'"
  exit 1
fi

echo -e "${GREEN}✅ Logged in as: $USER_ID${NC}"
echo ""

# 3. Generate content
echo -e "${BLUE}3️⃣ Generating daily content (3 platforms)...${NC}"
RESULT=$(curl -s -X POST http://localhost:3000/api/v1/scheduler/generate/$USER_ID \
  -H "Authorization: Bearer $TOKEN")

echo $RESULT | jq '.'
echo ""

# Check if OpenAI key is needed
if echo $RESULT | grep -q "Generated 0 posts"; then
  echo -e "${YELLOW}⚠️  No posts generated - OpenAI API key required${NC}"
  echo "To enable AI content generation:"
  echo "1. Add to .env: OPENAI_API_KEY=sk-your-key-here"
  echo "2. Restart server: npm run start:dev"
  echo ""
  echo "Note: The scheduler is working! It just needs OpenAI to generate content."
  echo ""
fi

# 4. Updated stats
echo -e "${BLUE}4️⃣ Updated Statistics${NC}"
curl -s http://localhost:3000/api/v1/scheduler/stats | jq '.'
echo ""

# 5. Pending posts
echo -e "${BLUE}5️⃣ Pending Posts (first 3)${NC}"
curl -s http://localhost:3000/api/v1/scheduler/pending | jq '.[:3]'
echo ""

# 6. Manual triggers
echo -e "${BLUE}6️⃣ Available Manual Triggers${NC}"
echo "• Trigger daily generation: POST /api/v1/scheduler/trigger-daily"
echo "• Process pending posts:   POST /api/v1/scheduler/process-pending"
echo ""

echo -e "${GREEN}✅ Test complete!${NC}"
echo ""
echo "📝 Next steps:"
echo "1. Add OpenAI API key to enable content generation"
echo "2. The cron jobs will run automatically:"
echo "   - Daily generation: 9:00 AM every day"
echo "   - Process pending:  Every 5 minutes"
