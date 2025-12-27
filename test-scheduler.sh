#!/bin/bash

echo "🧪 Testing Daily Scheduler Service"
echo "=================================="
echo ""

# Get JWT token
echo "1️⃣ Logging in..."
LOGIN_RESPONSE=$(curl -s -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user99@test.com","password":"Pass123456"}')

TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.token')
USER_ID=$(echo $LOGIN_RESPONSE | jq -r '.user.id')

if [ "$TOKEN" == "null" ]; then
  echo "❌ Login failed"
  exit 1
fi

echo "✅ Logged in as $USER_ID"
echo ""

# Check scheduler stats (before)
echo "2️⃣ Checking scheduler stats (before)..."
curl -s http://localhost:3000/api/v1/scheduler/stats | jq '.'
echo ""

# Generate content
echo "3️⃣ Generating daily content for user..."
GENERATE_RESPONSE=$(curl -s -X POST http://localhost:3000/api/v1/scheduler/generate/$USER_ID \
  -H "Authorization: Bearer $TOKEN")

echo $GENERATE_RESPONSE | jq '.'
echo ""

# Check stats again
echo "4️⃣ Checking scheduler stats (after)..."
curl -s http://localhost:3000/api/v1/scheduler/stats | jq '.'
echo ""

# View pending posts
echo "5️⃣ Viewing pending posts..."
curl -s http://localhost:3000/api/v1/scheduler/pending | jq '.[:2]'
echo ""

echo "✅ Scheduler test complete!"
