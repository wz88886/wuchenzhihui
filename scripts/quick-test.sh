#!/bin/bash

echo "========================================"
echo "   密钥验证完整测试"
echo "========================================"
echo ""

# 测试密钥
TEST_KEY="WUCHEN-A7B2-C9D3-E4F5"

echo "📋 测试信息"
echo "----------------------------------------"
echo "测试密钥: $TEST_KEY"
echo "密钥长度: ${#TEST_KEY}"
echo ""

echo "🔍 步骤1: 检查密钥格式"
echo "----------------------------------------"
if [[ $TEST_KEY =~ ^WUCHEN-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$ ]]; then
    echo "✅ 密钥格式正确"
else
    echo "❌ 密钥格式错误"
    exit 1
fi
echo ""

echo "🌐 步骤2: 测试验证API"
echo "----------------------------------------"
echo "发送请求到: http://localhost:5000/api/keys/validate"

RESPONSE=$(curl -s -X POST "http://localhost:5000/api/keys/validate" \
  -H "Content-Type: application/json" \
  -d "{\"keyCode\": \"$TEST_KEY\"}")

echo "响应: $RESPONSE"
echo ""

# 检查响应
if echo "$RESPONSE" | grep -q '"valid":true'; then
    echo "✅ API验证成功"
    echo ""
    echo "📊 密钥详情"
    echo "----------------------------------------"
    TYPE=$(echo "$RESPONSE" | grep -o '"type":"[^"]*"' | cut -d'"' -f4)
    DURATION=$(echo "$RESPONSE" | grep -o '"durationDays":[0-9]*' | cut -d':' -f2)
    echo "类型: $TYPE"
    echo "有效期: $DURATION 天"
else
    echo "❌ API验证失败"
    echo ""
    echo "错误原因:"
    if echo "$RESPONSE" | grep -q '"code":"KEY_NOT_FOUND"'; then
        echo "- 密钥不存在于数据库"
    elif echo "$RESPONSE" | grep -q '"code":"KEY_ALREADY_USED"'; then
        echo "- 密钥已被使用"
    elif echo "$RESPONSE" | grep -q '"code":"KEY_EXPIRED"'; then
        echo "- 密钥已过期"
    else
        echo "- 未知错误"
    fi
    exit 1
fi

echo ""
echo "========================================"
echo "   测试完成 ✅"
echo "========================================"
echo ""
echo "💡 下一步："
echo "1. 访问: http://localhost:5000/activate-key"
echo "2. 登录您的账号"
echo "3. 输入密钥: $TEST_KEY"
echo "4. 点击验证并激活"
echo ""
echo "或者使用调试页面："
echo "http://localhost:5000/debug-key"
