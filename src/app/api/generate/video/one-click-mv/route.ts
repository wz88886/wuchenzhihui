import { NextRequest, NextResponse } from 'next/server';
import { viduClient, OneClickMvParams } from '@/lib/vidu-client';

/**
 * 一键生成MV API
 *
 * POST /api/generate/video/one-click-mv
 *
 * 请求体：
 * {
 *   "images": string[],      // 必填，图片数组（1-7张）
 *   "audio_url": string,     // 必填，音频URL
 *   "prompt?: string,        // 可选，提示词
 *   "aspect_ratio?: string,  // 可选，输出比例，默认16:9
 *   "resolution?: string,    // 可选，清晰度，默认720p
 *   "add_subtitle?: boolean  // 可选，是否需要字幕，默认false
 * }
 */
export async function POST(request: NextRequest) {
  try {
    // 解析请求体
    const body = await request.json();

    // 验证必填参数
    if (!body.images || !Array.isArray(body.images) || body.images.length === 0) {
      return NextResponse.json(
        { error: '请提供至少一张图片' },
        { status: 400 }
      );
    }

    if (!body.audio_url || typeof body.audio_url !== 'string') {
      return NextResponse.json(
        { error: '请提供音频URL' },
        { status: 400 }
      );
    }

    // 验证图片数量
    if (body.images.length > 7) {
      return NextResponse.json(
        { error: '最多支持7张图片' },
        { status: 400 }
      );
    }

    // 构建请求参数
    const params: OneClickMvParams = {
      images: body.images,
      audio_url: body.audio_url,
    };

    // 可选参数
    if (body.prompt !== undefined) {
      params.prompt = body.prompt;
    }
    if (body.aspect_ratio !== undefined) {
      params.aspect_ratio = body.aspect_ratio;
    }
    if (body.resolution !== undefined) {
      params.resolution = body.resolution;
    }
    if (body.add_subtitle !== undefined) {
      params.add_subtitle = body.add_subtitle;
    }

    // 调用VIDU客户端
    const response = await viduClient.oneClickMv(params);

    // 返回结果
    return NextResponse.json({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error('[API] 一键生成MV失败:', error);

    // 返回错误响应
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '生成MV失败',
      },
      { status: 500 }
    );
  }
}
