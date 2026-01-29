/**
 * URL工具函数
 */

/**
 * 检查TOS签名URL是否过期
 * @param url TOS签名URL
 * @returns 过期信息对象
 */
export interface UrlExpiryInfo {
  isExpired: boolean;
  expiredDuration?: string; // 已过期时长
  expiryTime?: Date; // 过期时间
  remainingTime?: string; // 剩余有效时间
}

export function checkTosUrlExpiry(url: string): UrlExpiryInfo {
  try {
    const urlObj = new URL(url);
    const tosDate = urlObj.searchParams.get('X-Tos-Date');
    const tosExpires = urlObj.searchParams.get('X-Tos-Expires');

    // 如果没有签名信息，认为有效
    if (!tosDate || !tosExpires) {
      return { isExpired: false };
    }

    // 解析时间（格式：20260121T142156Z）
    const year = tosDate.substring(0, 4);
    const month = tosDate.substring(4, 6);
    const day = tosDate.substring(6, 8);
    const hour = tosDate.substring(9, 11);
    const minute = tosDate.substring(11, 13);
    const second = tosDate.substring(13, 15);

    const timestamp = new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}.000Z`);
    const expiresSeconds = parseInt(tosExpires, 10);

    if (isNaN(timestamp.getTime()) || isNaN(expiresSeconds)) {
      return { isExpired: false };
    }

    const expiryTime = new Date(timestamp.getTime() + expiresSeconds * 1000);
    const now = new Date();
    const isExpired = now > expiryTime;

    if (isExpired) {
      // 计算已过期时长
      const expiredMs = now.getTime() - expiryTime.getTime();
      const expiredHours = Math.floor(expiredMs / (1000 * 60 * 60));
      const expiredMinutes = Math.floor((expiredMs % (1000 * 60 * 60)) / (1000 * 60));

      let expiredDuration = '';
      if (expiredHours > 24) {
        const expiredDays = Math.floor(expiredHours / 24);
        expiredDuration = `${expiredDays}天${expiredHours % 24}小时`;
      } else if (expiredHours > 0) {
        expiredDuration = `${expiredHours}小时${expiredMinutes}分钟`;
      } else {
        expiredDuration = `${expiredMinutes}分钟`;
      }

      return {
        isExpired: true,
        expiredDuration,
        expiryTime
      };
    } else {
      // 计算剩余有效时间
      const remainingMs = expiryTime.getTime() - now.getTime();
      const remainingHours = Math.floor(remainingMs / (1000 * 60 * 60));
      const remainingMinutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));

      let remainingTime = '';
      if (remainingHours > 24) {
        const remainingDays = Math.floor(remainingHours / 24);
        remainingTime = `${remainingDays}天${remainingHours % 24}小时`;
      } else if (remainingHours > 0) {
        remainingTime = `${remainingHours}小时${remainingMinutes}分钟`;
      } else {
        remainingTime = `${remainingMinutes}分钟`;
      }

      return {
        isExpired: false,
        remainingTime,
        expiryTime
      };
    }
  } catch (error) {
    console.error('检查URL过期失败:', error);
    return { isExpired: false };
  }
}

/**
 * 格式化过期信息为用户友好的文本
 */
export function formatExpiryMessage(info: UrlExpiryInfo): string {
  if (info.isExpired) {
    return `下载链接已过期（${info.expiredDuration}）`;
  } else if (info.remainingTime) {
    return `剩余有效时间：${info.remainingTime}`;
  }
  return '';
}
