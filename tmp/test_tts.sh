#!/bin/bash

# 测试MiniMax TTS API
echo "测试MiniMax TTS API..."

# 从环境变量获取API Key
API_KEY="sk-api-pxezfFSqS3qboRaEEtj6f-mvG1gE46jqxvfXjog_FEf3e9fsfvDHYNVJvofqOVGKXF3CK-3lODTjH2oahyGl95OtDaNX8TpWc8c3pxkKvkhrq0wBCmFYid4"

echo "API Key前缀: ${API_KEY:0:20}..."

curl -s https://api.minimaxi.com/v1/t2a_v2 \
  -X POST \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "测试",
    "voice_id": "female-tianmei",
    "model": "speech-2.6-hd"
  }' | python3 -m json.tool 2>/dev/null || echo "API调用失败"
