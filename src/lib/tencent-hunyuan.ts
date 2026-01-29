/**
 * 腾讯混元生图API集成
 * 支持地区配置，解决河南用户地区选择问题
 */

// 支持的地区列表
export const TENCENT_REGIONS = [
  { id: 'ap-shanghai', name: '华东-上海（推荐河南用户）' },
  { id: 'ap-guangzhou', name: '华南-广州' },
];

// 默认地区（对河南用户最优）
// 注意：腾讯AI Art API不支持北京地区，上海地区对河南用户较优
export const DEFAULT_REGION = 'ap-shanghai';

// 混元生图（2.0）风格列表
export const TEXT_TO_IMAGE_STYLES = [
  { id: 1, name: '宫崎骏风格' },
  { id: 2, name: '新海诚风格' },
  { id: 3, name: '去旅行风格' },
  { id: 4, name: '水彩风格' },
  { id: 5, name: '像素风格' },
  { id: 6, name: '童话世界风格' },
  { id: 7, name: '奇趣卡通风格' },
  { id: 8, name: '赛博朋克风格' },
  { id: 9, name: '极简风格' },
  { id: 10, name: '复古风格' },
  { id: 11, name: '暗黑系风格' },
  { id: 12, name: '波普风风格' },
  { id: 13, name: '糖果色风格' },
  { id: 14, name: '胶片电影风格' },
  { id: 15, name: '素描风格' },
  { id: 16, name: '水墨画风格' },
  { id: 17, name: '油画风格' },
  { id: 18, name: '粉笔风格' },
  { id: 19, name: '粘土风格' },
  { id: 20, name: '毛毡风格' },
  { id: 21, name: '刺绣风格' },
  { id: 22, name: '彩铅风格' },
  { id: 23, name: '莫奈风格' },
  { id: 24, name: '毕加索风格' },
  { id: 25, name: '穆夏风格' },
  { id: 26, name: '古风二次元风格' },
  { id: 27, name: '都市二次元风格' },
  { id: 28, name: '悬疑风格' },
  { id: 29, name: '校园风格' },
  { id: 30, name: '都市异能风格' },
];

// 百变头像风格列表（人像模式）
export const AVATAR_STYLES = [
  { id: 'flower', name: '花冠' },
  { id: 'water', name: '水彩' },
  { id: 'pencil', name: '素描' },
  { id: 'anime', name: '动漫' },
  { id: 'cyber', name: '赛博' },
  { id: 'cartoon', name: '卡通' },
  { id: 'pop', name: '波普' },
  { id: '3d', name: '3D' },
  { id: 'painting', name: '油画' },
  { id: 'ink', name: '水墨' },
  { id: 'clay', name: '粘土' },
  { id: 'pixel', name: '像素' },
  { id: 'comic', name: '漫画' },
  { id: 'realistic', name: '写实' },
  { id: 'fantasy', name: '幻想' },
  { id: 'fairy', name: '仙侠' },
  { id: 'candy', name: '糖果' },
  { id: 'neon', name: '霓虹' },
  { id: 'vintage', name: '复古' },
  { id: 'cool', name: '酷炫' },
];

// API配置
interface HunyuanConfig {
  secretId: string;
  secretKey: string;
  region?: string;
}

// 混元生图（2.0）请求参数 - TextToImageRapid
interface TextToImageRapidRequest {
  prompt: string;
  resolution?: string; // 分辨率，默认1024:1024
  seed?: number; // 随机种子，0或不传表示随机
  image?: string; // 参考图片（Base64或URL）
  style?: string; // 风格编号 (1-30)
  rspImgType?: 'base64' | 'url';
  logoAdd?: 0 | 1;
  logoParam?: {
    logoUrl: string;
    logoRect?: { x: number; y: number; width: number; height: number };
  };
}

// 混元文生图（Lite版）请求参数 - TextToImageLite
interface TextToImageLiteRequest {
  prompt: string;
  negativePrompt?: string; // 反向提示词，最多1024个utf-8字符
  resolution?: string; // 分辨率，默认1024:1024
  seed?: number; // 随机种子，0或不传表示随机
  logoAdd?: 0 | 1; // 是否添加标识，默认1
  logoParam?: {
    logoUrl: string;
    logoRect?: { X: number; Y: number; Width: number; Height: number };
  };
  rspImgType?: 'base64' | 'url'; // 返回方式，默认base64
}

// 混元生图（3.0）请求参数 - SubmitTextToImageJob（异步）
interface SubmitTextToImageJobRequest {
  prompt: string;
  resolution?: string; // 生成图分辨率（宽高比），默认1:1，支持：1:1, 3:4, 4:3, 9:16, 16:9
  seed?: number; // 随机种子
  logoAdd?: 0 | 1; // 是否添加水印，默认1
  logoParam?: {
    logoUrl: string;
    logoRect?: { x: number; y: number; width: number; height: number };
  };
  revise?: 0 | 1; // 是否开启prompt改写，默认开启（1），关闭为0
  // 注意：SubmitTextToImageJob接口不支持rspImgType参数，默认返回URL格式
}

// 保留原有的请求参数定义（用于图生图）
interface TextToImageRequest {
  prompt: string;
  negativePrompt?: string;
  styles?: string[];
  resolution?: string; // 支持: origin, 768:768, 768:1024, 1024:768
  rspImgType?: 'base64' | 'url';
  logoAdd?: 0 | 1;
  logoParam?: {
    logoUrl: string;
    logoRect?: { x: number; y: number; width: number; height: number };
  };
}

// 图生图请求参数
interface ImageToImageRequest {
  prompt: string;
  inputImage?: string; // Base64
  inputUrl?: string; // URL
  negativePrompt?: string;
  styles?: string[];
  resultConfig?: {
    resolution?: string;
  };
  strength?: number; // 0-1
  rspImgType?: 'base64' | 'url';
  logoAdd?: 0 | 1;
  logoParam?: {
    logoUrl: string;
    logoRect?: { x: number; y: number; width: number; height: number };
  };
  enhanceImage?: 0 | 1;
  restoreFace?: number; // 0-6
}

interface ImageGenerationResponse {
  ResultImage: string;
  RequestId: string;
  Seed?: number; // TextToImageLite 接口返回的随机种子
}

export class TencentHunyuanClient {
  private secretId: string;
  private secretKey: string;
  private region: string;
  private baseUrl = 'aiart.tencentcloudapi.com';
  private service = 'aiart';

  // Action 到版本的映射
  private static readonly ACTION_VERSION_MAP: Record<string, string> = {
    'TextToImageLite': '2022-12-29', // 混元生图2.0
    'TextToImageRapid': '2022-12-29', // 混元生图Rapid
    'TextToImage': '2022-12-29', // 混元生图标准版（同步接口）
    'ImageToImage': '2022-12-29', // 混元图生图
    'GenerateAvatar': '2022-12-29', // 混元百变头像
    'SubmitTemplateToImageJob': '2024-04-22', // 混元图片特效
    'QueryTemplateToImageJob': '2024-04-22', // 混元图片特效查询
    'SubmitTextToImageJob': '2022-12-29', // 混元文生图3.0异步
    'QueryTextToImageJob': '2022-12-29', // 混元文生图3.0异步查询
  };

  // Action 到服务的映射
  private static readonly ACTION_SERVICE_MAP: Record<string, string> = {
    'TextToImageLite': 'aiart', // 混元生图2.0（使用aiart服务）
    'TextToImageRapid': 'aiart', // 混元生图Rapid（使用aiart服务）
    'TextToImage': 'aiart', // 混元生图标准版（使用aiart服务）
    'ImageToImage': 'aiart', // 混元图生图（使用aiart服务）
    'GenerateAvatar': 'aiart', // 混元百变头像（使用aiart服务）
    'SubmitTemplateToImageJob': 'hunyuan', // 混元图片特效（使用hunyuan服务）
    'QueryTemplateToImageJob': 'hunyuan', // 混元图片特效查询（使用hunyuan服务）
    'SubmitTextToImageJob': 'aiart', // 混元文生图3.0异步（使用aiart服务）
    'QueryTextToImageJob': 'aiart', // 混元文生图3.0异步查询（使用aiart服务）
  };

  constructor(config: HunyuanConfig) {
    this.secretId = config.secretId;
    this.secretKey = config.secretKey;
    this.region = config.region || DEFAULT_REGION;
  }

  /**
   * 设置地区
   */
  setRegion(region: string): void {
    if (TENCENT_REGIONS.some(r => r.id === region)) {
      this.region = region;
    } else {
      throw new Error(`不支持的地区: ${region}`);
    }
  }

  /**
   * 获取当前地区
   */
  getRegion(): string {
    return this.region;
  }

  /**
   * 生成腾讯云API签名（TC3-HMAC-SHA256）
   */
  private async sign(
    method: string,
    url: string,
    payload: any,
    timestamp: number,
    date: string,
    service: string,
    baseUrl: string
  ): Promise<{ authorization: string; 'x-tc-timestamp': number }> {
    const crypto = require('crypto');

    // 按字典序排序payload字段（腾讯云API签名要求）
    const sortedPayload: Record<string, any> = {};
    Object.keys(payload)
      .sort()
      .forEach(key => {
        sortedPayload[key] = payload[key];
      });

    // 1. 拼接规范请求串
    const httpRequestMethod = method;
    const canonicalUri = '/';
    const canonicalQueryString = '';
    const canonicalHeaders = `content-type:application/json; charset=utf-8\nhost:${baseUrl}\n`;
    const signedHeaders = 'content-type;host';
    const hashedRequestPayload = crypto
      .createHash('sha256')
      .update(JSON.stringify(sortedPayload))
      .digest('hex');
    const canonicalRequest =
      httpRequestMethod +
      '\n' +
      canonicalUri +
      '\n' +
      canonicalQueryString +
      '\n' +
      canonicalHeaders +
      '\n' +
      signedHeaders +
      '\n' +
      hashedRequestPayload;

    // 2. 拼接待签名字符串
    const credentialScope = `${date}/${service}/tc3_request`;
    const hashedCanonicalRequest = crypto
      .createHash('sha256')
      .update(canonicalRequest)
      .digest('hex');
    const stringToSign =
      'TC3-HMAC-SHA256\n' +
      timestamp +
      '\n' +
      credentialScope +
      '\n' +
      hashedCanonicalRequest;

    // 3. 计算签名
    const secretDate = crypto
      .createHmac('sha256', 'TC3' + this.secretKey)
      .update(date)
      .digest();
    const secretService = crypto
      .createHmac('sha256', secretDate)
      .update(this.service)
      .digest();
    const secretSigning = crypto
      .createHmac('sha256', secretService)
      .update('tc3_request')
      .digest();
    const signature = crypto
      .createHmac('sha256', secretSigning)
      .update(stringToSign)
      .digest('hex');

    // 4. 拼接 Authorization
    const authorization =
      'TC3-HMAC-SHA256 ' +
      `Credential=${this.secretId}/${credentialScope}, ` +
      `SignedHeaders=${signedHeaders}, ` +
      `Signature=${signature}`;

    return {
      authorization,
      'x-tc-timestamp': timestamp,
    };
  }

  /**
   * 调用腾讯混元API
   */
  private async callApi(action: string, payload: any): Promise<any> {
    const crypto = require('crypto');

    // 从映射表获取版本和服务，如果没有则使用默认版本和服务
    const version = TencentHunyuanClient.ACTION_VERSION_MAP[action] || '2022-12-29';
    const service = TencentHunyuanClient.ACTION_SERVICE_MAP[action] || 'aiart';
    const baseUrl = `${service}.tencentcloudapi.com`;

    console.log('API映射:', { action, version, service, baseUrl });

    const url = `https://${baseUrl}/`;
    const timestamp = Math.floor(Date.now() / 1000);
    const date = new Date(timestamp * 1000).toISOString().substr(0, 10);

    const signedHeaders = await this.sign('POST', url, payload, timestamp, date, service, baseUrl);

    console.log('发送API请求:', {
      action,
      version,
      region: this.region,
      timestamp,
      date,
      'payload长度': JSON.stringify(payload).length,
    });

    // 按字典序排序payload字段
    const sortedPayload: Record<string, any> = {};
    Object.keys(payload)
      .sort()
      .forEach(key => {
        sortedPayload[key] = payload[key];
      });

    const postData = JSON.stringify(sortedPayload);

    console.log('HTTPS请求选项:', {
      url,
      'Content-Length': postData.length,
    });

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': signedHeaders.authorization,
          'Content-Type': 'application/json; charset=utf-8',
          'X-TC-Action': action,
          'X-TC-Timestamp': signedHeaders['x-tc-timestamp'].toString(),
          'X-TC-Region': this.region,
          'X-TC-Version': version,
          'X-TC-Language': 'zh-CN',
        },
        body: postData,
        // Node.js fetch默认超时是无限的，我们需要设置一个合理的超时
        // 使用AbortController实现超时
        signal: AbortSignal.timeout(180000), // 3分钟超时
      });

      console.log('HTTPS响应:', {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries()),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('HTTP错误响应:', errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.text();
      console.log('响应数据长度:', data.length);

      const result = JSON.parse(data);
      console.log('解析后的响应:', { hasError: !!result.Response?.Error });

      if (result.Response.Error) {
        console.error('API业务错误:', result.Response.Error);
        throw new Error(`腾讯混元API错误: ${result.Response.Error.Code} - ${result.Response.Error.Message}`);
      }

      return result.Response;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        console.error('HTTPS请求超时');
        throw new Error('腾讯混元API请求超时，请稍后重试');
      }
      console.error('HTTPS请求错误:', error);
      throw new Error(`腾讯混元API调用失败: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * 文生图 - 混元生图（2.0）
   * 使用 TextToImageRapid 接口（同步，直接返回图片）
   */
  async textToImageRapid(request: TextToImageRapidRequest): Promise<ImageGenerationResponse> {
    const {
      prompt,
      resolution = '1024:1024', // 默认分辨率
      seed,
      image,
      style = '1', // 默认使用宫崎骏风格
      rspImgType = 'base64',
      logoAdd = 1, // 启用logo
    } = request;

    const payload: any = {
      Prompt: prompt,
      Resolution: resolution,
      RspImgType: rspImgType,
      LogoAdd: logoAdd,
    };

    // 添加Style参数（可选）
    if (style) {
      payload.Style = style;
    }

    // 添加Seed参数（可选）
    if (seed !== undefined) {
      payload.Seed = seed;
    }

    // 添加Image参数（可选，用于图生图）
    if (image) {
      // 判断是URL还是Base64
      if (image.startsWith('http://') || image.startsWith('https://')) {
        payload.Image = { Url: image };
      } else {
        // Base64格式
        payload.Image = { Base64: image };
      }
    }

    const response = await this.callApi('TextToImageRapid', payload);

    if (!response.ResultImage) {
      throw new Error('未获取到生成的图片');
    }

    return {
      ResultImage: response.ResultImage,
      RequestId: response.RequestId,
      Seed: response.Seed,
    };
  }

  /**
   * 文生图 - 混元文生图（Lite版）
   * 使用 TextToImageLite 接口（同步，直接返回图片）
   */
  async textToImageLite(request: TextToImageLiteRequest): Promise<ImageGenerationResponse> {
    const {
      prompt,
      negativePrompt,
      resolution = '1024:1024', // 默认分辨率
      seed,
      logoAdd = 1,
      logoParam,
      rspImgType = 'base64',
    } = request;

    const payload: any = {
      Prompt: prompt,
      Resolution: resolution,
      RspImgType: rspImgType,
      LogoAdd: logoAdd,
    };

    if (negativePrompt) {
      payload.NegativePrompt = negativePrompt;
    }

    if (seed !== undefined) {
      payload.Seed = seed;
    }

    if (logoParam) {
      payload.LogoParam = logoParam;
    }

    const response = await this.callApi('TextToImageLite', payload);

    if (!response.ResultImage) {
      throw new Error('未获取到生成的图片');
    }

    return {
      ResultImage: response.ResultImage,
      RequestId: response.RequestId,
      Seed: response.Seed,
    };
  }

  /**
   * 文生图 - 混元生图（标准版）
   * 使用 TextToImage 接口（同步，直接返回图片）
   */
  async textToImage(request: TextToImageRequest): Promise<ImageGenerationResponse> {
    const {
      prompt,
      negativePrompt,
      styles = ['201'], // 默认使用日系动漫风格
      resolution = '768:768',
      rspImgType = 'base64',
      logoAdd = 1,
    } = request;

    const payload: any = {
      Prompt: prompt,
      RspImgType: rspImgType,
      LogoAdd: logoAdd,
    };

    // 不传分辨率参数，使用默认值
    // 不传Styles参数，使用默认风格

    if (negativePrompt) {
      payload.NegativePrompt = negativePrompt;
    }

    const response = await this.callApi('TextToImage', payload);

    if (!response.ResultImage) {
      throw new Error('未获取到生成的图片');
    }

    return {
      ResultImage: response.ResultImage,
      RequestId: response.RequestId,
    };
  }

  /**
   * 图生图
   */
  async imageToImage(request: ImageToImageRequest): Promise<ImageGenerationResponse> {
    const {
      prompt,
      inputImage,
      inputUrl,
      negativePrompt,
      styles = ['201'], // 默认使用日系动漫风格
      resultConfig,
      strength = 0.7,
      rspImgType = 'base64',
      logoAdd = 1,
      enhanceImage = 0,
      restoreFace = 0,
    } = request;

    if (!inputImage && !inputUrl) {
      throw new Error('请提供参考图片（InputImage或InputUrl）');
    }

    const payload: any = {
      Prompt: prompt,
      Styles: styles,
      Strength: strength,
      RspImgType: rspImgType,
      LogoAdd: logoAdd,
      EnhanceImage: enhanceImage,
      RestoreFace: restoreFace,
    };

    if (inputUrl) {
      payload.InputUrl = inputUrl;
    } else if (inputImage) {
      payload.InputImage = inputImage;
    }

    if (negativePrompt) {
      payload.NegativePrompt = negativePrompt;
    }

    if (resultConfig) {
      payload.ResultConfig = resultConfig;
    }

    const response = await this.callApi('ImageToImage', payload);

    if (!response.ResultImage) {
      throw new Error('未获取到生成的图片');
    }

    return {
      ResultImage: response.ResultImage,
      RequestId: response.RequestId,
    };
  }

  /**
   * 百变头像
   * 使用 GenerateAvatar 接口（同步，直接返回图片）
   */
  async generateAvatar(request: {
    type?: 'human' | 'pet'; // human: 人像头像, pet: 萌宠贴纸
    style?: string; // 头像风格（仅人像模式生效）
    inputImage?: string; // 输入图 Base64 数据
    inputUrl?: string; // 输入图 URL
    filter?: 0 | 1; // 人像图质量检测开关，默认开启（1）
    logoAdd?: 0 | 1; // 添加标识开关，默认1
    logoParam?: {
      logoUrl: string;
      logoRect?: { x: number; y: number; width: number; height: number };
    };
    rspImgType?: 'base64' | 'url'; // 返回格式
  }): Promise<{ ResultImage: string; RequestId: string }> {
    const {
      type = 'human',
      style,
      inputImage,
      inputUrl,
      filter = 1,
      logoAdd = 1,
      logoParam,
      rspImgType = 'base64',
    } = request;

    if (!inputImage && !inputUrl) {
      throw new Error('请提供输入图片（InputImage或InputUrl）');
    }

    const payload: any = {
      Type: type,
      RspImgType: rspImgType,
      LogoAdd: logoAdd,
      Filter: filter,
    };

    if (inputUrl) {
      payload.InputUrl = inputUrl;
    } else if (inputImage) {
      payload.InputImage = inputImage;
    }

    if (style && type === 'human') {
      payload.Style = style;
    }

    if (logoParam) {
      payload.LogoParam = logoParam;
    }

    const response = await this.callApi('GenerateAvatar', payload);

    if (!response.ResultImage) {
      throw new Error('未获取到生成的头像');
    }

    return {
      ResultImage: response.ResultImage,
      RequestId: response.RequestId,
    };
  }

  /**
   * 混元文生图（3.0）- 提交异步任务
   * 使用 SubmitTextToImageJob 接口（异步，返回JobId）
   * 官方文档：https://cloud.tencent.com/document/product/1668/107933
   */
  async submitTextToImageJob(request: SubmitTextToImageJobRequest): Promise<{ JobId: string; RequestId: string }> {
    const {
      prompt,
      resolution = '1024:1024',
      seed,
      logoAdd = 1,
      logoParam,
      revise = 1,
    } = request;

    const payload: any = {
      Prompt: prompt,
      Resolution: resolution,
      LogoAdd: logoAdd,
      Revise: revise,
    };

    if (seed !== undefined) {
      payload.Seed = seed;
    }

    if (logoParam) {
      payload.LogoParam = logoParam;
    }

    const response = await this.callApi('SubmitTextToImageJob', payload);

    if (!response.JobId) {
      throw new Error('未获取到任务ID');
    }

    return {
      JobId: response.JobId,
      RequestId: response.RequestId,
    };
  }

  /**
   * 混元文生图（3.0）- 查询任务状态
   * 使用 QueryTextToImageJob 接口
   */
  async queryTextToImageJob(jobId: string): Promise<any> {
    const payload: any = {
      JobId: jobId,
    };

    const response = await this.callApi('QueryTextToImageJob', payload);

    return response;
  }

  /**
   * 图片特效 - 提交任务
   * 使用 SubmitTemplateToImageJob 接口（异步，返回JobId）
   */
  async submitTemplateToImageJob(request: {
    inputImage?: string; // 输入图 Base64 数据
    inputUrl?: string; // 输入图 URL
    style?: string; // 绘画风格，当前仅支持美术馆风格（gallerying）
    mode?: 'Person' | 'Pet'; // Person: 人像模式, Pet: 宠物模式
    logoAdd?: 0 | 1; // 添加标识开关，默认1
    logoParam?: {
      logoUrl: string;
      logoRect?: { x: number; y: number; width: number; height: number };
    };
  }): Promise<{ JobId: string; RequestId: string }> {
    const {
      inputImage,
      inputUrl,
      style = 'gallerying',
      mode = 'Person',
      logoAdd = 1,
      logoParam,
    } = request;

    if (!inputImage && !inputUrl) {
      throw new Error('请提供输入图片（InputImage或InputUrl）');
    }

    const payload: any = {
      Style: style,
      Mode: mode,
      LogoAdd: logoAdd,
    };

    if (inputUrl) {
      payload.Image = { Url: inputUrl };
    } else if (inputImage) {
      payload.Image = { Base64: inputImage };
    }

    if (logoParam) {
      payload.LogoParam = logoParam;
    }

    const response = await this.callApi('SubmitTemplateToImageJob', payload);

    if (!response.JobId) {
      throw new Error('未获取到任务ID');
    }

    return {
      JobId: response.JobId,
      RequestId: response.RequestId,
    };
  }

  /**
   * 图片特效 - 查询任务状态
   * 使用 DescribeTemplateToImageJob 接口
   */
  async describeTemplateToImageJob(jobId: string): Promise<any> {
    const payload: any = {
      JobId: jobId,
    };

    const response = await this.callApi('DescribeTemplateToImageJob', payload);

    return response;
  }
}

/**
 * 获取客户端实例
 */
export function getHunyuanClient(): TencentHunyuanClient {
  const secretId = process.env.TENCENT_SECRET_ID;
  const secretKey = process.env.TENCENT_SECRET_KEY;

  if (!secretId || !secretKey) {
    throw new Error('腾讯混元API密钥未配置，请设置 TENCENT_SECRET_ID 和 TENCENT_SECRET_KEY 环境变量');
  }

  return new TencentHunyuanClient({
    secretId,
    secretKey,
    region: process.env.TENCENT_REGION || DEFAULT_REGION,
  });
}

// ==================== 3D模型生成 ====================

// 3D模型生成请求参数
export interface TextTo3DRequest {
  prompt: string;
  mode?: 'rapid' | 'pro'; // rapid: 极速版(1并发), pro: 专业版(3并发)
  meshFormat?: 'OBJ' | 'GLB' | 'GLTF' | 'STL' | 'FBX' | 'USDZ' | 'MP4'; // 输出格式
  imageUrl?: string; // 图片URL（图生3D）
  imageBase64?: string; // 图片Base64（图生3D）
  enablePBR?: boolean; // 是否开启PBR材质生成
  enableGeometry?: boolean; // 是否开启单几何生成选项（白模，仅极速版，开启时不支持OBJ格式，默认生成GLB）
  faceCount?: number; // 生成3D模型的面数（仅专业版）
  generateType?: 'Normal' | 'LowPoly' | 'Geometry' | 'Sketch'; // 生成任务类型（仅专业版）
  polygonType?: 'triangle' | 'quadrilateral'; // 多边形类型（仅专业版LowPoly模式）
}

// 3D模型生成响应
interface TextTo3DResponse {
  JobId: string;
  RequestId: string;
}

// 3D文件信息
interface File3D {
  PreviewImageUrl: string; // 预览图URL
  Type: string; // 文件类型（GLB/GLTF/OBJ/STL/FBX/USDZ/MP4）
  Url: string; // 文件URL
}

// 3D模型任务查询响应
interface TextTo3DJobResult {
  JobId: string;
  Status: string; // WAIT: 等待中, RUN: 执行中, FAIL: 任务失败, DONE: 任务成功
  ErrorCode?: string; // 错误码
  ErrorMessage?: string; // 错误信息
  ResultFile3Ds?: File3D[]; // 生成的3D文件数组
  RequestId: string;
}

// ==================== 3D纹理生成 ====================

// 3D纹理生成任务查询响应
interface TextureTo3DJobResult {
  JobId: string;
  Status: string; // WAIT: 等待中, RUN: 执行中, FAIL: 任务失败, DONE: 任务成功
  ErrorCode?: string; // 错误码
  ErrorMessage?: string; // 错误信息
  ResultFile3D?: File3D; // 生成的3D模型文件（包含纹理）
  RequestId: string;
}

// 3D文件输入（用于纹理生成、减面和UV展开）
export interface File3DInput {
  type: 'OBJ' | 'GLB' | 'FBX'; // 文件类型
  url: string; // 文件URL
}

// 3D纹理生成请求参数
export interface TextureTo3DRequest {
  file3D: File3DInput; // 源3D模型文件
  prompt?: string; // 3D内容的描述（最多200字符）
  imageBase64?: string; // 纹理参考图Base64
  imageUrl?: string; // 纹理参考图URL
  enablePBR?: boolean; // 是否开启PBR材质生成
}

// ==================== 3D减面生成 ====================

// 3D减面生成请求参数
export interface ReduceFaceRequest {
  file3D: File3DInput; // 源3D模型文件（高模）
  polygonType?: 'triangle' | 'quadrilateral'; // 多边形类型，默认为triangle
  faceLevel?: 'high' | 'medium' | 'low'; // 减面档位，默认为high
}

// 3D减面任务查询响应
interface ReduceFaceJobResult {
  JobId: string;
  Status: string; // WAIT: 等待中, RUN: 执行中, FAIL: 任务失败, DONE: 任务成功
  ErrorCode?: string; // 错误码
  ErrorMessage?: string; // 错误信息
  ResultFile3D?: File3D; // 生成的低模文件
  RequestId: string;
}

// 3D纹理生成请求参数
export interface TextureTo3DRequest {
  file3D: File3DInput; // 源3D模型文件
  prompt?: string; // 3D内容的描述（最多200字符）
  imageBase64?: string; // 纹理参考图Base64
  imageUrl?: string; // 纹理参考图URL
  enablePBR?: boolean; // 是否开启PBR材质生成
}
// ==================== 3D UV展开 ====================

// 3D UV展开请求参数
export interface UVRequest {
  file3D: File3DInput; // 需进行UV展开的3D文件（支持FBX/OBJ/GLB）
}

// 3D UV展开任务查询响应
interface UVJobResult {
  JobId: string;
  Status: string; // WAIT: 等待中, RUN: 执行中, FAIL: 任务失败, DONE: 任务成功
  ErrorCode?: string; // 错误码
  ErrorMessage?: string; // 错误信息
  ResultFile3Ds?: File3D[]; // 生成的3D文件数组（包含OBJ、FBX、IMAGE等）
  RequestId: string;
}

// ==================== 3D组件拆分 ====================

// 3D组件拆分请求参数
export interface Part3DRequest {
  file3D: File3DInput; // 需进行组件拆分的3D模型文件（仅支持FBX）
}

// 3D组件拆分任务查询响应
interface Part3DJobResult {
  JobId: string;
  Status: string; // WAIT: 等待中, RUN: 执行中, FAIL: 任务失败, DONE: 任务成功
  ErrorCode?: string; // 错误码
  ErrorMessage?: string; // 错误信息
  ResultFile3Ds?: File3D[]; // 生成的3D文件数组（拆分后的组件）
  RequestId: string;
}

// ==================== 3D格式转换 ====================

// 3D格式转换请求参数
export interface Convert3DFormatRequest {
  fileUrl: string; // 3D文件URL地址（支持fbx，obj，glb格式，文件大小≤60m）
  format: 'STL' | 'USDZ' | 'FBX' | 'MP4' | 'GIF'; // 返回的3D文件格式
}

// 3D格式转换响应
interface Convert3DFormatResponse {
  ResultFile3D: string; // 转换后的3D文件地址
  RequestId: string;
}

/**
 * 腾讯混元3D模型生成客户端
 */
export class TencentHunyuan3DClient {
  private secretId: string;
  private secretKey: string;
  private region: string;
  private baseUrl = 'ai3d.tencentcloudapi.com';
  private service = 'ai3d';
  private version = '2025-05-13';

  constructor(config: HunyuanConfig) {
    this.secretId = config.secretId;
    this.secretKey = config.secretKey;
    this.region = config.region || DEFAULT_REGION;
  }

  /**
   * 生成腾讯云API签名（TC3-HMAC-SHA256）
   */
  private async sign(
    method: string,
    url: string,
    payload: any,
    timestamp: number,
    date: string,
    service: string,
    baseUrl: string
  ): Promise<{ authorization: string; 'x-tc-timestamp': number }> {
    const crypto = require('crypto');

    // 按字典序排序payload字段（腾讯云API签名要求）
    const sortedPayload: Record<string, any> = {};
    Object.keys(payload)
      .sort()
      .forEach(key => {
        sortedPayload[key] = payload[key];
      });

    // 1. 拼接规范请求串
    const httpRequestMethod = method;
    const canonicalUri = '/';
    const canonicalQueryString = '';
    const canonicalHeaders = `content-type:application/json; charset=utf-8\nhost:${baseUrl}\n`;
    const signedHeaders = 'content-type;host';
    const hashedRequestPayload = crypto
      .createHash('sha256')
      .update(JSON.stringify(sortedPayload))
      .digest('hex');
    const canonicalRequest =
      httpRequestMethod +
      '\n' +
      canonicalUri +
      '\n' +
      canonicalQueryString +
      '\n' +
      canonicalHeaders +
      '\n' +
      signedHeaders +
      '\n' +
      hashedRequestPayload;

    // 2. 拼接待签名字符串
    const credentialScope = `${date}/${service}/tc3_request`;
    const hashedCanonicalRequest = crypto
      .createHash('sha256')
      .update(canonicalRequest)
      .digest('hex');
    const stringToSign =
      'TC3-HMAC-SHA256\n' +
      timestamp +
      '\n' +
      credentialScope +
      '\n' +
      hashedCanonicalRequest;

    // 3. 计算签名
    const secretDate = crypto
      .createHmac('sha256', 'TC3' + this.secretKey)
      .update(date)
      .digest();
    const secretService = crypto
      .createHmac('sha256', secretDate)
      .update(this.service)
      .digest();
    const secretSigning = crypto
      .createHmac('sha256', secretService)
      .update('tc3_request')
      .digest();
    const signature = crypto
      .createHmac('sha256', secretSigning)
      .update(stringToSign)
      .digest('hex');

    // 4. 拼接 Authorization
    const authorization =
      'TC3-HMAC-SHA256 ' +
      `Credential=${this.secretId}/${credentialScope}, ` +
      `SignedHeaders=${signedHeaders}, ` +
      `Signature=${signature}`;

    return {
      authorization,
      'x-tc-timestamp': timestamp,
    };
  }

  /**
   * 调用腾讯混元3D API
   */
  private async callApi(action: string, payload: any): Promise<any> {
    // 3D API使用hunyuan服务
    const service = 'hunyuan';
    const baseUrl = `${service}.tencentcloudapi.com`;
    const url = `https://${baseUrl}/`;
    const timestamp = Math.floor(Date.now() / 1000);
    const date = new Date(timestamp * 1000).toISOString().substr(0, 10);

    const signedHeaders = await this.sign('POST', url, payload, timestamp, date, service, baseUrl);

    console.log('发送3D API请求:', {
      action,
      region: this.region,
      timestamp,
    });

    // 按字典序排序payload字段
    const sortedPayload: Record<string, any> = {};
    Object.keys(payload)
      .sort()
      .forEach(key => {
        sortedPayload[key] = payload[key];
      });

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': signedHeaders.authorization,
          'Content-Type': 'application/json; charset=utf-8',
          'X-TC-Action': action,
          'X-TC-Timestamp': signedHeaders['x-tc-timestamp'].toString(),
          'X-TC-Region': this.region,
          'X-TC-Version': this.version,
          'X-TC-Language': 'zh-CN',
        },
        body: JSON.stringify(sortedPayload),
        signal: AbortSignal.timeout(300000), // 5分钟超时
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('3D API HTTP错误:', errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.text();
      const result = JSON.parse(data);

      if (result.Response.Error) {
        console.error('3D API业务错误:', result.Response.Error);
        throw new Error(`腾讯混元3D API错误: ${result.Response.Error.Code} - ${result.Response.Error.Message}`);
      }

      return result.Response;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('腾讯混元3D API请求超时，请稍后重试');
      }
      console.error('3D API请求错误:', error);
      throw error;
    }
  }

  /**
   * 文生3D模型
   */
  async textTo3D(request: TextTo3DRequest): Promise<TextTo3DResponse> {
    const {
      prompt,
      mode = 'pro', // 默认使用专业版（3并发）
      meshFormat = 'GLB',
      imageUrl,
      imageBase64,
      enablePBR,
      enableGeometry,
      faceCount,
      generateType,
      polygonType,
    } = request;

    // 根据模式选择不同的Action
    const action = mode === 'pro' ? 'SubmitHunyuanTo3DProJob' : 'SubmitHunyuanTo3DRapidJob';

    const payload: any = {};

    // Prompt、ImageUrl、ImageBase64必填其一
    if (prompt) {
      payload.Prompt = prompt;
    } else if (imageUrl) {
      payload.ImageUrl = imageUrl;
    } else if (imageBase64) {
      payload.ImageBase64 = imageBase64;
    } else {
      throw new Error('请提供提示词(Prompt)或图片(ImageUrl/ImageBase64)');
    }

    // 极速版：处理EnableGeometry（白模）
    if (mode === 'rapid' && enableGeometry !== undefined) {
      if (enableGeometry && meshFormat === 'OBJ') {
        throw new Error('开启单几何生成选项（白模）时不支持OBJ格式，请使用GLB等其他格式');
      }
      payload.EnableGeometry = enableGeometry;
    }

    // 设置输出格式（可选）
    if (meshFormat) {
      payload.ResultFormat = meshFormat;
    }

    // 极速版通用参数：EnablePBR
    if (mode === 'rapid' && enablePBR !== undefined) {
      payload.EnablePBR = enablePBR;
    }

    // 专业版独有参数
    if (mode === 'pro') {
      if (enablePBR !== undefined) {
        payload.EnablePBR = enablePBR;
      }

      if (faceCount !== undefined) {
        payload.FaceCount = faceCount;
      }

      if (generateType) {
        payload.GenerateType = generateType;

        // LowPoly模式下的PolygonType参数
        if (generateType === 'LowPoly' && polygonType) {
          payload.PolygonType = polygonType;
        }
      }
    }

    const response = await this.callApi(action, payload);

    if (!response.JobId) {
      throw new Error('未获取到任务ID');
    }

    return {
      JobId: response.JobId,
      RequestId: response.RequestId || '',
    };
  }

  /**
   * 查询3D生成任务结果
   */
  async queryTextTo3DJob(jobId: string, mode: 'rapid' | 'pro' = 'rapid'): Promise<TextTo3DJobResult> {
    const action = mode === 'pro' ? 'QueryHunyuanTo3DProJob' : 'QueryHunyuanTo3DRapidJob';

    const payload: any = {
      JobId: jobId,
    };

    const response = await this.callApi(action, payload);

    return {
      JobId: jobId,
      Status: response.Status,
      ErrorCode: response.ErrorCode,
      ErrorMessage: response.ErrorMessage,
      ResultFile3Ds: response.ResultFile3Ds,
      RequestId: response.RequestId || '',
    };
  }

  /**
   * 轮询等待3D模型生成完成
   */
  async waitForTextTo3DJob(
    jobId: string,
    mode: 'rapid' | 'pro' = 'rapid',
    maxAttempts: number = 60,
    interval: number = 5000
  ): Promise<{ modelUrl: string; previewImageUrl: string }> {
    for (let i = 0; i < maxAttempts; i++) {
      const result = await this.queryTextTo3DJob(jobId, mode);

      console.log(`任务状态: ${result.Status}, 进度: ${i + 1}/${maxAttempts}`);

      if (result.Status === 'DONE') {
        if (!result.ResultFile3Ds || result.ResultFile3Ds.length === 0) {
          throw new Error('任务成功但未返回模型URL');
        }
        const file = result.ResultFile3Ds[0];
        return {
          modelUrl: file.Url,
          previewImageUrl: file.PreviewImageUrl,
        };
      }

      if (result.Status === 'FAIL') {
        throw new Error(result.ErrorMessage || '任务失败');
      }

      // 如果还在处理中（WAIT/RUN），等待后继续轮询
      await new Promise(resolve => setTimeout(resolve, interval));
    }

    throw new Error('任务超时');
  }

  /**
   * 提交3D纹理生成任务
   */
  async submitTextureTo3DJob(
    request: TextureTo3DRequest
  ): Promise<{ JobId: string; RequestId: string }> {
    const { file3D, prompt, imageBase64, imageUrl, enablePBR } = request;

    const payload: any = {
      File3D: {
        Type: file3D.type,
        Url: file3D.url,
      },
    };

    // Prompt、ImageBase64、ImageUrl必填其一
    if (prompt) {
      payload.Prompt = prompt;
    } else if (imageUrl) {
      payload.Image = {
        Url: imageUrl,
      };
    } else if (imageBase64) {
      payload.Image = {
        Base64: imageBase64,
      };
    } else {
      throw new Error('请提供提示词(Prompt)或参考图(ImageBase64/ImageUrl)');
    }

    // EnablePBR（可选）
    if (enablePBR !== undefined) {
      payload.EnablePBR = enablePBR;
    }

    const response = await this.callApi('SubmitTextureTo3DJob', payload);

    if (!response.JobId) {
      throw new Error('未获取到任务ID');
    }

    return {
      JobId: response.JobId,
      RequestId: response.RequestId || '',
    };
  }

  /**
   * 查询3D纹理生成任务结果
   * 使用 DescribeTextureTo3DJob 接口
   */
  async queryTextureTo3DJob(jobId: string): Promise<TextureTo3DJobResult> {
    const payload: any = {
      JobId: jobId,
    };

    const response = await this.callApi('DescribeTextureTo3DJob', payload);

    return {
      JobId: jobId,
      Status: response.Status,
      ErrorCode: response.ErrorCode,
      ErrorMessage: response.ErrorMessage,
      ResultFile3D: response.ResultFile3D,
      RequestId: response.RequestId || '',
    };
  }

  /**
   * 轮询等待3D纹理生成完成
   */
  async waitForTextureTo3DJob(
    jobId: string,
    maxAttempts: number = 60,
    interval: number = 5000
  ): Promise<{ modelUrl: string; previewImageUrl: string }> {
    for (let i = 0; i < maxAttempts; i++) {
      const result = await this.queryTextureTo3DJob(jobId);

      console.log(`3D纹理任务状态: ${result.Status}, 进度: ${i + 1}/${maxAttempts}`);

      if (result.Status === 'DONE') {
        if (!result.ResultFile3D) {
          throw new Error('任务成功但未返回模型URL');
        }
        return {
          modelUrl: result.ResultFile3D.Url,
          previewImageUrl: result.ResultFile3D.PreviewImageUrl,
        };
      }

      if (result.Status === 'FAIL') {
        throw new Error(result.ErrorMessage || '3D纹理生成任务失败');
      }

      // 如果还在处理中（WAIT/RUN），等待后继续轮询
      await new Promise(resolve => setTimeout(resolve, interval));
    }

    throw new Error('3D纹理生成任务超时');
  }

  /**
   * 提交3D减面任务
   * 使用 SubmitReduceFaceJob 接口
   */
  async submitReduceFaceJob(
    request: ReduceFaceRequest
  ): Promise<{ JobId: string; RequestId: string }> {
    const { file3D, polygonType = 'triangle', faceLevel = 'high' } = request;

    const payload: any = {
      File3D: {
        Type: file3D.type,
        Url: file3D.url,
      },
    };

    // 可选参数：多边形类型
    if (polygonType) {
      payload.PolygonType = polygonType;
    }

    // 可选参数：减面档位
    if (faceLevel) {
      payload.FaceLevel = faceLevel;
    }

    const response = await this.callApi('SubmitReduceFaceJob', payload);

    if (!response.JobId) {
      throw new Error('未获取到任务ID');
    }

    return {
      JobId: response.JobId,
      RequestId: response.RequestId || '',
    };
  }

  /**
   * 查询3D减面任务结果
   * 使用 DescribeReduceFaceJob 接口
   */
  async queryReduceFaceJob(jobId: string): Promise<ReduceFaceJobResult> {
    const payload: any = {
      JobId: jobId,
    };

    const response = await this.callApi('DescribeReduceFaceJob', payload);

    return {
      JobId: jobId,
      Status: response.Status,
      ErrorCode: response.ErrorCode,
      ErrorMessage: response.ErrorMessage,
      ResultFile3D: response.ResultFile3D,
      RequestId: response.RequestId || '',
    };
  }

  /**
   * 轮询等待3D减面任务完成
   */
  async waitForReduceFaceJob(
    jobId: string,
    maxAttempts: number = 60,
    interval: number = 5000
  ): Promise<{ modelUrl: string; previewImageUrl: string }> {
    for (let i = 0; i < maxAttempts; i++) {
      const result = await this.queryReduceFaceJob(jobId);

      console.log(`3D减面任务状态: ${result.Status}, 进度: ${i + 1}/${maxAttempts}`);

      if (result.Status === 'DONE') {
        if (!result.ResultFile3D) {
          throw new Error('任务成功但未返回模型URL');
        }
        return {
          modelUrl: result.ResultFile3D.Url,
          previewImageUrl: result.ResultFile3D.PreviewImageUrl,
        };
      }

      if (result.Status === 'FAIL') {
        throw new Error(result.ErrorMessage || '3D减面任务失败');
      }

      // 如果还在处理中（WAIT/RUN），等待后继续轮询
      await new Promise(resolve => setTimeout(resolve, interval));
    }

    throw new Error('3D减面任务超时');
  }

  /**
   * 提交3D UV展开任务
   * 使用 SubmitHunyuanTo3DUVJob 接口
   */
  async submitUVJob(
    request: UVRequest
  ): Promise<{ JobId: string; RequestId: string }> {
    const { file3D } = request;

    const payload: any = {
      File: {
        Type: file3D.type,
        Url: file3D.url,
      },
    };

    const response = await this.callApi('SubmitHunyuanTo3DUVJob', payload);

    if (!response.JobId) {
      throw new Error('未获取到任务ID');
    }

    return {
      JobId: response.JobId,
      RequestId: response.RequestId || '',
    };
  }

  /**
   * 查询3D UV展开任务结果
   * 使用 DescribeHunyuanTo3DUVJob 接口
   */
  async queryUVJob(jobId: string): Promise<UVJobResult> {
    const payload: any = {
      JobId: jobId,
    };

    const response = await this.callApi('DescribeHunyuanTo3DUVJob', payload);

    return {
      JobId: jobId,
      Status: response.Status,
      ErrorCode: response.ErrorCode,
      ErrorMessage: response.ErrorMessage,
      ResultFile3Ds: response.ResultFile3Ds,
      RequestId: response.RequestId || '',
    };
  }

  /**
   * 轮询等待3D UV展开任务完成
   */
  async waitForUVJob(
    jobId: string,
    maxAttempts: number = 60,
    interval: number = 5000
  ): Promise<{ files: Array<{ type: string; url: string; previewImageUrl?: string }> }> {
    for (let i = 0; i < maxAttempts; i++) {
      const result = await this.queryUVJob(jobId);

      console.log(`3D UV展开任务状态: ${result.Status}, 进度: ${i + 1}/${maxAttempts}`);

      if (result.Status === 'DONE') {
        if (!result.ResultFile3Ds || result.ResultFile3Ds.length === 0) {
          throw new Error('任务成功但未返回文件URL');
        }

        // 返回所有生成的文件（OBJ、FBX、IMAGE等）
        const files = result.ResultFile3Ds.map(file => ({
          type: file.Type,
          url: file.Url,
          previewImageUrl: file.PreviewImageUrl,
        }));

        return { files };
      }

      if (result.Status === 'FAIL') {
        throw new Error(result.ErrorMessage || '3D UV展开任务失败');
      }

      // 如果还在处理中（WAIT/RUN），等待后继续轮询
      await new Promise(resolve => setTimeout(resolve, interval));
    }

    throw new Error('3D UV展开任务超时');
  }

  /**
   * 提交3D组件拆分任务
   * 使用 SubmitHunyuan3DPartJob 接口
   */
  async submitPart3DJob(
    request: Part3DRequest
  ): Promise<{ JobId: string; RequestId: string }> {
    const { file3D } = request;

    if (file3D.type !== 'FBX') {
      throw new Error('3D组件拆分仅支持FBX格式');
    }

    const payload: any = {
      File: {
        Type: file3D.type,
        Url: file3D.url,
      },
    };

    const response = await this.callApi('SubmitHunyuan3DPartJob', payload);

    if (!response.JobId) {
      throw new Error('未获取到任务ID');
    }

    return {
      JobId: response.JobId,
      RequestId: response.RequestId || '',
    };
  }

  /**
   * 查询3D组件拆分任务结果
   * 使用 DescribeHunyuan3DPartJob 接口
   */
  async queryPart3DJob(jobId: string): Promise<Part3DJobResult> {
    const payload: any = {
      JobId: jobId,
    };

    const response = await this.callApi('QueryHunyuan3DPartJob', payload);

    return {
      JobId: jobId,
      Status: response.Status,
      ErrorCode: response.ErrorCode,
      ErrorMessage: response.ErrorMessage,
      ResultFile3Ds: response.ResultFile3Ds,
      RequestId: response.RequestId || '',
    };
  }

  /**
   * 轮询等待3D组件拆分任务完成
   */
  async waitForPart3DJob(
    jobId: string,
    maxAttempts: number = 60,
    interval: number = 5000
  ): Promise<{ files: Array<{ type: string; url: string; previewImageUrl?: string }> }> {
    for (let i = 0; i < maxAttempts; i++) {
      const result = await this.queryPart3DJob(jobId);

      console.log(`3D组件拆分任务状态: ${result.Status}, 进度: ${i + 1}/${maxAttempts}`);

      if (result.Status === 'DONE') {
        if (!result.ResultFile3Ds || result.ResultFile3Ds.length === 0) {
          throw new Error('任务成功但未返回文件URL');
        }

        // 返回所有生成的文件（拆分后的组件）
        const files = result.ResultFile3Ds.map(file => ({
          type: file.Type,
          url: file.Url,
          previewImageUrl: file.PreviewImageUrl,
        }));

        return { files };
      }

      if (result.Status === 'FAIL') {
        throw new Error(result.ErrorMessage || '3D组件拆分任务失败');
      }

      // 如果还在处理中（WAIT/RUN），等待后继续轮询
      await new Promise(resolve => setTimeout(resolve, interval));
    }

    throw new Error('3D组件拆分任务超时');
  }

  /**
   * 3D格式转换
   * 使用 Convert3DFormat 接口（同步接口）
   */
  async convert3DFormat(
    request: Convert3DFormatRequest
  ): Promise<{ fileUrl: string; requestId: string }> {
    const { fileUrl, format } = request;

    const payload: any = {
      File3D: fileUrl,
      Format: format,
    };

    const response = await this.callApi('Convert3DFormat', payload);

    if (!response.ResultFile3D) {
      throw new Error('格式转换成功但未返回文件URL');
    }

    return {
      fileUrl: response.ResultFile3D,
      requestId: response.RequestId || '',
    };
  }
}

/**
 * 获取3D客户端实例
 */
export function getHunyuan3DClient(): TencentHunyuan3DClient {
  const secretId = process.env.TENCENT_3D_SECRET_ID || process.env.TENCENT_SECRET_ID;
  const secretKey = process.env.TENCENT_3D_SECRET_KEY || process.env.TENCENT_SECRET_KEY;

  if (!secretId || !secretKey) {
    throw new Error('腾讯混元3D API密钥未配置，请设置 TENCENT_SECRET_ID 和 TENCENT_SECRET_KEY 环境变量');
  }

  return new TencentHunyuan3DClient({
    secretId,
    secretKey,
    region: process.env.TENCENT_3D_REGION || process.env.TENCENT_REGION || DEFAULT_REGION,
  });
}
