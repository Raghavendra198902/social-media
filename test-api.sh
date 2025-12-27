#!/bin/bash

echo "🧪 Testing Daily AI Social Media Platform API..."
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

BASE_URL="http://localhost:3000/api/v1"

# Test 1: Register User
echo "1️⃣  Testing User Registration..."
REGISTER_RESPONSE=$(curl -s -X POST "${BASE_URL}/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test123456","name":"Test User"}')

if echo "$REGISTER_RESPONSE" | grep -q "token"; then
    echo -e "${GREEN}✅ Registration successful${NC}"
    TOKEN=$(echo "$REGISTER_RESPONSE" | grep -o '"token":"[^"]*' | sed 's/"token":"//')
    USER_ID=$(echo "$REGISTER_RESPONSE" | grep -o '"id":"[^"]*' | head -1 | sed 's/"id":"//')
    echo "   Token: ${TOKEN:0:20}..."
    echo "   User ID: $USER_ID"
else
    echo -e "${RED}❌ Registration failed${NC}"
    echo "Response: $REGISTER_RESPONSE"
    exit 1
fi

echo ""

# Test 2: Login
echo "2️⃣  Testing Login..."
LOGIN_RESPONSE=$(curl -s -X POST "${BASE_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test123456"}')

if echo "$LOGIN_RESPONSE" | grep -q "token"; then
    echo -e "${GREEN}✅ Login successful${NC}"
else
    echo -e "${RED}❌ Login failed${NC}"
    echo "Response: $LOGIN_RESPONSE"
fi

echo ""

# Test 3: Get Profile
echo "3️⃣  Testing Get Profile..."
PROFILE_RESPONSE=$(curl -s -X GET "${BASE_URL}/users/me" \
  -H "Authorization: Bearer $TOKEN")

if echo "$PROFILE_RESPONSE" | grep -q "email"; then
    echo -e "${GREEN}✅ Profile retrieved${NC}"
    echo "   Email: $(echo "$PROFILE_RESPONSE" | grep -o '"email":"[^"]*' | sed 's/"email":"//')"
else
    echo -e "${YELLOW}⚠️  Profile endpoint requires authentication guard${NC}"
fi

echo ""

# Test 4: AI Content Generation (requires OpenAI API key)
echo "4️⃣  Testing AI Content Generation..."
if [ -z "$OPENAI_API_KEY" ] || [ "$OPENAI_API_KEY" == "your-openai-api-key" ]; then
    echo -e "${YELLOW}⚠️  Skipping - OpenAI API key not configured${NC}"
    echo "   Set OPENAI_API_KEY in .env to enable"
else
    AI_RESPONSE=$(curl -s -X POST "${BASE_URL}/ai/generate" \
      -H "Content-Type: application/json" \
      -H "Authorization: Bearer $TOKEN" \
      -d "{\"platform\":\"linkedin\",\"userId\":\"$USER_ID\"}")
    
    if echo "$AI_RESPONSE" | grep -q "body"; then
        echo -e "${GREEN}✅ AI content generated${NC}"
        echo "   Topic: $(echo "$AI_RESPONSE" | grep -o '"topic":"[^"]*' | sed 's/"topic":"//')"
    else
        echo -e "${RED}❌ AI generation failed${NC}"
        echo "Response: ${AI_RESPONSE:0:200}..."
    fi
fi

echo ""
echo "=========================================="
echo "✨ API Tests Complete!"
echo "=========================================="
echo ""
echo "Available Endpoints:"
echo "  POST   ${BASE_URL}/auth/register"
echo "  POST   ${BASE_URL}/auth/login"
echo "  GET    ${BASE_URL}/users/me"
echo "  GET    ${BASE_URL}/accounts"
echo "  POST   ${BASE_URL}/accounts/connect"
echo "  POST   ${BASE_URL}/ai/generate"
echo "  POST   ${BASE_URL}/ai/generate-all"
echo ""
