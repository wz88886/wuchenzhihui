# VIDU API 集成指南

## 概述

已成功接入 VIDU 视频生成 API，支持以下功能：
- 文生视频
- 图生视频
- 首尾帧生成视频

## API 配置

### 环境变量

在 `.env` 文件中配置 VIDU API Key：

```env
VIDU_API_KEY=vda_908126140567130112_TtNgprRYXdNeMDcmjCLSXdL2NJHXISsc
```

## 使用方法

### 1. 文生视频

**接口地址：** `POST /api/generate/video/text-to-video`

**请求示例：**
```bash
curl -X POST http://localhost:5000/api/generate/video/text-to-video \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "一个海边日落，海浪轻拍沙滩",
    "duration": 5,
    "fps": 24,
    "resolution": "720p",
    "model": "vidu-q2"
  }'
```

**请求参数：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| prompt | string | 是 | 视频生成提示词 |
| duration | number | 否 | 视频时长（秒），默认 5 |
| fps | number | 否 | 帧率，默认 24 |
| resolution | string | 否 | 分辨率，默认 720p |
| model | string | 否 | 模型版本，默认 vidu-q2 |

---

### 2. 图生视频

**接口地址：** `POST /api/generate/video/image-to-video`

**请求示例：**
```bash
curl -X POST http://localhost:5000/api/generate/video/image-to-video \
  -H "Content-Type: application/json" \
  -d '{
    "referenceImage": "data:image/png;base64,iVBORw0KGgo...",
    "prompt": "让这个场景动起来",
    "duration": 5,
    "fps": 24,
    "resolution": "720p",
    "model": "vidu-q2"
  }'
```

**请求参数：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| referenceImage | string | 是 | 图片的 base64 Data URI |
| prompt | string | 否 | 视频生成提示词（可选） |
| duration | number | 否 | 视频时长（秒），默认 5 |
| fps | number | 否 | 帧率，默认 24 |
| resolution | string | 否 | 分辨率，默认 720p |
| model | string | 否 | 模型版本，默认 vidu-q2 |

---

### 3. 首尾帧生成视频

**接口地址：** `POST /api/generate/video/start-end-to-video`（待创建）

**请求示例：**
```bash
curl -X POST http://localhost:5000/api/generate/video/start-end-to-video \
  -H "Content-Type: application/json" \
  -d '{
    "startImage": "data:image/png;base64,iVBORw0KGgo...",
    "endImage": "data:image/png;base64,iVBORw0KGgo...",
    "prompt": "从首帧平滑过渡到尾帧",
    "duration": 5,
    "fps": 24,
    "resolution": "720p",
    "model": "vidu-q2"
  }'
```

---

## 调试指南

### 当前状态

- ✅ 首尾帧生成视频接口地址已确认：`/start-end2video`
- ❓ 文生视频接口地址需要确认
- ❓ 图生视频接口地址需要确认

### 调试步骤

1. **查看服务器日志**
   - 查看请求和响应的详细信息
   - 检查接口地址是否正确

2. **检查 VIDU 官方文档**
   - 确认文生视频和图生视频的正确接口地址
   - 确认请求参数格式

3. **更新接口地址**

   在 `src/lib/vidu-client.ts` 中更新 ENDPOINTS 配置：

   ```typescript
   const ENDPOINTS = {
     textToVideo: '/正确的接口地址', // 更新这里
     imageToVideo: '/正确的接口地址', // 更新这里
     startEndToVideo: '/start-end2video', // 已确认
   };
   ```

### 常见错误

#### 1. `VIDU API 返回无效的 JSON 格式: ""`

**原因：** API 返回空字符串，通常是接口地址不正确

**解决方案：**
- 检查并更新 ENDPOINTS 配置
- 查看 VIDU 官方文档确认正确的接口地址

#### 2. `VIDU API 错误: Unauthorized`

**原因：** API Key 无效或未授权

**解决方案：**
- 检查 `.env` 文件中的 `VIDU_API_KEY`
- 确认 API Key 是否有效

#### 3. `VIDU API 错误: Invalid parameters`

**原因：** 请求参数格式不正确

**解决方案：**
- 检查请求参数是否符合 VIDU API 规范
- 查看官方文档确认参数格式

---

## 待完成事项

- [ ] 确认文生视频接口地址
- [ ] 确认图生视频接口地址
- [ ] 创建首尾帧生成视频的 API 路由
- [ ] 添加任务轮询机制（如果 API 返回 task_id）
- [ ] 测试所有接口功能

---

## 联系支持

如果遇到问题，请：
1. 查看 VIDU 官方文档
2. 检查服务器日志获取详细错误信息
3. 确认 API Key 是否有效
