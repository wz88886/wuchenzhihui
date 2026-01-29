/**
 * VIDU 视频生成客户端
 * 支持文生视频、图生视频、首尾帧生成视频
 *
 * 注意：根据 VIDU 官方文档，不同功能的接口地址可能不同。
 * 如果接口地址有变化，请在下方配置中更新。
 */

const VIDU_API_BASE = 'https://api.vidu.cn/ent/v2';
const VIDU_API_KEY = process.env.VIDU_API_KEY || 'vda_908137581231738880_gi3Z0lYHzmkQHt1UEthnQfrffx9wh8J7';

// 接口地址映射（根据 VIDU 官方文档更新）
const ENDPOINTS = {
  // 文生视频接口
  textToVideo: '/text2video',
  // 图生视频接口
  imageToVideo: '/img2video',
  // 首尾帧生成视频（用户提供）
  startEndToVideo: '/start-end2video',
  // 参考生视频接口（音视频直出 + 视频直出）
  reference2Video: '/reference2video',
  // 参考生图接口（文生图、图片编辑、参考生图）
  reference2Image: '/reference2image',
  // 文生音频接口
  textToAudio: '/text2audio',
  // 可控文生音效接口
  timing2Audio: '/timing2audio',
  // 复刻任务接口
  trendingReplicate: '/trending-replicate',
  // 一键生成MV接口
  oneClickMv: '/one-click/mv',
  // 查询任务状态（GET请求，RESTful风格）
  queryTask: (taskId: string) => `/text2video/${taskId}`,
  queryReplicateTask: (taskId: string) => `/tasks/${taskId}/creations`,
  queryOneClickMvTask: (taskId: string) => `/tasks/${taskId}/creations`,
};

/**
 * VIDU API 错误类
 */
export class ViduError extends Error {
  constructor(
    message: string,
    public code?: string,
    public statusCode?: number
  ) {
    super(message);
    this.name = 'ViduError';
  }

  /**
   * 获取友好的错误提示
   * @returns 友好的中文错误提示
   */
  getFriendlyMessage(): string {
    return getFriendlyErrorMessage(this.code, this.message);
  }
}

/**
 * VIDU API 错误码枚举
 */
export enum ViduErrorCode {
  // 400 错误
  BAD_REQUEST = 'BadRequest',
  FIELD_LACKING = 'FieldLacking',
  FIELD_UNWANTED = 'FieldUnwanted',
  FIELD_ITEM_COUNT_OUT_OF_RANGE = 'FieldItemCountOutOfRange',
  PAGE_SIZE_OUT_OF_RANGE = 'PageSizeOutOfRange',
  IMAGE_DOWNLOAD_FAILURE = 'ImageDownloadFailure',
  OPERATION_IN_PROCESS = 'OperationInProcess',
  TASK_PROMPT_POLICY_VIOLATION = 'TaskPromptPolicyViolation',
  IMAGE_FORMAT_INVALID = 'ImageFormatInvalid',
  AUDIT_SUBMIT_ILLEGAL = 'AuditSubmitIllegal',
  CREDIT_INSUFFICIENT = 'CreditInsufficient',
  CREATION_POLICY_VIOLATION = 'CreationPolicyViolation',
  MODEL_UNAVAILABLE = 'ModelUnavailable',
  USER_CANCELLED = 'UserCancelled',
  FIELD_INVALID = 'FieldInvalid',
  IMAGE_CHECK_BODY_JOINTS_FAILED = 'ImageCheckBodyJointsFailed',
  IMAGE_CHECK_FACE_FAILED = 'ImageCheckFaceFailed',
  IMAGE_OBJECTS_UNDETECTED = 'ImageObjectsUndetected',

  // 401 错误
  UNAUTHORIZED = 'Unauthorized',

  // 403 错误
  FORBIDDEN = 'Forbidden',

  // 404 错误
  TASK_NOT_FOUND = 'TaskNotFound',
  CREATION_NOT_FOUND = 'CreationNotFound',
  NOT_FOUND = 'NotFound',

  // 409 错误
  CONFLICT = 'Conflict',

  // 429 错误
  QUOTA_EXCEEDED = 'QuotaExceeded',
  TOO_MANY_REQUESTS = 'TooManyRequests',
  SYSTEM_THROTTLING = 'SystemThrottling',

  // 499 错误
  CANCELED = 'Canceled',

  // 500 错误
  INTERNAL_SERVICE_FAILURE = 'InternalServiceFailure',
}

/**
 * VIDU 错误码到中文提示的映射
 */
export const ViduErrorMessageMap: Record<ViduErrorCode, string> = {
  // 400 错误
  [ViduErrorCode.BAD_REQUEST]: '请求格式不正确，请检查输入参数',
  [ViduErrorCode.FIELD_LACKING]: '缺少必填字段，请检查表单',
  [ViduErrorCode.FIELD_UNWANTED]: '包含了不需要的字段',
  [ViduErrorCode.FIELD_ITEM_COUNT_OUT_OF_RANGE]: '字段数量超出限制',
  [ViduErrorCode.PAGE_SIZE_OUT_OF_RANGE]: '图片尺寸不符合要求（需小于50M，格式支持 jpg/jpeg/png/webp，长宽比需小于1:4或4:1）',
  [ViduErrorCode.IMAGE_DOWNLOAD_FAILURE]: '无法下载图片，请检查图片链接是否有效',
  [ViduErrorCode.OPERATION_IN_PROCESS]: '请求正在处理中，请稍后重试',
  [ViduErrorCode.TASK_PROMPT_POLICY_VIOLATION]: '提示词内容不符合规范，已被安全审核拦截',
  [ViduErrorCode.IMAGE_FORMAT_INVALID]: '图片格式不符合要求，请使用 jpg/jpeg/png/webp 格式',
  [ViduErrorCode.AUDIT_SUBMIT_ILLEGAL]: '输入内容未通过安全审核',
  [ViduErrorCode.CREDIT_INSUFFICIENT]: '积分不足，请先充值',
  [ViduErrorCode.CREATION_POLICY_VIOLATION]: '生成内容触发风控，请调整参数后重试',
  [ViduErrorCode.MODEL_UNAVAILABLE]: '请求的模型暂时不可用，请稍后重试或更换模型',
  [ViduErrorCode.USER_CANCELLED]: '任务已被用户取消',
  [ViduErrorCode.FIELD_INVALID]: '参数值不合法，请检查输入',
  [ViduErrorCode.IMAGE_CHECK_BODY_JOINTS_FAILED]: '无法检测图片中的人体，请更换图片',
  [ViduErrorCode.IMAGE_CHECK_FACE_FAILED]: '无法检测图片中的人脸，请更换图片',
  [ViduErrorCode.IMAGE_OBJECTS_UNDETECTED]: '图片中的人体或人脸遮挡过多，请更换图片',

  // 401 错误
  [ViduErrorCode.UNAUTHORIZED]: '未授权访问，请检查 API Key 是否正确',

  // 403 错误
  [ViduErrorCode.FORBIDDEN]: '没有权限访问该资源',

  // 404 错误
  [ViduErrorCode.TASK_NOT_FOUND]: '任务不存在，请检查任务 ID',
  [ViduErrorCode.CREATION_NOT_FOUND]: '生成物不存在，请检查生成物 ID',
  [ViduErrorCode.NOT_FOUND]: '请求的资源不存在',

  // 409 错误
  [ViduErrorCode.CONFLICT]: '资源冲突，请稍后重试',

  // 429 错误
  [ViduErrorCode.QUOTA_EXCEEDED]: '超过并发限制，请联系商务提升配额',
  [ViduErrorCode.TOO_MANY_REQUESTS]: '请求过于频繁，请稍后再试',
  [ViduErrorCode.SYSTEM_THROTTLING]: '系统负载过高，请稍后重试',

  // 499 错误
  [ViduErrorCode.CANCELED]: '请求已被客户端取消',

  // 500 错误
  [ViduErrorCode.INTERNAL_SERVICE_FAILURE]: '服务器内部错误，请稍后重试或联系客服',
};

/**
 * 获取友好的错误提示
 * @param code - VIDU 错误码
 * @param message - 原始错误消息
 * @returns 友好的中文错误提示
 */
export function getFriendlyErrorMessage(code?: string, message?: string): string {
  if (!code) {
    return message || '操作失败，请稍后重试';
  }

  // 尝试匹配已知的错误码
  const friendlyMessage = ViduErrorMessageMap[code as ViduErrorCode];
  if (friendlyMessage) {
    return friendlyMessage;
  }

  // 如果没有匹配的错误码，返回原始消息
  return message || `未知错误（${code}）`;
}

/**
 * 文生视频请求参数
 */
export interface TextToVideoParams {
  prompt: string;
  duration?: number; // 视频时长（秒），viduq2: 1-10，viduq1: 5
  resolution?: string; // 分辨率，如 '540p', '720p', '1080p'
  model?: string; // 模型版本，'viduq1' 或 'viduq2'
  aspectRatio?: string; // 宽高比，如 '16:9', '9:16', '3:4', '4:3', '1:1'
  style?: string; // 风格，'general' 或 'anime'
}

/**
 * 图生视频请求参数
 */
export interface ImageToVideoParams {
  images: string[]; // 图片数组，支持 Base64 或 URL，必填，只支持1张图
  prompt?: string; // 文本提示词（可选），不超过2000字符
  model?: string; // 模型名称（可选）：viduq2-pro-fast、viduq2-pro、viduq2-turbo、viduq1、viduq1-classic、vidu2.0
  duration?: number; // 视频时长（可选），默认值依据模型而定
  resolution?: string; // 分辨率（可选），默认值依据模型和视频时长而定
  movementAmplitude?: string; // 运动幅度（可选），默认auto，可选值：auto、small、medium、large
  audio?: boolean; // 是否使用音视频直出能力（可选），默认false
  voiceId?: string; // 音色id（可选）
  isRec?: boolean; // 是否使用推荐提示词（可选），默认false
  seed?: number; // 随机种子（可选），默认使用随机数
  payload?: string; // 透传参数（可选），最多1048576字符
  offPeak?: boolean; // 错峰模式（可选），默认false
  watermark?: boolean; // 是否添加水印（可选），默认false
  wmPosition?: number; // 水印位置（可选），1-左上、2-右上、3-右下、4-左下，默认3
  wmUrl?: string; // 水印内容 URL（可选）
  metaData?: string; // 元数据标识（可选），json格式字符串
  callbackUrl?: string; // 回调地址（可选）
}

/**
 * 首尾帧生成视频请求参数
 */
export interface StartEndToVideoParams {
  images: string[]; // 图片数组，必填，两张图：第一张是首帧，第二张是尾帧
  model: string; // 模型名称，必填：viduq2-pro-fast、viduq2-pro、viduq2-turbo、viduq1、viduq1-classic、vidu2.0
  prompt?: string; // 文本提示词（可选）
  is_rec?: boolean; // 是否使用推荐提示词（可选）
  duration?: number; // 视频时长（可选，默认依据模型而定）
  seed?: number; // 随机种子（可选）
  resolution?: string; // 分辨率（可选）
  movement_amplitude?: string; // 运动幅度（可选）：auto、small、medium、large
  bgm?: boolean; // 是否添加背景音乐（可选）
  payload?: string; // 透传参数（可选）
  off_peak?: boolean; // 是否使用错峰模式（可选）
  watermark?: boolean; // 是否添加水印（可选）
  wm_position?: number; // 水印位置（可选）：1-左上、2-右上、3-右下、4-左下
  wm_url?: string; // 水印内容 URL（可选）
  meta_data?: string; // 元数据标识（可选）
  callback_url?: string; // 回调地址（可选）
}

/**
 * 参考生视频主体信息（音视频直出模式）
 */
export interface ReferenceSubject {
  id: string; // 主体ID，后续可通过 @主体id 使用
  images: string[]; // 该主体对应的图片URL（最多3张）
  voice_id?: string; // 音色ID（可选）
}

/**
 * 参考生视频请求参数
 * 支持两种模式：
 * 1. 音视频直出（audio: true）：使用 subjects 参数，生成带台词的音视频
 * 2. 视频直出（bgm: true/false）：使用 images 参数，生成带背景音乐的视频（无台词）
 */
export interface Reference2VideoParams {
  // 必填参数
  model: string; // 模型名称：viduq2、viduq1、vidu2.0
  prompt: string; // 文本提示词

  // 音视频直出模式参数（audio: true 时必填）
  subjects?: ReferenceSubject[]; // 主体信息（音视频直出模式，1-7个主体）

  // 视频直出模式参数（audio: false 或不传时使用）
  images?: string[]; // 图像参考（视频直出模式，1-7张图片）

  // 可选参数
  audio?: boolean; // 是否使用音视频直出能力（默认false）
  bgm?: boolean; // 是否添加背景音乐（默认false）
  duration?: number; // 视频时长（默认依据模型而定）
  seed?: number; // 随机种子
  aspect_ratio?: string; // 比例（默认16:9）
  resolution?: string; // 分辨率（默认依据模型和时长）
  movement_amplitude?: string; // 运动幅度（默认auto，q2模型不生效）
  payload?: string; // 透传参数（最多1048576字符）
  off_peak?: boolean; // 错峰模式（默认false）
  watermark?: boolean; // 是否添加水印
  wm_position?: number; // 水印位置：1-左上、2-右上、3-右下、4-左下
  wm_url?: string; // 水印内容URL
  meta_data?: string; // 元数据标识
  callback_url?: string; // 回调地址
}

/**
 * 文生音频请求参数
 * 适用于通过输入提示词，生成一段音频（支持生成音效和背景音乐BGM）
 */
export interface TextToAudioParams {
  model: string; // 模型名称，可选值：audio1.0
  prompt: string; // 文本提示词，用于生成音频的描述，字符长度不能超过1500个字符
  duration?: number; // 音频时长（秒），默认10，可选范围：2-10秒
  seed?: number; // 随机种子，若不传或传0则自动生成随机数，传固定值生成确定性结果
  callback_url?: string; // Callback协议地址
}

/**
 * 可控音效时间轴事件
 */
export interface TimingPrompt {
  from: number; // 起始时间（秒），必须在 [0, duration] 区间内
  to: number; // 结束时间（秒），必须在 [0, duration] 区间内
  prompt: string; // 音效描述，单个事件最大1500字符
}

/**
 * 可控文生音效请求参数
 * 支持通过输入提示词，生成一段可控时序的音效（不支持输出背景音乐BGM）
 * 用户可以基于时间轴，灵活控制多个事件音效的触发时长
 */
export interface Timing2AudioParams {
  model: string; // 模型名称，可选值：audio1.0
  duration?: number; // 音频时长（秒），默认10，可选范围：2-10秒
  timing_prompts: TimingPrompt[]; // 可控音效参数，描述多个音效事件及各自时间区间，支持多个事件重叠
  seed?: number; // 随机种子，若不传或传0则自动生成随机数，传固定值生成确定性结果
  callback_url?: string; // Callback协议地址
}

/**
 * 复刻任务请求参数
 * 支持通过输入原视频和参考图片，生成风格相似的视频
 */
export interface TrendingReplicateParams {
  video_url: string; // 必填，需要复刻的原视频（支持 Base64 编码或视频URL）
  images: string[]; // 必填，用户需要复刻的商品图、模特图（1-7张）
  prompt?: string; // 可选，用户提示词，生成视频的文本描述（字符长度不能超过2000个字符）
  aspect_ratio?: string; // 可选，输出比例，默认16:9，可选值：1:1, 16:9, 9:16, 4:3, 3:4
  resolution?: string; // 可选，清晰度，默认1080p，可选值：540p, 720p, 1080p
  remove_audio?: boolean; // 可选，是否去除原视频声音，默认false
  callback_url?: string; // 可选，Callback协议地址
}

/**
 * 复刻任务生成物（查询接口返回）
 */

/**
 * 参考生图请求参数
 * 支持：文生图、图片编辑、参考生图
 */
export interface Reference2ImageParams {
  model: string; // 模型名称：viduq2（支持文生图、图片编辑、参考生图）、viduq1（支持参考生图）
  prompt: string; // 文本提示词，字符长度不能超过2000个字符
  images?: string[]; // 图像参考（可选）
  // viduq2：支持输入 0-7 张图片（0张表示文生图）
  // viduq1：支持输入 1-7 张图片
  seed?: number; // 随机种子，默认不传或传0时使用随机数
  aspect_ratio?: string; // 比例参数
  // viduq1：默认16:9，可选值：16:9、9:16、1:1、3:4、4:3
  // viduq2：默认16:9，可选值：16:9、9:16、1:1、3:4、4:3、21:9、2:3、3:2、auto（与首张输入图保持相同比例）
  resolution?: string; // 分辨率参数
  // viduq1：默认1080p，可选项：1080p
  // viduq2：默认1080p，可选项：1080p、2K、4K
  payload?: string; // 透传参数（可选），最多1048576字符
  callback_url?: string; // Callback协议地址（可选）
}

/**
 * 一键生成MV请求参数
 * 支持通过输入图片和音频，一键生成MV视频
 */
export interface OneClickMvParams {
  images: string[]; // 必填，用户生成mv时的模特图片或风格图片（1-7张）
  audio_url: string; // 必填，需要生成mv的音频URL（10-180秒）
  prompt?: string; // 可选，用户提示词，生成mv视频的文本描述（不超过3000个字符）
  aspect_ratio?: string; // 可选，输出比例，默认16:9，可选值：1:1, 16:9, 9:16, 4:3, 3:4
  resolution?: string; // 可选，清晰度，默认720p，可选值：540p, 720p, 1080p
  add_subtitle?: boolean; // 可选，是否需要字幕，默认为false
}
export interface TrendingReplicateCreation {
  id: string; // 生成物id，用来标识不同的生成物
  url: string; // 生成物URL，一个小时有效期
  cover_url: string; // 生成物封面，一个小时有效期
  watermarked_url: string; // 带水印的生成物url，一小时有效期
}

/**
 * 一键生成MV请求参数
 * 支持通过输入图片和音频，一键生成MV视频
 */
export interface OneClickMvParams {
  images: string[]; // 必填，用户生成mv时的模特图片或风格图片（1-7张）
  audio_url: string; // 必填，需要生成mv的音频URL（1个音频，10-180秒）
  prompt?: string; // 可选，用户提示词，生成mv视频的文本描述（不超过3000个字符）
  aspect_ratio?: string; // 可选，输出比例，默认16:9，可选值：1:1, 16:9, 9:16, 4:3, 3:4
  resolution?: string; // 可选，清晰度，默认720p，可选值：540p, 720p, 1080p
  add_subtitle?: boolean; // 可选，是否需要字幕，默认为false
}

/**
 * 一键生成MV生成物（查询接口返回）
 */
export interface OneClickMvCreation {
  id: string; // 生成物id，用来标识不同的生成物
  url: string; // 生成物URL，一个小时有效期
  cover_url: string; // 生成物封面，一个小时有效期
  watermarked_url: string; // 带水印的生成物url，一小时有效期
}

/**
 * 剩余积分信息
 */
export interface CreditRemains {
  type: string; // 资源包类型：test（测试）、metered（积分）、concurrent（并发）
  credit_remain: number; // 该类型资源包剩余的总积分
  concurrency_limit: number; // 可用并发数上限
  current_concurrency: number; // 当前已使用并发数
  queue_count: number; // 当前排队任务数
}

/**
 * 资源包详情
 */
export interface CreditPackage {
  id: string; // 资源包 id
  name: string; // 资源包名称
  type: string; // 资源包类型：test（测试）、metered（积分）、concurrent（并发）
  concurrency: number; // 并发数
  credit_amount: number; // 积分总量
  credit_remain: number; // 积分余量
  created_at: string; // 订单创建时间
  purchase_at: string; // 购买时间
  valid_from: string; // 生效时间
  valid_to: string; // 失效时间
}

/**
 * VIDU 响应数据
 */
export interface ViduResponse {
  code?: number;
  message?: string;
  task_id?: string;
  type?: string;
  state?: string; // created, queueing, processing, success, failed
  video_url?: string;
  audio_url?: string; // 音频URL（用于text2audio）
  image_url?: string; // 图片URL（用于reference2image）
  images?: string[];
  model?: string; // 模型名称
  prompt?: string; // 提示词
  duration?: number; // 视频时长/音频时长
  resolution?: string; // 分辨率
  movement_amplitude?: string; // 运动幅度
  credits?: number; // 积分
  created_at?: string; // 创建时间
  seed?: number; // 随机种子
  aspect_ratio?: string; // 宽高比
  progress?: number; // 真实进度（0-100）
  tasks?: any[]; // 任务列表（用于 /tasks 接口）
  next_page_token?: string; // 下一页标记
  audio?: boolean; // 是否开启音视频直出
  bgm?: boolean; // 是否添加背景音乐
  timing_prompts?: TimingPrompt[]; // 可控音效事件列表（用于timing2audio）
  remove_audio?: boolean; // 是否去除原视频声音（用于复刻任务）
  err_code?: string; // 错误码（用于查询复刻任务）
  payload?: string; // 透传参数（用于查询复刻任务）
  off_peak?: boolean; // 是否使用错峰模式（用于查询复刻任务）
  creations?: TrendingReplicateCreation[] | OneClickMvCreation[]; // 生成物结果（用于查询复刻任务和一键生成MV）
  add_subtitle?: boolean; // 是否需要字幕（用于一键生成MV）
  // 积分查询相关字段
  remains?: CreditRemains[]; // 剩余可用积分总数
  packages?: CreditPackage[]; // 资源包详情
}

/**
 * VIDU 客户端类
 */
export class ViduClient {
  private apiKey: string;
  private baseUrl: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || VIDU_API_KEY;
    this.baseUrl = VIDU_API_BASE;
  }

  /**
   * 发送 HTTP 请求（POST）
   */
  private async request<T>(
    endpoint: string,
    body: Record<string, any>
  ): Promise<ViduResponse & T> {
    const url = `${this.baseUrl}${endpoint}`;

    console.log('[VIDU] 发送 POST 请求:', {
      url,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey.substring(0, 20)}...`,
      },
      body,
    });

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${this.apiKey}`,
        },
        body: JSON.stringify(body),
      });

      // 获取原始响应文本
      const responseText = await response.text();
      console.log('[VIDU] 原始响应:', {
        status: response.status,
        statusText: response.statusText,
        responseText: responseText.substring(0, 500), // 只打印前500字符
      });

      // 尝试解析 JSON
      let result: any;
      try {
        result = JSON.parse(responseText);
      } catch (parseError) {
        console.error('[VIDU] JSON 解析失败:', parseError);
        throw new ViduError(
          `VIDU API 返回无效的 JSON 格式: ${responseText.substring(0, 200)}`
        );
      }

      // 检查响应状态
      if (!response.ok) {
        throw new ViduError(
          result.message || 'VIDU API 请求失败',
          String(result.code),
          response.status
        );
      }

      return result;
    } catch (error) {
      if (error instanceof ViduError) {
        throw error;
      }
      throw new ViduError(
        error instanceof Error ? error.message : '网络请求失败'
      );
    }
  }

  /**
   * 发送 GET 请求（用于查询任务状态）
   */
  private async get<T>(endpoint: string): Promise<ViduResponse & T> {
    const url = `${this.baseUrl}${endpoint}`;

    console.log('[VIDU] 发送 GET 请求:', {
      url,
      headers: {
        'Authorization': `Bearer ${this.apiKey.substring(0, 20)}...`,
      },
    });

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${this.apiKey}`,
        },
      });

      // 获取原始响应文本
      const responseText = await response.text();
      console.log('[VIDU] 原始响应:', {
        status: response.status,
        statusText: response.statusText,
        responseText: responseText.substring(0, 500),
      });

      // 尝试解析 JSON
      let result: any;
      try {
        result = JSON.parse(responseText);
      } catch (parseError) {
        console.error('[VIDU] JSON 解析失败:', parseError);
        throw new ViduError(
          `VIDU API 返回无效的 JSON 格式: ${responseText.substring(0, 200)}`
        );
      }

      // 检查响应状态
      if (!response.ok) {
        throw new ViduError(
          result.message || 'VIDU API 请求失败',
          String(result.code),
          response.status
        );
      }

      return result;
    } catch (error) {
      if (error instanceof ViduError) {
        throw error;
      }
      throw new ViduError(
        error instanceof Error ? error.message : '网络请求失败'
      );
    }
  }

  /**
   * 文生视频
   *
   * 接口地址说明：请根据 VIDU 官方文档确认正确的接口地址
   * 可能的地址：
   * - /text2video
   * - /start-text2video
   * - /video/generate
   *
   * 如果接口地址不正确，请在 ENDPOINTS.textToVideo 中更新
   */
  async textToVideo(params: TextToVideoParams): Promise<ViduResponse> {
    console.log('[VIDU] 文生视频请求:', {
      prompt: params.prompt,
      duration: params.duration,
      resolution: params.resolution,
      model: params.model,
      aspectRatio: params.aspectRatio,
      style: params.style,
    });

    const response = await this.request(ENDPOINTS.textToVideo, {
      prompt: params.prompt,
      duration: params.duration || 5,
      resolution: params.resolution || '720p',
      model: params.model || 'viduq2',
      aspect_ratio: params.aspectRatio || '16:9',
      style: params.style || 'general',
    });

    console.log('[VIDU] 文生视频响应:', response);
    return response;
  }

  /**
   * 查询任务状态
   *
   * ✅ 正确接口：GET /tasks/{id}/creations（查询特定任务的生成物）
   *
   * @param taskId - 任务 ID
   * @returns 任务状态信息
   */
  async queryTask(taskId: string): Promise<ViduResponse> {
    console.log('[VIDU] ========== 查询任务状态 ==========');
    console.log('[VIDU] 任务ID:', taskId);

    try {
      // 使用正确的接口：GET /tasks/{taskId}/creations
      console.log('[VIDU] 调用接口: /tasks/' + taskId + '/creations');
      const response = await this.get(`/tasks/${taskId}/creations`);

      console.log('[VIDU] API响应:', JSON.stringify(response, null, 2));

      if (!response) {
        throw new ViduError('API返回数据为空', 'INVALID_RESPONSE', 500);
      }

      // 提取任务状态和生成物
      const state = response.state || '';
      let url = '';

      // 从 creations 数组提取 URL（这是官方文档指定的格式）
      if (response.creations && Array.isArray(response.creations) && response.creations.length > 0) {
        url = response.creations[0].url || '';
        console.log('[VIDU] ✓ 从 creations[0].url 提取:', url);
      } else {
        console.log('[VIDU] ⚠ creations 数组为空，任务状态:', state);
      }

      // 判断任务类型（根据模型名称）
      let taskType = 'video';
      const taskModel = response.model?.toLowerCase() || '';

      if (taskModel === 'viduq1' || taskModel === 'viduq2' || taskModel.startsWith('viduq')) {
        taskType = 'image';
        console.log('[VIDU] ✓ 识别为图片任务（模型:', response.model, '）');
      } else if (taskModel.includes('audio')) {
        taskType = 'audio';
        console.log('[VIDU] ✓ 识别为音频任务');
      } else {
        console.log('[VIDU] ✓ 识别为视频任务');
      }

      // 根据任务类型分配URL
      let videoUrl = '';
      let audioUrl = '';
      let imageUrl = '';

      if (taskType === 'image') {
        imageUrl = url;
      } else if (taskType === 'audio') {
        audioUrl = url;
      } else {
        videoUrl = url;
      }

      console.log('[VIDU] 最终结果:');
      console.log('[VIDU] - state:', state);
      console.log('[VIDU] - taskType:', taskType);
      console.log('[VIDU] - imageUrl:', imageUrl);
      console.log('[VIDU] - videoUrl:', videoUrl);
      console.log('[VIDU] - audioUrl:', audioUrl);
      console.log('[VIDU] - progress:', response.progress || '无');
      console.log('[VIDU] =============================');

      // 返回统一格式
      return {
        task_id: taskId,
        state: state,
        video_url: videoUrl,
        audio_url: audioUrl,
        image_url: imageUrl,
        prompt: response.prompt,
        duration: response.duration,
        resolution: response.resolution,
        model: response.model,
        aspect_ratio: response.aspect_ratio,
        created_at: response.created_at,
        credits: response.credits,
        progress: response.progress, // 添加真实进度字段
      };
    } catch (error) {
      if (error instanceof ViduError) {
        throw error;
      }
      throw new ViduError(
        error instanceof Error ? error.message : '查询任务状态失败'
      );
    }
  }

  /**
   * 取消任务
   *
   * 接口地址：POST /tasks/{id}/cancel
   *
   * 功能：取消正在处理的任务
   *
   * @param taskId - 任务 ID
   * @returns 取消结果（成功返回空对象，失败返回错误信息）
   */
  async cancelTask(taskId: string): Promise<ViduResponse> {
    console.log('[VIDU] ========== 取消任务 ==========');
    console.log('[VIDU] 任务ID:', taskId);

    try {
      // 使用 POST 请求到 /tasks/{taskId}/cancel
      const url = `${this.baseUrl}/tasks/${taskId}/cancel`;

      console.log('[VIDU] 发送 POST 请求:', {
        url,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey.substring(0, 20)}...`,
        },
        body: { id: taskId },
      });

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${this.apiKey}`,
        },
        body: JSON.stringify({ id: taskId }),
      });

      // 获取原始响应文本
      const responseText = await response.text();
      console.log('[VIDU] 原始响应:', {
        status: response.status,
        statusText: response.statusText,
        responseText: responseText,
      });

      // 尝试解析 JSON
      let result: any;
      try {
        result = responseText ? JSON.parse(responseText) : {};
      } catch (parseError) {
        console.error('[VIDU] JSON 解析失败:', parseError);
        throw new ViduError(
          `VIDU API 返回无效的 JSON 格式: ${responseText.substring(0, 200)}`
        );
      }

      // 检查响应状态
      if (!response.ok) {
        throw new ViduError(
          result.message || result.reason || 'VIDU API 取消任务失败',
          String(result.code),
          response.status
        );
      }

      console.log('[VIDU] ✓ 任务取消成功');
      console.log('[VIDU] =============================');

      // 成功返回空对象或包含成功信息的对象
      return {
        task_id: taskId,
        state: 'cancelled',
      };
    } catch (error) {
      if (error instanceof ViduError) {
        throw error;
      }
      throw new ViduError(
        error instanceof Error ? error.message : '取消任务失败'
      );
    }
  }

  /**
   * 查询积分
   *
   * 接口地址：GET /credits
   *
   * 功能：查询剩余积分和资源包详情
   *
   * @param showDetail - 是否展示全部生效中的资源包详情（默认 false）
   * @returns 积分信息，包含剩余积分和资源包详情
   */
  async queryCredits(showDetail: boolean = false): Promise<ViduResponse> {
    console.log('[VIDU] ========== 查询积分 ==========');
    console.log('[VIDU] showDetail:', showDetail);

    try {
      // 使用 GET 请求到 /credits
      const url = `${this.baseUrl}/credits?show_detail=${showDetail}`;

      console.log('[VIDU] 发送 GET 请求:', {
        url,
        headers: {
          'Authorization': `Bearer ${this.apiKey.substring(0, 20)}...`,
        },
      });

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${this.apiKey}`,
        },
      });

      // 获取原始响应文本
      const responseText = await response.text();
      console.log('[VIDU] 原始响应:', {
        status: response.status,
        statusText: response.statusText,
        responseText: responseText.substring(0, 500),
      });

      // 尝试解析 JSON
      let result: any;
      try {
        result = responseText ? JSON.parse(responseText) : {};
      } catch (parseError) {
        console.error('[VIDU] JSON 解析失败:', parseError);
        throw new ViduError(
          `VIDU API 返回无效的 JSON 格式: ${responseText.substring(0, 200)}`
        );
      }

      // 检查响应状态
      if (!response.ok) {
        throw new ViduError(
          result.message || result.reason || 'VIDU API 查询积分失败',
          String(result.code),
          response.status
        );
      }

      console.log('[VIDU] ✓ 积分查询成功');
      console.log('[VIDU] - remains:', result.remains);
      console.log('[VIDU] - packages count:', result.packages?.length || 0);
      console.log('[VIDU] =============================');

      // 返回积分信息
      return {
        remains: result.remains,
        packages: result.packages,
      };
    } catch (error) {
      if (error instanceof ViduError) {
        throw error;
      }
      throw new ViduError(
        error instanceof Error ? error.message : '查询积分失败'
      );
    }
  }

  /**
   * 图生视频
   *
   * 接口地址：https://api.vidu.cn/ent/v2/img2video
   *
   * 支持的功能：
   * - 图生视频：输入一张图片，生成视频
   * - 音视频直出：audio=true 时，生成带台词以及背景音的视频
   * - 推荐提示词：is_rec=true 时，系统自动推荐提示词
   * - 错峰模式：off_peak=true 时，积分更低，48小时内生成
   */
  async imageToVideo(params: ImageToVideoParams): Promise<ViduResponse> {
    console.log('[VIDU] 图生视频请求:', {
      hasPrompt: !!params.prompt,
      hasImages: !!params.images?.length,
      duration: params.duration,
      resolution: params.resolution,
      model: params.model,
      audio: params.audio,
      voiceId: params.voiceId,
      isRec: params.isRec,
      movementAmplitude: params.movementAmplitude,
      seed: params.seed,
      offPeak: params.offPeak,
      watermark: params.watermark,
    });

    const requestBody: Record<string, any> = {
      images: params.images,
      model: params.model || 'viduq2-pro',
      duration: params.duration || 5,
      resolution: params.resolution || '720p',
      movement_amplitude: params.movementAmplitude || 'auto',
      seed: params.seed || 0,
    };

    // 可选参数
    if (params.prompt !== undefined) {
      requestBody.prompt = params.prompt;
    }
    if (params.audio !== undefined) {
      requestBody.audio = params.audio;
    }
    if (params.voiceId !== undefined) {
      requestBody.voice_id = params.voiceId;
    }
    if (params.isRec !== undefined) {
      requestBody.is_rec = params.isRec;
    }
    if (params.payload !== undefined) {
      requestBody.payload = params.payload;
    }
    if (params.offPeak !== undefined) {
      requestBody.off_peak = params.offPeak;
    }
    if (params.watermark !== undefined) {
      requestBody.watermark = params.watermark;
    }
    if (params.wmPosition !== undefined) {
      requestBody.wm_position = params.wmPosition;
    }
    if (params.wmUrl !== undefined) {
      requestBody.wm_url = params.wmUrl;
    }
    if (params.metaData !== undefined) {
      requestBody.meta_data = params.metaData;
    }
    if (params.callbackUrl !== undefined) {
      requestBody.callback_url = params.callbackUrl;
    }

    const response = await this.request(ENDPOINTS.imageToVideo, requestBody);

    console.log('[VIDU] 图生视频响应:', response);
    return response;
  }

  /**
   * 首尾帧生成视频
   *
   * 接口地址：https://api.vidu.cn/ent/v2/start-end2video
   *
   * @param params - 首尾帧生成视频参数
   *   - images: 必填，图片数组（两张图，第一张是首帧，第二张是尾帧）
   *   - model: 必填，模型名称
   *   - 其他参数可选
   */
  async startEndToVideo(params: StartEndToVideoParams): Promise<ViduResponse> {
    console.log('[VIDU] 首尾帧生成视频请求:', {
      hasImages: !!params.images?.length,
      imageCount: params.images?.length,
      model: params.model,
      prompt: params.prompt,
      duration: params.duration,
      resolution: params.resolution,
    });

    // 验证必填参数
    if (!params.images || params.images.length !== 2) {
      throw new ViduError('首尾帧生成需要恰好 2 张图片');
    }

    if (!params.model) {
      throw new ViduError('首尾帧生成需要指定模型名称');
    }

    const response = await this.request(ENDPOINTS.startEndToVideo, {
      images: params.images,
      model: params.model,
      prompt: params.prompt || '',
      duration: params.duration || 5,
      seed: params.seed || 0,
      resolution: params.resolution || '720p',
      movement_amplitude: params.movement_amplitude || 'auto',
      bgm: params.bgm || false,
      payload: params.payload || '',
      off_peak: params.off_peak || false,
      watermark: params.watermark || false,
      wm_position: params.wm_position,
      wm_url: params.wm_url,
      meta_data: params.meta_data || '',
      callback_url: params.callback_url,
    });

    console.log('[VIDU] 首尾帧生成视频响应:', response);
    return response;
  }

  /**
   * 参考生视频
   *
   * 接口地址：https://api.vidu.cn/ent/v2/reference2video
   *
   * 支持两种模式：
   * 1. 音视频直出（audio: true）：使用 subjects 参数，生成带台词的音视频
   * 2. 视频直出（bgm: true/false）：使用 images 参数，生成带背景音乐的视频（无台词）
   *
   * @param params - 参考生视频参数
   */
  async reference2Video(params: Reference2VideoParams): Promise<ViduResponse> {
    console.log('[VIDU] 参考生视频请求:', {
      model: params.model,
      hasPrompt: !!params.prompt,
      mode: params.audio ? '音视频直出' : '视频直出',
      hasSubjects: !!params.subjects?.length,
      hasImages: !!params.images?.length,
      subjectCount: params.subjects?.length,
      imageCount: params.images?.length,
      duration: params.duration,
      resolution: params.resolution,
      aspect_ratio: params.aspect_ratio,
      bgm: params.bgm,
    });

    // 验证必填参数
    if (!params.model) {
      throw new ViduError('参考生视频需要指定模型名称');
    }

    if (!params.prompt) {
      throw new ViduError('参考生视频需要提供文本提示词');
    }

    // 音视频直出模式验证
    if (params.audio) {
      if (!params.subjects || params.subjects.length === 0) {
        throw new ViduError('音视频直出模式需要提供 subjects 参数（主体信息）');
      }

      if (params.subjects.length < 1 || params.subjects.length > 7) {
        throw new ViduError('主体数量必须在 1-7 之间');
      }

      // 验证每个主体
      params.subjects.forEach((subject, index) => {
        if (!subject.id) {
          throw new ViduError(`主体 ${index + 1} 缺少 id`);
        }

        if (!subject.images || subject.images.length === 0) {
          throw new ViduError(`主体 ${subject.id} 缺少图片`);
        }

        if (subject.images.length > 3) {
          throw new ViduError(`主体 ${subject.id} 的图片数量不能超过 3 张`);
        }
      });

      // 构建请求体（音视频直出模式）
      const requestBody = {
        model: params.model,
        subjects: params.subjects,
        prompt: params.prompt,
        audio: true,
        duration: params.duration,
        seed: params.seed || 0,
        aspect_ratio: params.aspect_ratio || '16:9',
        resolution: params.resolution,
        movement_amplitude: params.movement_amplitude || 'auto',
        payload: params.payload || '',
        off_peak: params.off_peak || false,
        watermark: params.watermark || false,
        wm_position: params.wm_position,
        wm_url: params.wm_url,
        meta_data: params.meta_data || '',
        callback_url: params.callback_url,
      };

      console.log('[VIDU] 音视频直出请求体:', JSON.stringify(requestBody, null, 2));
      const response = await this.request(ENDPOINTS.reference2Video, requestBody);
      console.log('[VIDU] 参考生视频响应:', response);
      return response;
    }

    // 视频直出模式验证
    if (!params.images || params.images.length === 0) {
      throw new ViduError('视频直出模式需要提供 images 参数（参考图片）');
    }

    if (params.images.length < 1 || params.images.length > 7) {
      throw new ViduError('参考图片数量必须在 1-7 之间');
    }

    // vidu2.0 模型只支持 1-3 张图片
    if (params.model === 'vidu2.0' && params.images.length > 3) {
      throw new ViduError('vidu2.0 模型最多支持 3 张参考图片');
    }

    // 构建请求体（视频直出模式）
    const requestBody = {
      model: params.model,
      images: params.images,
      prompt: params.prompt,
      bgm: params.bgm || false,
      duration: params.duration,
      seed: params.seed || 0,
      aspect_ratio: params.aspect_ratio || '16:9',
      resolution: params.resolution,
      movement_amplitude: params.movement_amplitude || 'auto',
      payload: params.payload || '',
      off_peak: params.off_peak || false,
      watermark: params.watermark || false,
      wm_position: params.wm_position,
      wm_url: params.wm_url,
      meta_data: params.meta_data || '',
      callback_url: params.callback_url,
    };

    console.log('[VIDU] 视频直出请求体:', JSON.stringify(requestBody, null, 2));
    const response = await this.request(ENDPOINTS.reference2Video, requestBody);
    console.log('[VIDU] 参考生视频响应:', response);
    return response;
  }

  /**
   * 查询任务状态（如果 API 返回 task_id）
   */
  async getTaskStatus(taskId: string): Promise<ViduResponse> {
    console.log('[VIDU] 查询任务状态:', taskId);

    const response = await this.request('/get_task_status', {
      task_id: taskId,
    });

    console.log('[VIDU] 任务状态响应:', response);
    return response;
  }

  /**
   * 文生音频
   *
   * 接口地址：https://api.vidu.cn/ent/v2/text2audio
   *
   * 功能：通过输入提示词，生成一段音频（支持生成音效和背景音乐BGM）
   *
   * @param params - 文生音频参数
   *   - model: 模型名称，可选值：audio1.0
   *   - prompt: 文本提示词，用于生成音频的描述，字符长度不能超过1500个字符
   *   - duration: 音频时长（秒），默认10，可选范围：2-10秒
   *   - seed: 随机种子，若不传或传0则自动生成随机数，传固定值生成确定性结果
   *   - callback_url: Callback协议地址（可选）
   */
  async textToAudio(params: TextToAudioParams): Promise<ViduResponse> {
    console.log('[VIDU] 文生音频请求:', {
      model: params.model,
      prompt: params.prompt?.substring(0, 50),
      duration: params.duration,
      seed: params.seed,
    });

    // 验证必填参数
    if (!params.model) {
      throw new ViduError('文生音频需要指定模型名称');
    }

    if (!params.prompt) {
      throw new ViduError('文生音频需要提供文本提示词');
    }

    // 验证提示词长度
    if (params.prompt.length > 1500) {
      throw new ViduError('提示词长度不能超过1500个字符');
    }

    // 验证时长范围
    if (params.duration && (params.duration < 2 || params.duration > 10)) {
      throw new ViduError('音频时长必须在2-10秒之间');
    }

    const requestBody: Record<string, any> = {
      model: params.model,
      prompt: params.prompt,
      duration: params.duration || 10,
      seed: params.seed || 0,
    };

    // 可选参数
    if (params.callback_url) {
      requestBody.callback_url = params.callback_url;
    }

    const response = await this.request(ENDPOINTS.textToAudio, requestBody);

    console.log('[VIDU] 文生音频响应:', response);
    return response;
  }

  /**
   * 可控文生音效
   *
   * 接口地址：https://api.vidu.cn/ent/v2/timing2audio
   *
   * 功能：支持通过输入提示词，生成一段可控时序的音效（不支持输出背景音乐BGM）
   * 用户可以基于时间轴，灵活控制多个事件音效的触发时长
   *
   * @param params - 可控文生音效参数
   *   - model: 模型名称，可选值：audio1.0
   *   - duration: 音频时长（秒），默认10，可选范围：2-10秒
   *   - timing_prompts: 可控音效参数数组，每个事件包含from、to、prompt
   *   - seed: 随机种子，若不传或传0则自动生成随机数，传固定值生成确定性结果
   *   - callback_url: Callback协议地址（可选）
   */
  async timing2Audio(params: Timing2AudioParams): Promise<ViduResponse> {
    console.log('[VIDU] 可控文生音效请求:', {
      model: params.model,
      duration: params.duration,
      eventCount: params.timing_prompts?.length,
      seed: params.seed,
    });

    // 验证必填参数
    if (!params.model) {
      throw new ViduError('可控文生音效需要指定模型名称');
    }

    if (!params.timing_prompts || params.timing_prompts.length === 0) {
      throw new ViduError('可控文生音效需要提供至少一个音效事件');
    }

    // 验证时长范围
    if (params.duration && (params.duration < 2 || params.duration > 10)) {
      throw new ViduError('音频时长必须在2-10秒之间');
    }

    // 验证每个时间轴事件
    const duration = params.duration || 10;
    params.timing_prompts.forEach((event, index) => {
      if (!event.prompt || event.prompt.trim() === '') {
        throw new ViduError(`事件 ${index + 1} 缺少提示词`);
      }

      if (event.prompt.length > 1500) {
        throw new ViduError(`事件 ${index + 1} 的提示词长度不能超过1500个字符`);
      }

      if (event.from < 0 || event.from > duration) {
        throw new ViduError(`事件 ${index + 1} 的起始时间必须在 [0, ${duration}] 区间内`);
      }

      if (event.to < 0 || event.to > duration) {
        throw new ViduError(`事件 ${index + 1} 的结束时间必须在 [0, ${duration}] 区间内`);
      }

      if (event.from >= event.to) {
        throw new ViduError(`事件 ${index + 1} 的起始时间必须小于结束时间`);
      }
    });

    const requestBody: Record<string, any> = {
      model: params.model,
      duration: params.duration || 10,
      timing_prompts: params.timing_prompts,
      seed: params.seed || 0,
    };

    // 可选参数
    if (params.callback_url) {
      requestBody.callback_url = params.callback_url;
    }

    console.log('[VIDU] 可控文生音效请求体:', JSON.stringify(requestBody, null, 2));

    const response = await this.request(ENDPOINTS.timing2Audio, requestBody);

    console.log('[VIDU] 可控文生音效响应:', response);
    return response;
  }

  /**
   * 复刻任务
   *
   * 接口地址：https://api.vidu.cn/ent/v2/trending-replicate
   *
   * 功能：支持通过输入原视频和参考图片，生成风格相似的视频
   *
   * @param params - 复刻任务参数
   *   - video_url: 必填，需要复刻的原视频（支持 Base64 编码或视频URL）
   *   - images: 必填，用户需要复刻的商品图、模特图（1-7张）
   *   - prompt: 可选，用户提示词，生成视频的文本描述（字符长度不能超过2000个字符）
   *   - aspect_ratio: 可选，输出比例，默认16:9，可选值：1:1, 16:9, 9:16, 4:3, 3:4
   *   - resolution: 可选，清晰度，默认1080p，可选值：540p, 720p, 1080p
   *   - remove_audio: 可选，是否去除原视频声音，默认false
   *   - callback_url: 可选，Callback协议地址
   */
  async trendingReplicate(params: TrendingReplicateParams): Promise<ViduResponse> {
    console.log('[VIDU] 复刻任务请求:', {
      hasVideoUrl: !!params.video_url,
      imageCount: params.images?.length,
      hasPrompt: !!params.prompt,
      aspectRatio: params.aspect_ratio,
      resolution: params.resolution,
      removeAudio: params.remove_audio,
    });

    // 验证必填参数
    if (!params.video_url) {
      throw new ViduError('复刻任务需要提供原视频URL');
    }

    if (!params.images || params.images.length === 0) {
      throw new ViduError('复刻任务需要提供至少一张参考图片');
    }

    if (params.images.length > 7) {
      throw new ViduError('复刻任务最多支持7张参考图片');
    }

    // 验证提示词长度
    if (params.prompt && params.prompt.length > 2000) {
      throw new ViduError('提示词长度不能超过2000个字符');
    }

    // 验证比例
    const validAspectRatios = ['1:1', '16:9', '9:16', '4:3', '3:4'];
    if (params.aspect_ratio && !validAspectRatios.includes(params.aspect_ratio)) {
      throw new ViduError(`无效的比例值，可选值：${validAspectRatios.join(', ')}`);
    }

    // 验证分辨率
    const validResolutions = ['540p', '720p', '1080p'];
    if (params.resolution && !validResolutions.includes(params.resolution)) {
      throw new ViduError(`无效的分辨率值，可选值：${validResolutions.join(', ')}`);
    }

    const requestBody: Record<string, any> = {
      video_url: params.video_url,
      images: params.images,
    };

    // 可选参数
    if (params.prompt !== undefined) {
      requestBody.prompt = params.prompt;
    }
    if (params.aspect_ratio !== undefined) {
      requestBody.aspect_ratio = params.aspect_ratio;
    }
    if (params.resolution !== undefined) {
      requestBody.resolution = params.resolution;
    }
    if (params.remove_audio !== undefined) {
      requestBody.remove_audio = params.remove_audio;
    }
    if (params.callback_url !== undefined) {
      requestBody.callback_url = params.callback_url;
    }

    const response = await this.request(ENDPOINTS.trendingReplicate, requestBody);

    console.log('[VIDU] 复刻任务响应:', response);
    return response;
  }

  /**
   * 查询复刻任务状态
   *
   * 接口地址：https://api.vidu.cn/ent/v2/tasks/{id}/creations
   *
   * 功能：查询复刻任务的生成进度和结果
   *
   * @param taskId - 任务 ID
   * @returns 任务状态信息和生成物列表
   */
  async queryReplicateTask(taskId: string): Promise<ViduResponse> {
    console.log('[VIDU] 查询复刻任务状态:', taskId);

    const response = await this.get(ENDPOINTS.queryReplicateTask(taskId));

    console.log('[VIDU] 复刻任务状态响应:', response);
    return response;
  }

  /**
   * 一键生成MV
   *
   * 接口地址：https://api.vidu.cn/ent/v2/one-click/mv
   *
   * 功能：支持通过输入图片和音频，一键生成MV视频
   *
   * @param params - 一键生成MV参数
   *   - images: 必填，用户生成mv时的模特图片或风格图片（1-7张）
   *   - audio_url: 必填，需要生成mv的音频URL（10-180秒）
   *   - prompt: 可选，用户提示词，生成mv视频的文本描述（不超过3000个字符）
   *   - aspect_ratio: 可选，输出比例，默认16:9，可选值：1:1, 16:9, 9:16, 4:3, 3:4
   *   - resolution: 可选，清晰度，默认720p，可选值：540p, 720p, 1080p
   *   - add_subtitle: 可选，是否需要字幕，默认为false
   */
  async oneClickMv(params: OneClickMvParams): Promise<ViduResponse> {
    console.log('[VIDU] 一键生成MV请求:', {
      imageCount: params.images?.length,
      hasAudioUrl: !!params.audio_url,
      hasPrompt: !!params.prompt,
      aspectRatio: params.aspect_ratio,
      resolution: params.resolution,
      addSubtitle: params.add_subtitle,
    });

    // 验证必填参数
    if (!params.images || params.images.length === 0) {
      throw new ViduError('一键生成MV需要提供至少一张图片');
    }

    if (params.images.length > 7) {
      throw new ViduError('一键生成MV最多支持7张图片');
    }

    if (!params.audio_url) {
      throw new ViduError('一键生成MV需要提供音频URL');
    }

    // 验证提示词长度
    if (params.prompt && params.prompt.length > 3000) {
      throw new ViduError('提示词长度不能超过3000个字符');
    }

    // 验证比例
    const validAspectRatios = ['1:1', '16:9', '9:16', '4:3', '3:4'];
    if (params.aspect_ratio && !validAspectRatios.includes(params.aspect_ratio)) {
      throw new ViduError(`无效的比例值，可选值：${validAspectRatios.join(', ')}`);
    }

    // 验证分辨率
    const validResolutions = ['540p', '720p', '1080p'];
    if (params.resolution && !validResolutions.includes(params.resolution)) {
      throw new ViduError(`无效的分辨率值，可选值：${validResolutions.join(', ')}`);
    }

    const requestBody: Record<string, any> = {
      images: params.images,
      audio_url: params.audio_url,
    };

    // 可选参数
    if (params.prompt !== undefined) {
      requestBody.prompt = params.prompt;
    }
    if (params.aspect_ratio !== undefined) {
      requestBody.aspect_ratio = params.aspect_ratio;
    }
    if (params.resolution !== undefined) {
      requestBody.resolution = params.resolution;
    }
    if (params.add_subtitle !== undefined) {
      requestBody.add_subtitle = params.add_subtitle;
    }

    const response = await this.request(ENDPOINTS.oneClickMv, requestBody);

    console.log('[VIDU] 一键生成MV响应:', response);
    return response;
  }

  /**
   * 查询一键生成MV任务状态
   *
   * 接口地址：https://api.vidu.cn/ent/v2/tasks/{id}/creations
   *
   * 功能：查询一键生成MV任务的生成进度和结果
   *
   * @param taskId - 任务 ID
   * @returns 任务状态信息和生成物列表
   */
  async queryOneClickMvTask(taskId: string): Promise<ViduResponse> {
    console.log('[VIDU] 查询一键生成MV任务状态:', taskId);

    const response = await this.get(ENDPOINTS.queryOneClickMvTask(taskId));

    console.log('[VIDU] 一键生成MV任务状态响应:', response);
    return response;
  }

  /**
   * 参考生图
   *
   * 接口地址：https://api.vidu.cn/ent/v2/reference2image
   *
   * 功能：支持文生图、图片编辑、参考生图
   * - 文生图：viduq2模型，不上传images参数
   * - 图片编辑/参考生图：上传1-7张参考图
   *
   * @param params - 参考生图参数
   */
  async reference2Image(params: Reference2ImageParams): Promise<ViduResponse> {
    console.log('[VIDU] 参考生图请求:', {
      model: params.model,
      prompt: params.prompt?.substring(0, 50),
      imageCount: params.images?.length || 0,
      seed: params.seed,
      aspect_ratio: params.aspect_ratio,
      resolution: params.resolution,
    });

    // 验证必填参数
    if (!params.model) {
      throw new ViduError('参考生图需要指定模型名称');
    }

    if (!params.prompt) {
      throw new ViduError('参考生图需要提供文本提示词');
    }

    // 验证模型名称
    const validModels = ['viduq2', 'viduq1'];
    if (!validModels.includes(params.model)) {
      throw new ViduError(`无效的模型名称，可选值：${validModels.join(', ')}`);
    }

    // 验证图片数量
    if (params.images !== undefined && params.images !== null) {
      if (params.model === 'viduq1') {
        // viduq1 需要 1-7 张图片
        if (params.images.length < 1 || params.images.length > 7) {
          throw new ViduError('viduq1 模型需要上传 1-7 张图片');
        }
      } else {
        // viduq2 支持 0-7 张图片
        if (params.images.length > 7) {
          throw new ViduError('最多支持 7 张参考图片');
        }
      }
    } else if (params.model === 'viduq1') {
      // viduq1 模型必须上传图片
      throw new ViduError('viduq1 模型必须上传至少 1 张图片');
    }

    // 验证提示词长度
    if (params.prompt.length > 2000) {
      throw new ViduError('提示词长度不能超过2000个字符');
    }

    // 验证比例
    if (params.aspect_ratio) {
      const validAspectRatios = params.model === 'viduq1'
        ? ['16:9', '9:16', '1:1', '3:4', '4:3']
        : ['16:9', '9:16', '1:1', '3:4', '4:3', '21:9', '2:3', '3:2', 'auto'];

      if (!validAspectRatios.includes(params.aspect_ratio)) {
        throw new ViduError(`无效的比例值，可选值：${validAspectRatios.join(', ')}`);
      }
    }

    // 验证分辨率
    if (params.resolution) {
      const validResolutions = params.model === 'viduq1'
        ? ['1080p']
        : ['1080p', '2K', '4K'];

      if (!validResolutions.includes(params.resolution)) {
        throw new ViduError(`无效的分辨率值，可选值：${validResolutions.join(', ')}`);
      }
    }

    const requestBody: Record<string, any> = {
      model: params.model,
      prompt: params.prompt,
    };

    // 可选参数
    if (params.images && params.images.length > 0) {
      requestBody.images = params.images;
    }
    if (params.seed !== undefined) {
      requestBody.seed = params.seed;
    }
    if (params.aspect_ratio !== undefined) {
      requestBody.aspect_ratio = params.aspect_ratio;
    }
    if (params.resolution !== undefined) {
      requestBody.resolution = params.resolution;
    }
    if (params.payload !== undefined) {
      requestBody.payload = params.payload;
    }
    if (params.callback_url !== undefined) {
      requestBody.callback_url = params.callback_url;
    }

    const response = await this.request(ENDPOINTS.reference2Image, requestBody);

    console.log('[VIDU] 参考生图响应:', response);
    return response;
  }
}

/**
 * 导出默认客户端实例
 */
export const viduClient = new ViduClient();
