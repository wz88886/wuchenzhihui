import { NextRequest, NextResponse } from 'next/server';
import { TencentHunyuanClient, TEXT_TO_IMAGE_STYLES } from '@/lib/tencent-hunyuan';

export async function POST(request: NextRequest) {
  console.log('========== 混元图生图 API 调用开始 ==========');

  try {
    const body = await request.json();
    const {
      image,
      prompt,
      style = '1',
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

    if (!prompt) {
      return NextResponse.json(
        { error: 'prompt 参数必填' },
        { status: 400 }
      );
    }

    console.log('请求参数:', {
      imageLength: image.length,
      prompt: prompt.substring(0, 100) + '...',
      style,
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

    // 查找风格代码（从风格编号映射到风格代码）
    const styleObj = TEXT_TO_IMAGE_STYLES.find(s => s.id.toString() === style);
    const styleCode = styleObj ? styleObj.id.toString() : '1';

    // 调用混元图生图 API
    const response = await client.imageToImage({
      prompt,
      inputImage: image,
      styles: [styleCode], // 使用风格数组
      rspImgType,
      logoAdd
    });

    console.log('混元 API响应:', JSON.stringify({
      requestId: response.RequestId,
      hasResultImage: !!response.ResultImage
    }, null, 2));

    // 返回生成的图片
    return NextResponse.json({
      success: true,
      data: response.ResultImage
    });

  } catch (error) {
    console.error('混元图生图 API 错误:', error);

    const errorMessage = error instanceof Error ? error.message : '未知错误';

    // 判断是否为已知的业务错误
    const isBusinessError =
      errorMessage.includes('OperationDenied') ||
      errorMessage.includes('TextIllegalDetected') ||
      errorMessage.includes('InvalidParameter') ||
      errorMessage.includes('欠费') ||
      errorMessage.includes('文件过大') ||
      errorMessage.includes('格式不支持');

    const statusCode = isBusinessError ? 400 : 500;

    return NextResponse.json(
      { error: isBusinessError ? '请求被拒绝' : '内部服务器错误', message: errorMessage },
      { status: statusCode }
    );
  }
}
