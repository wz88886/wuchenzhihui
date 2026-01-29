# 视频配音功能实现总结

## 功能概述
已成功实现独立的视频配音功能模块，支持通过腾讯云VCLM API为视频生成AI音效。

## 实现的文件清单

### 1. 核心库文件
- **src/lib/tencent-vclm.ts** (新建)
  - 腾讯云VCLM客户端封装
  - 支持TC3-HMAC-SHA256签名
  - 实现SubmitVideoVoiceJob和DescribeVideoVoiceJob接口
  - 单例模式获取客户端实例

### 2. API路由
- **src/app/api/video-voice/submit/route.ts** (新建)
  - 提交视频配音任务
  - 参数验证（video_url必填）
  - URL格式验证
  - 调用腾讯云API返回JobId

- **src/app/api/video-voice/status/route.ts** (新建)
  - 查询视频配音任务状态
  - 返回任务状态（WAIT/PROCESSING/DONE/FAIL）
  - 返回结果视频URL

### 3. 前端组件
- **src/components/VideoVoiceComponent.tsx** (更新)
  - 集成全局任务管理系统（TaskStore）
  - 使用useGenerationTask Hook
  - 支持视频URL输入
  - 音效提示词输入（最多50字符）
  - 负向提示词输入（最多50字符）
  - Logo添加开关
  - 任务状态实时展示
  - 结果视频预览和下载

### 4. 任务管理
- **src/store/task-store.ts** (更新)
  - 添加'voice'任务类型
  - 添加'video-voice'任务子类型
  - 支持任务持久化和跨页面恢复

- **src/lib/task-poller.ts** (更新)
  - 添加视频配音任务轮询配置（3秒间隔）
  - 添加checkVideoVoiceTask状态检查器
  - 自动从TaskStore获取jobId进行状态查询

### 5. 导航集成
- **src/app/page.tsx** (已确认)
  - flatNavItems中包含'video-voice'
  - 位置在视频生成（'video-generation'）下方
  - getTabTitle映射为"视频配音"
  - getTabIcon使用播放按钮+音符图标

## 技术特性

### API参数映射
```typescript
SubmitVideoVoiceJob:
  VideoUrl      -> 视频URL（1-15秒，MP4/MOV，≤1GB）
  Prompt        -> 音效正向提示词（≤50字符）
  NegativePrompt -> 音效负向提示词（≤50字符）
  LogoAdd       -> 标识开关（1=添加，0=不添加）

DescribeVideoVoiceJob:
  JobId         -> 任务ID

Response:
  Status        -> WAIT/PROCESSING/DONE/FAIL
  ResultVideoUrl -> 结果视频URL
  ErrorCode     -> 错误码
  ErrorMessage  -> 错误信息
```

### 任务流程
1. 用户提交任务 → 创建TaskStore任务（status='pending'）
2. 调用/api/video-voice/submit → 获取JobId
3. 更新任务状态为'running'，存储jobId到metadata
4. TaskPoller自动启动轮询（每3秒）
5. 调用/api/video-voice/status查询状态
6. 任务完成（DONE）→ 更新为'success'，存储结果
7. 任务失败（FAIL）→ 更新为'fail'，存储错误信息

### 用户界面
- ✅ 视频URL输入框
- ✅ 音效提示词输入（带字符计数）
- ✅ 负向提示词输入（带字符计数）
- ✅ Logo添加开关
- ✅ 生成按钮（生成中禁用）
- ✅ 任务提示（"生成任务在后台运行，切换页面不会中断"）
- ✅ 错误提示
- ✅ 结果视频预览
- ✅ 下载按钮
- ✅ 使用说明（视频格式、时长、大小限制）

## 验证结果

### TypeScript编译
✅ 无类型错误

### API路由
✅ /api/video-voice/submit 正常响应
✅ /api/video-voice/status 正常响应

### 环境要求
需要配置以下环境变量：
- TENCENT_CLOUD_SECRET_ID
- TENCENT_CLOUD_SECRET_KEY
- TENCENT_CLOUD_REGION（可选，默认ap-guangzhou）

## 符合标准

### 用户需求
✅ 左侧导航栏独立的视频配音功能模块
✅ 位置在视频生成下方
✅ 使用腾讯云VCLM API（SubmitVideoVoiceJob、DescribeVideoVoiceJob）

### 项目规范
✅ 页面切换 ≠ 任务中断（通过TaskStore持久化）
✅ 刷新页面 ≠ 任务中断（localStorage恢复）
✅ 只有用户主动点击取消，任务才允许终止
✅ 任务存储在全局状态并持久化（localStorage）
✅ 页面只负责：发起任务、查询状态、渲染结果
✅ 全局任务感知UI（TaskStatusIndicator）
✅ 生成中提示明确："生成任务在后台运行，切换页面不会中断"

## 使用示例

```javascript
// 前端调用
const { createGenerationTask } = useGenerationTask();

await createGenerationTask(
  'voice',
  'video-voice',
  {
    prompt: '海浪的声音',
    videoUrl: 'https://example.com/video.mp4',
    negativePrompt: '模糊、音质差',
    logoAdd: 1,
  },
  async (taskId) => {
    const response = await fetch('/api/video-voice/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        video_url: 'https://example.com/video.mp4',
        prompt: '海浪的声音',
        negative_prompt: '模糊、音质差',
        logo_add: 1,
      }),
    });
    return await response.json();
  }
);
```

## 后续优化建议

1. 添加视频上传功能（当前只支持URL）
2. 添加音效预设模板（如"海浪"、"鸟叫"、"风声"等）
3. 添加历史任务列表
4. 添加批量处理功能
5. 添加音效预览功能

## 依赖关系

- react 19.2.1
- zustand 5.0.9
- next.js 16.0.10
- Node.js crypto模块（签名计算）
- fetch API（HTTP请求）
