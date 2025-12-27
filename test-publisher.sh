#!/bin/bash

echo "🚀 Testing Publisher Service"
echo "============================="
echo ""

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

# 1. Check publisher stats
echo -e "${BLUE}1️⃣ Publisher Statistics (before)${NC}"
curl -s http://localhost:3000/api/v1/publisher/stats | jq '.'
echo ""

# 2. Login
echo -e "${BLUE}2️⃣ Authenticating...${NC}"
LOGIN=$(curl -s -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user99@test.com","password":"Pass123456"}')

TOKEN=$(echo $LOGIN | jq -r '.token')
USER_ID=$(echo $LOGIN | jq -r '.user.id')

if [ "$TOKEN" == "null" ]; then
  echo -e "${YELLOW}⚠️  User not found${NC}"
  exit 1
fi

echo -e "${GREEN}✅ Authenticated as: $USER_ID${NC}"
echo ""

# 3. Test immediate publishing (LinkedIn)
echo -e "${BLUE}3️⃣ Publishing to LinkedIn (immediate)${NC}"
LINKEDIN_RESULT=$(curl -s -X POST http://localhost:3000/api/v1/publisher/publish-immediate \
  -H "Content-Type: application/json" \
  -d '{
    "contentId": "test-content-li",
    "platform": "linkedin",
    "userId": "'$USER_ID'",
    "content": {
      "body": "🚀 Excited to share insights on Cloud-Native Architecture!\n\nKey takeaways:\n• Microservices enable scalability\n• Containers simplify deployment\n• Kubernetes orchestrates it all\n\nWhat'\''s your favorite cloud-native tool?",
      "hashtags": ["#CloudNative", "#DevOps", "#Kubernetes", "#Microservices", "#Tech"]
    }
  }')

echo $LINKEDIN_RESULT | jq '.'
echo ""

# 4. Test immediate publishing (X/Twitter)
echo -e "${BLUE}4️⃣ Publishing to X (immediate)${NC}"
X_RESULT=$(curl -s -X POST http://localhost:3000/api/v1/publisher/publish-immediate \
  -H "Content-Type: application/json" \
  -d '{
    "contentId": "test-content-x",
    "platform": "x",
    "userId": "'$USER_ID'",
    "content": {
      "body": "🔥 Cloud-native is the future of scalable applications! Kubernetes + Microservices = ❤️",
      "hashtags": ["#CloudNative", "#DevOps", "#Kubernetes"]
    }
  }')

echo $X_RESULT | jq '.'
echo ""

# 5. Test immediate publishing (Instagram)
echo -e "${BLUE}5️⃣ Publishing to Instagram (immediate)${NC}"
IG_RESULT=$(curl -s -X POST http://localhost:3000/api/v1/publisher/publish-immediate \
  -H "Content-Type: application/json" \
  -d '{
    "contentId": "test-content-ig",
    "platform": "instagram",
    "userId": "'$USER_ID'",
    "content": {
      "body": "Transform your infrastructure with cloud-native technologies! 🚀\n\nSwipe to learn more ➡️",
      "hashtags": ["#CloudNative", "#DevOps", "#Kubernetes", "#Microservices", "#TechLife", "#CodingLife", "#SoftwareEngineering", "#CloudComputing", "#DeveloperCommunity", "#TechTips"],
      "media": ["https://example.com/image1.jpg"]
    }
  }')

echo $IG_RESULT | jq '.'
echo ""

# 6. Test queue-based publishing
echo -e "${BLUE}6️⃣ Queueing post for background processing${NC}"
QUEUE_RESULT=$(curl -s -X POST http://localhost:3000/api/v1/publisher/publish \
  -H "Content-Type: application/json" \
  -d '{
    "contentId": "test-content-queued",
    "platform": "linkedin",
    "userId": "'$USER_ID'",
    "content": {
      "body": "This post will be processed in the background queue!",
      "hashtags": ["#BackgroundJobs", "#QueueProcessing"]
    }
  }')

echo $QUEUE_RESULT | jq '.'
echo ""

# 7. Check updated stats
echo -e "${BLUE}7️⃣ Publisher Statistics (after)${NC}"
curl -s http://localhost:3000/api/v1/publisher/stats | jq '.'
echo ""

# 8. View published posts
echo -e "${BLUE}8️⃣ Recent Published Posts${NC}"
curl -s "http://localhost:3000/api/v1/publisher/published?limit=5" | jq '.[:3]'
echo ""

# 9. Test rate limiting
echo -e "${BLUE}9️⃣ Checking Rate Limits${NC}"
echo "LinkedIn:"
curl -s http://localhost:3000/api/v1/publisher/rate-limit/linkedin/$USER_ID | jq '.'
echo ""
echo "X:"
curl -s http://localhost:3000/api/v1/publisher/rate-limit/x/$USER_ID | jq '.'
echo ""
echo "Instagram:"
curl -s http://localhost:3000/api/v1/publisher/rate-limit/instagram/$USER_ID | jq '.'
echo ""

echo -e "${GREEN}✅ Publisher test complete!${NC}"
echo ""
echo "📝 Notes:"
echo "• All posts were published in SIMULATION mode"
echo "• Real OAuth integration required for actual publishing"
echo "• Queue-based publishing uses Bull with exponential backoff"
echo "• Rate limits are enforced per platform"
