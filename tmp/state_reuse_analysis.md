# 状态复用问题分析

## 发现的问题

### 共用状态（被多个功能使用）

1. **textPrompt**（第512行）
   - 被使用：文生视频、首尾帧视频、参考生视频
   - 问题：修改一个功能的提示词会影响其他功能

2. **videoDuration**（第653行）
   - 被使用：文生视频、首尾帧视频、参考生视频
   - 问题：修改一个功能的时长会影响其他功能

3. **videoResolution**（第654行）
   - 被使用：文生视频、首尾帧视频、参考生视频
   - 问题：修改一个功能的分辨率会影响其他功能

4. **videoModel**（第655行）
   - 被使用：文生视频、参考生视频
   - 问题：修改一个功能的模型会影响其他功能

### 独立状态（正常）

- videoAspectRatio：仅文生视频使用（正常）
- isVideoGenerating：文生视频专用（正常）
- referenceImage：图生视频专用（正常）
- image2VideoDuration：图生视频专用（正常）
- image2VideoResolution：图生视频专用（正常）
- image2VideoModel：图生视频专用（正常）
- image2VideoMovementAmplitude：图生视频专用（正常）
- image2VideoAudio：图生视频专用（正常）
- image2VideoVoiceId：图生视频专用（正常）
- image2VideoIsRec：图生视频专用（正常）
- image2VideoSeed：图生视频专用（正常）
- image2VideoOffPeak：图生视频专用（正常）
- image2VideoWatermark：图生视频专用（正常）
- isImage2VideoGenerating：图生视频专用（正常）
- startFrameImage：首尾帧视频专用（正常）
- endFrameImage：首尾帧视频专用（正常）
- startEndVideoModel：首尾帧视频专用（正常）
- isStartEndVideoGenerating：首尾帧视频专用（正常）
- referenceImages：参考生视频专用（正常）
- isReference2VideoGenerating：参考生视频专用（正常）

## 修复方案

### 为参考生视频创建独立状态

需要添加：
- reference2VideoPrompt
- reference2VideoDuration
- reference2VideoResolution
- reference2VideoModel

这样：
- 文生视频使用：textPrompt, videoDuration, videoResolution, videoModel
- 首尾帧视频使用：textPrompt, videoDuration, videoResolution, startEndVideoModel
- 参考生视频使用：reference2VideoPrompt, reference2VideoDuration, reference2VideoResolution, reference2VideoModel

完全隔离，互不干扰。
