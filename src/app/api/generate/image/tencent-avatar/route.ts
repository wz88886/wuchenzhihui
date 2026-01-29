import { NextRequest, NextResponse } from 'next/server';
import { TencentHunyuanClient, AVATAR_STYLES } from '@/lib/tencent-hunyuan';

export async function POST(request: NextRequest) {
  console.log('========== 百变头像 API 调用开始 ==========');

  try {
    const body = await request.json();
    const {
      image,
      type = 'human',
      style = 'flower',
      filter = 1,
      rspImgType = 'url',
      logoAdd = 1
    } = body;

    // 验证必填参数
    if (!image) {
      return NextResponse.json(
        { error: 'image 参数必填' },
        { status: 400 }
      );
    }

    console.log('请求参数:', {
      imageLength: image.length,
      type,
      style,
      filter,
      rspImgType,
      logoAdd
    });

    // 从环境变量获取配置
    const secretId = process.env.TENCENT_SECRET_ID;
    const secretKey = process.env.TENCENT_SECRET_KEY;
    const region = process.env.TENCENT_REGION || 'ap-shanghai';

    if (!secretId || !secretKey) {
      console.error('腾讯混元配置缺失', { secretId: !!secretId, secretKey: !!secretKey });
      return NextResponse.json(
        { error: '腾讯混元配置缺失，请设置 TENCENT_SECRET_ID 和 TENCENT_SECRET_KEY 环境变量' },
        { status: 500 }
      );
    }

    // 创建腾讯混元客户端
    const client = new TencentHunyuanClient({
      secretId,
      secretKey,
      region
    });

    // 验证风格是否在列表中（仅人像模式）
    if (type === 'human') {
      const styleExists = AVATAR_STYLES.some(s => s.id === style);
      if (!styleExists) {
        return NextResponse.json(
          { error: `无效的风格ID: ${style}` },
          { status: 400 }
        );
      }
    }

    // 调用百变头像 API
    const response = await client.generateAvatar({
      type,
      style,
      inputImage: image,
      filter,
      rspImgType,
      logoAdd
    });

    console.log('百变头像 API响应:', JSON.stringify({
      requestId: response.RequestId,
      hasResultImage: !!response.ResultImage
    }, null, 2));

    // 返回生成的头像
    return NextResponse.json({
      success: true,
      data: response.ResultImage
    });

  } catch (error) {
    console.error('百变头像 API 错误:', error);

    // 处理特定的错误信息
    let errorMessage = '内部服务器错误';
    if (error instanceof Error) {
      errorMessage = error.message;

      // 账号欠费提示
      if (errorMessage.includes('欠费') || errorMessage.includes('Arrears')) {
        errorMessage = '账号已欠费，请充值后使用。您可以使用豆包图生图或MiniMax图生图功能。';
      }
    }

    return NextResponse.json(
      { error: errorMessage, message: error instanceof Error ? error.message : '未知错误' },
      { status: 500 }
    );
  }
}
