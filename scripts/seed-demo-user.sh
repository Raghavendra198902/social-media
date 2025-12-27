#!/bin/bash

# Seed Demo User for Daily AI Social Media Platform
# This script creates the demo user account

BACKEND_URL="http://localhost:3000/api/v1"
DEMO_EMAIL="demo@example.com"
DEMO_PASSWORD="Demo123456"
DEMO_NAME="Demo User"

echo "🌱 Seeding demo user..."
echo ""

# Try to register the demo user
RESPONSE=$(curl -s -X POST "$BACKEND_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$DEMO_EMAIL\",\"password\":\"$DEMO_PASSWORD\",\"name\":\"$DEMO_NAME\"}" 2>&1)

# Check if successful or if user already exists
if echo "$RESPONSE" | grep -q "\"email\":\"$DEMO_EMAIL\""; then
  echo "✅ Demo user created successfully!"
  echo ""
  echo "Demo Credentials:"
  echo "  Email: $DEMO_EMAIL"
  echo "  Password: $DEMO_PASSWORD"
  echo ""
  echo "🚀 You can now use the 'Try Demo User' button on the login page!"
elif echo "$RESPONSE" | grep -q "already exists"; then
  echo "ℹ️  Demo user already exists"
  echo ""
  echo "Demo Credentials:"
  echo "  Email: $DEMO_EMAIL"
  echo "  Password: $DEMO_PASSWORD"
  echo ""
  echo "🚀 The 'Try Demo User' button is ready to use!"
else
  echo "❌ Failed to create demo user"
  echo "Response: $RESPONSE"
  exit 1
fi

# Verify login works
echo ""
echo "🔐 Verifying demo login..."
LOGIN_RESPONSE=$(curl -s -X POST "$BACKEND_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$DEMO_EMAIL\",\"password\":\"$DEMO_PASSWORD\"}" 2>&1)

if echo "$LOGIN_RESPONSE" | grep -q "\"token\":"; then
  echo "✅ Demo login verified successfully!"
  echo ""
  echo "🎉 Demo user is ready!"
  echo "   Visit: http://localhost:3001/login"
else
  echo "⚠️  Demo user created but login verification failed"
  echo "Response: $LOGIN_RESPONSE"
fi
