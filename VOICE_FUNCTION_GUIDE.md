# 语音功能使用指南

本文档详细说明了系统中语音功能的各项功能、接口说明和使用方法。

## 目录

1. [功能概述](#功能概述)
2. [功能模块](#功能模块)
3. [API 接口说明](#api-接口说明)
4. [使用说明](#使用说明)
5. [常见问题](#常见问题)
6. [注意事项](#注意事项)

---

## 功能概述

本系统集成了 **MiniMax AI 语音服务**，提供以下功能：

- **语音合成（TTS）**：将文本转换为自然流畅的语音
- **音色快速复刻**：通过上传音频快速克隆音色
- **音色设计**：通过文字描述设计自定义音色
- **音色管理**：查看、试听、选择和删除音色

---

## 功能模块

### 1. 语音合成（TTS）

将文本转换为语音，支持多种参数调节。

**功能特点**：
- 支持多种模型（speech-2.6-hd、speech-2.6-turbo、speech-02-hd、speech-02-turbo）
- 可调节语速（0.5-2.0倍）
- 可调节音量（0.1-10.0倍）
- 可调节语调（-12到+12）
- 支持情绪选择（高兴、悲伤、愤怒等）
- 支持多种音频格式（MP3、WAV、FLAC）
- 支持多种采样率（8K-44.1K Hz）

---

### 2. 音色快速复刻

通过上传音频文件快速克隆音色。

**功能特点**：
- 支持上传复刻音频（10秒-5分钟，< 20MB）
- 支持上传示例音频（可选，< 8秒，< 20MB）增强克隆效果
- 可输入示例音频文本（配合示例音频使用）
- 可自定义音色ID
- 克隆成功后自动生成试听音频
- 克隆成功后自动切换到音色管理页面

**使用流程**：
1. 上传复刻音频（必填）
2. （可选）上传示例音频并输入对应文本
3. 输入自定义音色ID
4. （可选）输入试听文本
5. 点击"开始克隆"
6. 等待克隆完成，系统会自动切换到音色管理页面

---

### 3. 音色设计

通过文字描述设计自定义音色。

**功能特点**：
- 输入音色描述（如："讲述悬疑故事的播音员，声音低沉富有磁性"）
- 输入试听文本
- 可自定义音色ID（留空则自动生成）
- 设计成功后自动生成试听音频
- 设计成功后自动刷新音色列表

**使用流程**：
1. 输入音色描述（必填）
2. 输入试听文本（必填）
3. （可选）输入自定义音色ID
4. 点击"设计音色"
5. 等待设计完成

---

### 4. 音色管理

查看、试听、选择和删除音色。

**功能特点**：
- 分类显示：系统音色、快速复刻音色、文生音色
- 一键试听：点击播放图标直接试听
- 一键选择：复制音色ID或应用到语音合成
- 删除功能：删除自定义音色（系统音色无法删除）
- 自动刷新：支持手动刷新音色列表

**音色分类**：
- **系统音色**：MiniMax 提供的预置音色
- **快速复刻音色**：用户通过复刻功能创建的音色
- **文生音色**：用户通过设计功能创建的音色

---

## API 接口说明

### 1. 语音合成 API

**接口地址**: `POST /api/voice/tts`

**文件位置**: `src/app/api/voice/tts/route.ts`

**请求参数**:

| 参数名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| text | string | 是 | - | 要合成的文本 |
| voice_id | string | 是 | - | 音色ID |
| model | string | 否 | speech-2.6-hd | 模型名称 |
| speed | number | 否 | 1.0 | 语速（0.5-2.0） |
| vol | number | 否 | 1.0 | 音量（0.1-10.0） |
| pitch | number | 否 | 0 | 语调（-12到+12） |
| emotion | string | 否 | - | 情绪（happy/sad/angry等） |
| format | string | 否 | mp3 | 音频格式（mp3/wav/flac） |
| sample_rate | number | 否 | 24000 | 采样率（8000/16000/24000/32000/44100） |

**请求示例**:

```json
{
  "text": "无尘智绘，一站到位，欢迎来到无尘智绘AI创意平台",
  "voice_id": "female-tianmei",
  "model": "speech-2.6-hd",
  "speed": 1.0,
  "vol": 1.0,
  "pitch": 0,
  "format": "mp3",
  "sample_rate": 24000
}
```

**响应**:
- 返回音频文件（二进制流）

---

### 2. 音色克隆 API

**接口地址**: `POST /api/voice/clone`

**文件位置**: `src/app/api/voice/clone/route.ts`

**请求参数** (FormData):

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| cloneAudio | File | 是 | 复刻音频文件（10秒-5分钟，< 20MB） |
| promptAudio | File | 否 | 示例音频文件（< 8秒，< 20MB） |
| promptText | string | 否 | 示例音频的文本内容 |
| customVoiceId | string | 是 | 自定义音色ID |
| previewText | string | 否 | 试听文本 |
| model | string | 否 | 模型名称（默认 speech-2.6-hd） |

**请求示例**:

```typescript
const formData = new FormData();
formData.append('cloneAudio', audioFile);
formData.append('customVoiceId', 'my-custom-voice');
formData.append('previewText', '试听音色效果');
formData.append('model', 'speech-2.6-hd');

const response = await fetch('/api/voice/clone', {
  method: 'POST',
  body: formData,
});
```

**响应示例**:

```json
{
  "data": {
    "voice_id": "my-custom-voice",
    "audio": "base64_encoded_audio_data"
  },
  "audio_data": "base64_encoded_audio_data",
  "audio_format": "mp3"
}
```

---

### 3. 音色设计 API

**接口地址**: `POST /api/voice/design`

**文件位置**: `src/app/api/voice/design/route.ts`

**请求参数**:

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| prompt | string | 是 | 音色描述 |
| preview_text | string | 是 | 试听文本 |
| voice_id | string | 否 | 自定义音色ID（留空则自动生成） |

**请求示例**:

```json
{
  "prompt": "讲述悬疑故事的播音员，声音低沉富有磁性，语速时快时慢，营造紧张神秘的氛围",
  "preview_text": "这是一个充满悬疑的故事...",
  "voice_id": "story-narrator"
}
```

**响应示例**:

```json
{
  "voice_id": "story-narrator",
  "audio_data": "base64_encoded_audio_data",
  "format": "mp3"
}
```

---

### 4. 查询音色列表 API

**接口地址**: `POST /api/voice/voices`

**文件位置**: `src/app/api/voice/voices/route.ts`

**请求参数**:

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| voice_type | string | 否 | 音色类型（all/system_voice/voice_cloning/voice_generation） |

**请求示例**:

```json
{
  "voice_type": "all"
}
```

**响应示例**:

```json
{
  "system_voice": [
    {
      "voice_id": "female-tianmei",
      "voice_name": "甜美女声",
      "description": ["甜美温柔，适合儿童、动漫配音"]
    }
  ],
  "voice_cloning": [
    {
      "voice_id": "my-custom-voice",
      "voice_name": "我的自定义音色",
      "created_time": "2024-01-12 15:30:00"
    }
  ],
  "voice_generation": []
}
```

---

### 5. 删除音色 API

**接口地址**: `POST /api/voice/delete`

**文件位置**: `src/app/api/voice/delete/route.ts`

**请求参数**:

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| voice_type | string | 是 | 音色类型（voice_cloning/voice_generation） |
| voice_id | string | 是 | 要删除的音色ID |

**请求示例**:

```json
{
  "voice_type": "voice_cloning",
  "voice_id": "my-custom-voice"
}
```

**响应示例**:

```json
{
  "success": true,
  "message": "音色删除成功"
}
```

---

## 使用说明

### 前端使用

语音功能组件位于：`src/components/VoiceComponent.tsx`

#### 组件Props

```typescript
interface VoiceComponentProps {
  // 语音功能通用状态
  voiceTab: 'tts' | 'clone' | 'design' | 'manage';
  setVoiceTab: (tab: 'tts' | 'clone' | 'design' | 'manage') => void;
  
  // TTS 状态
  ttsText: string;
  setTtsText: (text: string) => void;
  ttsVoiceId: string;
  setTtsVoiceId: (id: string) => void;
  // ... 其他TTS参数
  
  // 音色快速复刻状态
  cloneAudioFile: File | null;
  setCloneAudioFile: (file: File | null) => void;
  customVoiceId: string;
  setCustomVoiceId: (id: string) => void;
  // ... 其他复刻参数
  
  // 音色设计状态
  designPrompt: string;
  setDesignPrompt: (prompt: string) => void;
  // ... 其他设计参数
  
  // 音色管理状态
  voices: any;
  setVoices: (voices: any) => void;
  isLoadingVoices: boolean;
  setIsLoadingVoices: (loading: boolean) => void;
  
  // 选择音色的回调
  onSelectVoiceId?: (voiceId: string) => void;
}
```

#### 使用示例

```tsx
import VoiceComponent from '@/components/VoiceComponent';

export default function VoicePage() {
  const [voiceTab, setVoiceTab] = useState<'tts' | 'clone' | 'design' | 'manage'>('tts');
  const [ttsText, setTtsText] = useState('');
  const [ttsVoiceId, setTtsVoiceId] = useState('');
  // ... 其他状态

  return (
    <VoiceComponent
      voiceTab={voiceTab}
      setVoiceTab={setVoiceTab}
      ttsText={ttsText}
      setTtsText={setTtsText}
      ttsVoiceId={ttsVoiceId}
      setTtsVoiceId={setTtsVoiceId}
      // ... 其他props
    />
  );
}
```

---

## 常见问题

### Q1: 克隆音色后无法试听？

**A**: 克隆成功后，系统会自动切换到"音色管理"页面。在"快速复刻音色"分类中找到你刚克隆的音色，点击蓝色的播放图标即可试听。

### Q2: 克隆音色时提示失败？

**A**: 请检查：
- 复刻音频时长是否在10秒-5分钟之间
- 音频文件大小是否小于20MB
- 自定义音色ID是否已填写
- 网络连接是否正常

### Q3: 音色名称显示为英文？

**A**: 系统已经实现了音色名称的中文化映射。如果仍有英文显示，可能是新增的音色未在映射表中，可以联系开发人员添加映射。

### Q4: 生成的音频无法下载？

**A**: 请确保：
- 浏览器支持音频文件下载
- 音频生成成功（显示播放器）
- 网络连接正常

### Q5: 试听功能需要多久？

**A**: 试听音频生成通常需要3-10秒，具体取决于：
- 服务器负载
- 试听文本长度
- 网络状况

---

## 注意事项

### 1. API Key 配置

确保在环境变量中正确配置 MiniMax API Key：

```env
MINIMAX_API_KEY=your_api_key_here
```

### 2. 音频文件要求

**复刻音频**：
- 格式：支持常见音频格式（MP3、WAV、M4A等）
- 时长：10秒-5分钟
- 大小：小于20MB
- 质量：建议使用清晰、无背景噪音的音频

**示例音频**（可选）：
- 格式：支持常见音频格式
- 时长：小于8秒
- 大小：小于20MB
- 用途：增强克隆效果，建议上传与复刻音频音色一致的短片段

### 3. 音色ID规范

- 必须由字母、数字、连字符（-）或下划线（_）组成
- 不能包含空格或特殊字符
- 建议使用有意义的名称，如：`my-voice-001`、`story-narrator`
- 避免使用系统保留的音色ID

### 4. 费用说明

- **语音合成**：每次合成都会产生费用，具体费率参考 MiniMax 官方定价
- **音色克隆**：克隆音色本身可能产生费用，具体费率参考 MiniMax 官方定价
- **首次使用**：首次使用克隆/设计的音色进行语音合成时会收取费用
- **音色设计**：设计音色会产生费用，具体费率参考 MiniMax 官方定价

### 5. 音色管理

- **系统音色**：无法删除，只能查看和选择
- **自定义音色**：可以删除，删除后无法恢复
- **音色列表**：建议定期刷新以获取最新音色

### 6. 错误处理

所有API接口都实现了完善的错误处理，常见错误码：

| 错误码 | 说明 | 解决方案 |
|--------|------|----------|
| 400 | 请求参数错误 | 检查请求参数是否符合要求 |
| 401 | API Key 无效 | 检查环境变量配置 |
| 403 | 权限不足 | 检查账号权限 |
| 429 | 请求频率过高 | 降低请求频率，稍后重试 |
| 500 | 服务器内部错误 | 联系技术支持 |

---

## 相关文件

### 前端文件
- 语音组件: `src/components/VoiceComponent.tsx`
- 语音页面: `src/app/voice/page.tsx`

### 后端文件
- TTS API: `src/app/api/voice/tts/route.ts`
- 音色克隆 API: `src/app/api/voice/clone/route.ts`
- 音色设计 API: `src/app/api/voice/design/route.ts`
- 查询音色 API: `src/app/api/voice/voices/route.ts`
- 删除音色 API: `src/app/api/voice/delete/route.ts`

### 文档文件
- 本文档: `VOICE_FUNCTION_GUIDE.md`

---

## 技术支持

如有问题，请联系技术支持团队。

---

**最后更新**: 2025-01-12
**版本**: 1.0.0
