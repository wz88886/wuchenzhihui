# 多人同时使用的限流解决方案

## 问题背景

你的网站要给多人使用，如果有20个人同时使用，即使每个用户都控制了请求频率，总体请求量还是会触发限流。这是一个真实的业务场景问题。

## 解决方案总览

我为你提供了**4个层次的解决方案**，从简单到复杂，可以根据你的实际需求选择：

### 方案1：多API密钥轮换（最推荐）⭐⭐⭐
**适合场景：10-50人同时使用**

**原理：**
- 配置多个豆包API密钥
- 系统自动轮换使用不同密钥
- 某个密钥限流后自动切换到其他密钥
- 限流的密钥15分钟后自动恢复

**实现文件：**
- `src/app/api/generate/video/doubao-seedance/route-multi-key.ts`
- `.env.multi-key.example`

**配置方法：**
```bash
# 在 .env.local 中配置多个API密钥
DOUBAO_API_KEY_1=密钥1
DOUBAO_API_KEY_2=密钥2
DOUBAO_API_KEY_3=密钥3
# ... 可以配置最多10个
```

**优势：**
- ✅ 不改变用户使用体验
- ✅ 自动切换，无需手动干预
- ✅ 提高并发能力 3-10 倍
- ✅ 配置简单

**容量估算：**
- 3个密钥：支持约 1.5-2.5 请求/秒
- 5个密钥：支持约 2.5-4 请求/秒
- 10个密钥：支持约 5-8 请求/秒

---

### 方案2：请求队列管理
**适合场景：防止短时间内大量请求**

**原理：**
- 所有请求进入队列
- 系统自动控制请求频率
- 避免短时间内大量请求触发限流

**实现：**
已集成在 `route-multi-key.ts` 中

**优势：**
- ✅ 平滑请求流量
- ✅ 避免突发流量
- ✅ 用户无需手动控制频率

**缺点：**
- ❌ 高峰期用户需要等待

---

### 方案3：用户配额管理 ⭐⭐⭐
**适合场景：公共网站，防止滥用**

**原理：**
- 限制每个用户每天的使用次数
- 支持不同等级用户有不同配额
- 防止恶意用户频繁请求

**实现文件：**
- `src/lib/quota-manager.ts`

**配额配置：**
```typescript
FREE: 每天 10 个视频
BASIC: 每天 50 个视频
PREMIUM: 每天 200 个视频
ENTERPRISE: 每天 1000 个视频
```

**优势：**
- ✅ 公平分配资源
- ✅ 防止滥用
- ✅ 支持付费升级
- ✅ 可以控制成本

**实现示例：**
```typescript
import quotaManager, { UserTier } from './quota-manager';

// 检查配额
const { hasQuota, remaining } = quotaManager.hasQuota(userId, UserTier.FREE);
if (!hasQuota) {
  return NextResponse.json({
    error: '今日配额已用完',
    remaining: 0,
  });
}

// 使用配额
const { success, remaining } = quotaManager.useQuota(userId, UserTier.FREE);
```

---

### 方案4：多服务负载均衡 ⭐⭐⭐⭐
**适合场景：50+人同时使用，生产环境**

**原理：**
- 同时使用多个视频生成服务
- 自动选择最佳服务
- 某个服务限流自动切换到其他服务

**实现文件：**
- `src/lib/video-service-manager.ts`

**支持的服务：**
1. 豆包Seedance（高质量，有限流）
2. 海螺视频（高配额，推荐）
3. VIDU视频（高质量）

**优势：**
- ✅ 最高的可用性
- ✅ 不会因为单一服务限流而停止服务
- ✅ 自动选择最优服务
- ✅ 支持大规模并发

**实现示例：**
```typescript
import serviceManager, { VideoService } from './video-service-manager';

// 获取最佳服务
const bestService = serviceManager.getBestService();

if (!bestService) {
  return NextResponse.json({
    error: '所有服务都不可用',
  }, { status: 503 });
}

// 根据服务调用对应的API
switch (bestService) {
  case VideoService.DOUBAO:
    result = await callDoubaoAPI(...);
    break;
  case VideoService.HAICHUO:
    result = await callHaichuoAPI(...);
    break;
  case VideoService.VIDU:
    result = await callViduAPI(...);
    break;
}

// 记录使用
serviceManager.recordUsage(bestService, responseTime, success);
```

---

## 完整实施步骤

### 第一步：配置多个API密钥（必需）

1. 复制配置文件：
```bash
cp .env.multi-key.example .env.local
```

2. 填写你的API密钥：
```bash
DOUBAO_API_KEY_1=你的第一个密钥
DOUBAO_API_KEY_2=你的第二个密钥
DOUBAO_API_KEY_3=你的第三个密钥
```

3. 替换现有的路由文件：
```bash
# 备份旧文件
mv src/app/api/generate/video/doubao-seedance/route.ts src/app/api/generate/video/doubao-seedance/route.ts.backup

# 使用新的多密钥版本
mv src/app/api/generate/video/doubao-seedance/route-multi-key.ts src/app/api/generate/video/doubao-seedance/route.ts
```

### 第二步：添加用户配额管理（推荐）

在你的API路由中添加配额检查：

```typescript
import quotaManager, { UserTier } from '@/lib/quota-manager';

export async function POST(request: NextRequest) {
  // 获取用户ID（需要实现用户认证）
  const userId = request.headers.get('x-user-id') || 'anonymous';

  // 检查配额
  const { hasQuota, remaining } = quotaManager.hasQuota(userId, UserTier.FREE);
  if (!hasQuota) {
    return NextResponse.json({
      error: '今日配额已用完',
      remaining: 0,
      message: '免费用户每天可生成10个视频，请明天再试或升级会员',
    }, { status: 429 });
  }

  // 使用配额
  quotaManager.useQuota(userId, UserTier.FREE);

  // 继续处理视频生成请求...
}
```

### 第三步：添加多服务负载均衡（生产环境必需）

```typescript
import serviceManager, { VideoService } from '@/lib/video-service-manager';

export async function POST(request: NextRequest) {
  // 获取最佳服务
  const bestService = serviceManager.getBestService();

  if (!bestService) {
    return NextResponse.json({
      error: '所有服务都不可用，请稍后重试',
      tips: [
        '建议等待 15-30 分钟',
        '可以使用海螺视频或VIDU视频',
      ],
    }, { status: 503 });
  }

  // 根据选择的服务调用对应的API
  let result;
  switch (bestService) {
    case VideoService.DOUBAO:
      result = await generateWithDoubao(...);
      break;
    case VideoService.HAICHUO:
      result = await generateWithHaichuo(...);
      break;
    case VideoService.VIDU:
      result = await generateWithVidu(...);
      break;
  }

  return NextResponse.json({ result, service: bestService });
}
```

---

## 容量规划

### 小型应用（10-20人）
- **方案**：多API密钥轮换（3-5个密钥）+ 用户配额管理
- **预期容量**：2-4 请求/秒
- **每日容量**：约 100-200 个视频

### 中型应用（50-100人）
- **方案**：多API密钥轮换（5-10个密钥）+ 用户配额管理 + 多服务负载均衡
- **预期容量**：5-8 请求/秒
- **每日容量**：约 500-1000 个视频

### 大型应用（200+人）
- **方案**：多服务负载均衡（海螺为主，豆包为辅）+ 用户配额管理 + Redis集群
- **预期容量**：10-20 请求/秒
- **每日容量**：约 2000-5000 个视频

### 企业级应用（1000+人）
- **方案**：专业的API管理平台 + 负载均衡 + CDN + Redis集群 + 消息队列
- **预期容量**：50+ 请求/秒
- **每日容量**：10000+ 个视频

---

## 成本优化建议

### 1. 优先使用海螺视频
- 海螺视频限流宽松
- 成本相对较低
- 适合日常使用

### 2. 豆包用于高质量场景
- 豆包视频质量高
- 用于付费用户或特殊需求
- 通过多密钥提高并发

### 3. 用户配额分级
- 免费用户：每天10个，使用海螺
- 付费用户：每天50个，可以使用豆包
- VIP用户：每天200个，优先使用豆包

### 4. 批量生成优化
- 批量生成使用队列
- 避免高峰期
- 分时段处理

---

## 实施建议

### 最小可行方案（MVP）
1. 配置3个豆包API密钥
2. 使用 `route-multi-key.ts`
3. 添加基本的用户配额（免费用户每天10个）

**耗时：** 1-2小时
**支持用户：** 10-20人同时使用

### 标准方案
1. 配置5-10个豆包API密钥
2. 使用 `route-multi-key.ts`
3. 实施用户配额管理（分级）
4. 添加海螺视频作为备用

**耗时：** 1-2天
**支持用户：** 50-100人同时使用

### 企业方案
1. 多服务负载均衡
2. Redis集群存储状态
3. 用户配额+付费体系
4. 监控和告警系统
5. 自动扩缩容

**耗时：** 1-2周
**支持用户：** 500+人同时使用

---

## 常见问题

### Q1: 如何获取多个豆包API密钥？
**A:**
- 注册多个豆包账号（每个账号有自己的密钥）
- 联系豆包技术支持申请多个密钥
- 使用代理服务轮换使用不同账号

### Q2: 如果没有多个密钥怎么办？
**A:**
- 优先使用海螺视频和VIDU视频
- 实施用户配额管理
- 限制并发用户数量
- 引导用户在低峰期使用

### Q3: 如何确保公平性？
**A:**
- 实施用户配额管理
- 每个用户独立计数
- 不同等级不同配额
- 限制恶意用户

### Q4: 如何处理高峰期？
**A:**
- 使用队列平滑流量
- 自动切换到备用服务
- 引导用户错峰使用
- 实施优先级队列（付费用户优先）

### Q5: 监控和运维
**A:**
- 实时监控API密钥状态
- 监控队列长度
- 监控服务可用性
- 设置告警机制
- 定期生成使用报告

---

## 总结

**核心要点：**
1. ✅ 多API密钥是最直接有效的方案
2. ✅ 用户配额管理是必需的（防止滥用）
3. ✅ 多服务负载均衡是生产环境的保障
4. ✅ 海螺视频是最佳的备用方案

**实施路径：**
```
第一阶段（MVP）：3个密钥 + 基本配额
   ↓
第二阶段（标准）：10个密钥 + 分级配额 + 海螺备用
   ↓
第三阶段（企业）：多服务负载均衡 + Redis集群 + 监控告警
```

**关键成功因素：**
- 合理的配额管理
- 多密钥配置
- 备用服务切换
- 良好的用户体验（清晰的错误提示）

---

*最后更新：2026-01-18*
*版本：1.0*
