# 视频生成 API 接口集成指南

本文档说明了为文生视频和图生视频功能预留的 API 接口，方便后期接入视频生成模型。

## API 接口列表

### 1. 文生视频 API

**接口地址**: `POST /api/generate/video/text-to-video`

**文件位置**: `src/app/api/generate/video/text-to-video/route.ts`

**请求参数**:

| 参数名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| prompt | string | 是 | - | 视频生成提示词 |
| duration | number | 否 | 5 | 视频时长（秒） |
| fps | number | 否 | 24 | 帧率 |
| resolution | string | 否 | 720p | 分辨率（720p/1080p/4k） |

**请求示例**:

```json
{
  "prompt": "生成一个美丽的日落场景，海浪拍打沙滩",
  "duration": 5,
  "fps": 24,
  "resolution": "1080p"
}
```

**响应示例（开发中）**:

```json
{
  "error": "文生视频功能开发中，敬请期待！",
  "message": "API接口已预留，后期可直接接入视频生成模型",
  "receivedParams": {
    "prompt": "生成一个美丽的日落场景，海浪拍打沙滩",
    "duration": 5,
    "fps": 24,
    "resolution": "1080p"
  }
}
```

**响应示例（正式接入后）**:

```json
{
  "success": true,
  "videoUrl": "https://example.com/videos/generated_123.mp4",
  "duration": 5,
  "fps": 24,
  "resolution": "1080p"
}
```

---

### 2. 图生视频 API

**接口地址**: `POST /api/generate/video/image-to-video`

**文件位置**: `src/app/api/generate/video/image-to-video/route.ts`

**请求参数**:

| 参数名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| prompt | string | 是 | - | 视频生成提示词 |
| referenceImage | string | 是 | - | 参考图片（Base64 或 URL） |
| duration | number | 否 | 5 | 视频时长（秒） |
| fps | number | 否 | 24 | 帧率 |
| resolution | string | 否 | 720p | 分辨率（720p/1080p/4k） |

**请求示例**:

```json
{
  "prompt": "让这张图片动起来，风吹过草地",
  "referenceImage": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/...",
  "duration": 5,
  "fps": 24,
  "resolution": "720p"
}
```

或使用图片 URL:

```json
{
  "prompt": "让这张图片动起来，风吹过草地",
  "referenceImage": "https://example.com/images/reference.jpg",
  "duration": 5,
  "fps": 24
}
```

**响应示例（开发中）**:

```json
{
  "error": "图生视频功能开发中，敬请期待！",
  "message": "API接口已预留，后期可直接接入视频生成模型",
  "receivedParams": {
    "prompt": "让这张图片动起来，风吹过草地",
    "hasReferenceImage": true,
    "duration": 5,
    "fps": 24,
    "resolution": "720p"
  }
}
```

**响应示例（正式接入后）**:

```json
{
  "success": true,
  "videoUrl": "https://example.com/videos/generated_456.mp4",
  "duration": 5,
  "fps": 24,
  "resolution": "720p"
}
```

---

## 集成步骤

### 步骤 1: 选择视频生成模型

推荐的视频生成模型提供商：
- **Runway** (Gen-2, Gen-3 Alpha)
- **Pika Labs**
- **Stability AI** (Stable Video Diffusion)
- **字节跳动** (豆包视频生成 - 如果后续上线)

### 步骤 2: 安装 SDK

```bash
# 示例：安装 Runway SDK（具体取决于选择的提供商）
pnpm add @runwayml/sdk
```

### 步骤 3: 配置环境变量

在 `.env.local` 或环境配置中添加 API Key:

```env
# 示例
RUNWAY_API_KEY=your_api_key_here
```

### 步骤 4: 修改 API 路由文件

以文生视频为例（`src/app/api/generate/video/text-to-video/route.ts`）:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { VideoGenerationClient } from '@runwayml/sdk'; // 示例导入

export async function POST(request: NextRequest) {
  try {
    const { prompt, duration = 5, fps = 24, resolution = '720p' } = await request.json();

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { error: '请提供有效的提示词' },
        { status: 400 }
      );
    }

    // 初始化客户端
    const client = new VideoGenerationClient({
      apiKey: process.env.RUNWAY_API_KEY,
    });

    // 调用模型生成视频
    const response = await client.generate({
      prompt: prompt.trim(),
      duration,
      fps,
      resolution,
    });

    // 返回结果
    return NextResponse.json({
      success: true,
      videoUrl: response.videoUrl,
      duration,
      fps,
      resolution,
    });
  } catch (error) {
    console.error('Text to video generation error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '生成失败，请稍后重试' },
      { status: 500 }
    );
  }
}
```

### 步骤 5: 对象存储（可选）

如果需要将视频保存到对象存储：

```typescript
import { S3Storage } from '@coze-coding-dev-sdk'; // 使用集成服务

// 生成视频后上传
const s3Client = new S3Storage();
const uploadedUrl = await s3Client.upload({
  file: videoBuffer,
  fileName: `video_${Date.now()}.mp4`,
});
```

### 步骤 6: 测试 API

```bash
# 测试文生视频
curl -X POST -H "Content-Type: application/json" \
  -d '{"prompt":"生成一个日落的视频","duration":5}' \
  http://localhost:5000/api/generate/video/text-to-video

# 测试图生视频
curl -X POST -H "Content-Type: application/json" \
  -d '{"prompt":"让图片动起来","referenceImage":"data:image/jpeg;base64,..."}' \
  http://localhost:5000/api/generate/video/image-to-video
```

### 步骤 7: 更新前端页面

修改前端页面以调用真实的 API：

```typescript
// 文生视频页面
const response = await fetch('/api/generate/video/text-to-video', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ prompt, duration, fps, resolution }),
});

// 图生视频页面
const response = await fetch('/api/generate/video/image-to-video', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ prompt, referenceImage, duration, fps }),
});
```

---

## 注意事项

1. **API Key 安全**: 确保 API Key 存储在环境变量中，不要提交到代码仓库
2. **错误处理**: 实现完善的错误处理和重试机制
3. **超时设置**: 视频生成可能需要较长时间，建议设置合理的超时时间
4. **存储管理**: 生成的视频文件较大，建议使用对象存储服务管理
5. **进度反馈**: 考虑实现生成进度反馈功能，提升用户体验

---

## 当前状态

- ✅ API 接口已创建并测试
- ✅ 请求参数结构已定义
- ✅ 响应格式已标准化
- ⏳ 等待接入视频生成模型
- ⏳ 等待前端页面更新

---

## 相关文件

- 文生视频 API: `src/app/api/generate/video/text-to-video/route.ts`
- 图生视频 API: `src/app/api/generate/video/image-to-video/route.ts`
- 文生视频页面: `src/app/text/to/video/page.tsx`
- 图生视频页面: `src/app/image/to/video/page.tsx`
