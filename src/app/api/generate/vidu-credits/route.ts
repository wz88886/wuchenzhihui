import { NextRequest, NextResponse } from 'next/server';
import { viduClient, ViduError } from '@/lib/vidu-client';

/**
 * VIDU 查询积分 API
 *
 * 接口地址：GET /credits
 *
 * 功能：查询剩余积分和资源包详情
 *
 * 查询参数：
 * @param {boolean} showDetail - 是否展示全部生效中的资源包详情（默认 false）
 *
 * @returns {object}
 * @property {boolean} success - 是否成功
 * @property {object} data - 积分信息
 * @property {object[]} data.remains - 剩余可用积分总数
 * @property {string} data.remains[].type - 资源包类型（test/metered/concurrent）
 * @property {number} data.remains[].credit_remain - 该类型资源包剩余的总积分
 * @property {number} data.remains[].concurrency_limit - 可用并发数上限
 * @property {number} data.remains[].current_concurrency - 当前已使用并发数
 * @property {number} data.remains[].queue_count - 当前排队任务数
 * @property {object[]} data.packages - 资源包详情
 * @property {object} error - 错误信息（失败时）
 */
export async function GET(request: NextRequest) {
  try {
    // 获取查询参数
    const { searchParams } = new URL(request.url);
    const showDetail = searchParams.get('showDetail') === 'true';

    console.log('[API] ========== VIDU 查询积分 ==========');
    console.log('[API] showDetail:', showDetail);

    // 调用VIDU客户端查询积分
    const response = await viduClient.queryCredits(showDetail);

    if (!response) {
      throw new Error('VIDU API 返回数据为空');
    }

    console.log('[API] ========== 积分查询成功 ==========');
    console.log('[API] - remains:', response.remains);
    console.log('[API] - packages count:', response.packages?.length || 0);
    console.log('[API] =============================');

    // 返回成功结果
    return NextResponse.json({
      success: true,
      data: {
        remains: response.remains || [],
        packages: response.packages || [],
      },
    });
  } catch (error) {
    console.error('[API] VIDU 查询积分错误:', error);

    // 处理 VIDU API 错误
    if (error instanceof ViduError) {
      return NextResponse.json(
        {
          success: false,
          error: error.getFriendlyMessage(),
          code: error.code,
        },
        { status: error.statusCode || 500 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '查询积分失败，请稍后重试',
      },
      { status: 500 }
    );
  }
}

/**
 * 请求示例
 *
 * 查询积分：
 * GET /api/generate/vidu-credits
 *
 * 查询积分（含资源包详情）：
 * GET /api/generate/vidu-credits?showDetail=true
 *
 * 响应示例（成功）：
 * {
 *   "success": true,
 *   "data": {
 *     "remains": [
 *       {
 *         "type": "metered",
 *         "credit_remain": 1000,
 *         "concurrency_limit": 5,
 *         "current_concurrency": 2,
 *         "queue_count": 1
 *       }
 *     ],
 *     "packages": []
 *   }
 * }
 */
