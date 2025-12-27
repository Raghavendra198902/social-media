# 🧪 Test Your AI Features

## Quick AI Feature Tests

### 1. Test LLM Content Generation
```bash
# Generate content for LinkedIn
curl -X POST http://localhost:3000/api/v1/ai/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "platform": "linkedin",
    "userId": "your-user-id"
  }'
```

### 2. Test DALL-E 3 Image Generation
```bash
# Generate AI image
curl -X POST http://localhost:3000/api/v1/media/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "prompt": "A professional workspace with modern technology",
    "size": "1024x1024",
    "platform": "instagram"
  }'
```

### 3. Test Bulk AI Generation
```bash
# Generate for all platforms
curl -X POST http://localhost:3000/api/v1/ai/generate-all \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "userId": "your-user-id"
  }'
```

## Frontend AI Testing

### Via Dashboard
1. Go to http://localhost:3001/dashboard
2. Select platform (LinkedIn/X/Instagram)
3. Click "🤖 Generate AI Content"
4. Content appears instantly!

### Via Media Gallery
1. Go to http://localhost:3001/media
2. Enter custom prompt or leave empty
3. Click "🎨 Generate AI Image"
4. DALL-E 3 creates image!

## Check AI Services Status
```bash
# Check if OpenAI API key is configured
grep OPENAI_API_KEY .env

# View AI service logs
tail -f server.log | grep -E "(LLM|DALL-E|AI)"
```

## Expected AI Behavior

✅ **Content Generation**: 3-10 seconds
✅ **Image Generation**: 10-30 seconds  
✅ **Quality**: Professional, platform-optimized
✅ **Hashtags**: 5-10 relevant tags
✅ **Media**: High-quality images

## Troubleshooting

**Issue**: "API key not found"
**Fix**: Set `OPENAI_API_KEY` in `.env` file

**Issue**: "Rate limit exceeded"
**Fix**: Wait 60 seconds or upgrade OpenAI plan

**Issue**: "Generation timeout"
**Fix**: Check internet connection and OpenAI status
