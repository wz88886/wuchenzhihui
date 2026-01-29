import { S3Storage } from 'coze-coding-dev-sdk';

// 初始化对象存储
const storage = new S3Storage({
  endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
  accessKey: '',
  secretKey: '',
  bucketName: process.env.COZE_BUCKET_NAME,
  region: 'cn-beijing',
});

/**
 * 处理图片上传到对象存储并生成签名URL
 * @param imageData - 图片数据（Base64格式或URL）
 * @param prefix - 存储路径前缀
 * @returns 图片URL（如果是URL则直接返回，如果是Base64则上传后返回签名URL）
 */
export async function processAndUploadImage(
  imageData: string,
  prefix: string = 'haichuo-video'
): Promise<string> {
  // 如果已经是URL，直接返回
  if (imageData.startsWith('http://') || imageData.startsWith('https://')) {
    console.log(`[${prefix}] 使用提供的图片URL:`, imageData.substring(0, 100));
    return imageData;
  }

  // 如果是Base64，上传到对象存储
  console.log(`[${prefix}] 检测到Base64图片，准备上传到对象存储...`);

  // 提取Base64数据
  let base64Data: string;
  let mimeType = 'image/jpeg'; // 默认格式

  if (imageData.includes(',')) {
    const parts = imageData.split(',');
    const header = parts[0];
    base64Data = parts[1];

    // 从header中提取MIME类型
    const mimeMatch = header.match(/data:image\/([a-zA-Z]+);base64/);
    if (mimeMatch && mimeMatch[1]) {
      mimeType = `image/${mimeMatch[1]}`;
    }
  } else {
    base64Data = imageData;
  }

  // 转换为Buffer
  const imageBuffer = Buffer.from(base64Data, 'base64');
  console.log(`[${prefix}] 图片大小:`, imageBuffer.length, 'bytes');

  // 上传到对象存储
  const fileExtension = mimeType.split('/')[1];
  const fileName = `movie-set-gallery/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExtension}`;
  try {
    const fileKey = await storage.uploadFile({
      fileContent: imageBuffer,
      fileName: fileName,
      contentType: mimeType,
    });
    console.log(`[${prefix}] 图片已上传到对象存储, key:`, fileKey);

    // 生成永久可访问的URL（使用超长过期时间模拟永久URL）
    const imageUrl = await storage.generatePresignedUrl({
      key: fileKey,
      expireTime: 365 * 24 * 3600, // 365天有效期，相当于永久存储
    });
    console.log(`[${prefix}] 生成图片URL:`, imageUrl.substring(0, 100));
    return imageUrl;
  } catch (uploadError) {
    console.error(`[${prefix}] 上传图片到对象存储失败:`, uploadError);
    throw new Error('图片上传失败，请重试');
  }
}
