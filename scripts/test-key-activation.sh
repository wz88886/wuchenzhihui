#!/bin/bash

# 密钥激活测试脚本

echo "================================"
echo "  密钥激活功能测试"
echo "================================"
echo ""

# 测试密钥
TEST_KEY="WUCHEN-A7B2-C9D3-E4F5"
API_URL="http://localhost:5000"

echo "1. 测试密钥验证接口..."
echo "密钥: $TEST_KEY"
echo ""

RESPONSE=$(curl -s -X POST "$API_URL/api/keys/validate" \
  -H "Content-Type: application/json" \
  -d "{\"keyCode\": \"$TEST_KEY\"}")

echo "响应: $RESPONSE"
echo ""

# 检查响应
if echo "$RESPONSE" | grep -q '"valid":true'; then
  echo "✅ 密钥验证成功！"
  echo ""
  TYPE=$(echo "$RESPONSE" | grep -o '"type":"[^"]*"' | cut -d'"' -f4)
  DURATION=$(echo "$RESPONSE" | grep -o '"durationDays":[0-9]*' | cut -d':' -f2)
  echo "密钥类型: $TYPE"
  echo "有效期: $DURATION 天"
else
  echo "❌ 密钥验证失败"
  echo "请检查密钥是否在数据库中"
fi

echo ""
echo "================================"
echo "  测试完成"
echo "================================"
