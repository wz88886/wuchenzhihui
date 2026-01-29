/**
 * 腾讯混元视频配音效（VCLM）API集成
 * 用于提交视频配音任务和查询任务状态
 */

// API配置
interface VclmConfig {
  secretId: string;
  secretKey: string;
  region?: string;
}

// 提交视频配音任务请求参数
interface SubmitVideoVoiceJobRequest {
  videoUrl: string;
  prompt?: string;
  negativePrompt?: string;
  logoAdd?: 0 | 1;
  logoParam?: {
    logoUrl: string;
    logoRect?: { x: number; y: number; width: number; height: number };
  };
}

// 提交视频配音任务响应
interface SubmitVideoVoiceJobResponse {
  JobId: string;
  RequestId: string;
}

// 查询视频配音任务状态请求参数
interface DescribeVideoVoiceJobRequest {
  jobId: string;
}

// 查询视频配音任务状态响应
interface DescribeVideoVoiceJobResponse {
  Status: 'WAIT' | 'PROCESSING' | 'DONE' | 'FAIL';
  ResultVideoUrl?: string;
  ErrorCode?: string;
  ErrorMessage?: string;
  RequestId: string;
}

export class TencentVclmClient {
  private secretId: string;
  private secretKey: string;
  private region: string;
  private baseUrl = 'vclm.tencentcloudapi.com';
  private service = 'vclm';
  private version = '2024-05-23';

  constructor(config: VclmConfig) {
    this.secretId = config.secretId;
    this.secretKey = config.secretKey;
    this.region = config.region || 'ap-guangzhou';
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
    date: string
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
    const canonicalHeaders = `content-type:application/json; charset=utf-8\nhost:${this.baseUrl}\n`;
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
    const credentialScope = `${date}/${this.service}/tc3_request`;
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
   * 调用腾讯云VCLM API
   */
  private async callApi(action: string, payload: any): Promise<any> {
    const crypto = require('crypto');

    const url = `https://${this.baseUrl}/`;
    const timestamp = Math.floor(Date.now() / 1000);
    const date = new Date(timestamp * 1000).toISOString().substr(0, 10);

    const signedHeaders = await this.sign('POST', url, payload, timestamp, date);

    console.log('[VCLM] 发送API请求:', {
      action,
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
        body: postData,
        signal: AbortSignal.timeout(180000), // 3分钟超时
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[VCLM] HTTP错误响应:', errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.text();
      const result = JSON.parse(data);

      if (result.Response?.Error) {
        console.error('[VCLM] API业务错误:', result.Response.Error);
        throw new Error(`腾讯VCLM API错误: ${result.Response.Error.Code} - ${result.Response.Error.Message}`);
      }

      return result.Response;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        console.error('[VCLM] HTTPS请求超时');
        throw new Error('腾讯VCLM API请求超时，请稍后重试');
      }
      console.error('[VCLM] HTTPS请求错误:', error);
      throw error;
    }
  }

  /**
   * 提交视频配音任务
   */
  async submitVideoVoiceJob(request: SubmitVideoVoiceJobRequest): Promise<SubmitVideoVoiceJobResponse> {
    const {
      videoUrl,
      prompt,
      negativePrompt,
      logoAdd = 1,
    } = request;

    const payload: any = {
      VideoUrl: videoUrl,
      LogoAdd: logoAdd,
    };

    if (prompt) {
      payload.Prompt = prompt;
    }

    if (negativePrompt) {
      payload.NegativePrompt = negativePrompt;
    }

    const response = await this.callApi('SubmitVideoVoiceJob', payload);

    if (!response.JobId) {
      throw new Error('未获取到任务ID');
    }

    return {
      JobId: response.JobId,
      RequestId: response.RequestId,
    };
  }

  /**
   * 查询视频配音任务状态
   */
  async describeVideoVoiceJob(request: DescribeVideoVoiceJobRequest): Promise<DescribeVideoVoiceJobResponse> {
    const { jobId } = request;

    const payload: any = {
      JobId: jobId,
    };

    const response = await this.callApi('DescribeVideoVoiceJob', payload);

    return {
      Status: response.Status,
      ResultVideoUrl: response.ResultVideoUrl,
      ErrorCode: response.ErrorCode,
      ErrorMessage: response.ErrorMessage,
      RequestId: response.RequestId,
    };
  }
}

// 获取VCLM客户端单例
let vclmClientInstance: TencentVclmClient | null = null;

export function getVclmClient(): TencentVclmClient {
  if (!vclmClientInstance) {
    const secretId = process.env.TENCENT_CLOUD_SECRET_ID || '';
    const secretKey = process.env.TENCENT_CLOUD_SECRET_KEY || '';
    const region = process.env.TENCENT_CLOUD_REGION || 'ap-guangzhou';

    if (!secretId || !secretKey) {
      throw new Error('腾讯云VCLM API未配置，请设置 TENCENT_CLOUD_SECRET_ID 和 TENCENT_CLOUD_SECRET_KEY 环境变量');
    }

    vclmClientInstance = new TencentVclmClient({
      secretId,
      secretKey,
      region,
    });
  }

  return vclmClientInstance;
}
