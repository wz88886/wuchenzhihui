import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/authCheck';
import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';

const execAsync = promisify(exec);

/**
 * 视频拼接API
 * 使用ffmpeg在服务端拼接多个视频片段
 */
export async function POST(request: NextRequest) {
  console.log('========== 视频拼接API调用 ==========');

  try {
    // 检查登录状态
    const authError = await requireAuth(request);
    if (authError) {
      return authError;
    }

    const body = await request.json();
    const { videos = [], outputFormat = 'mp4' } = body;

    console.log('请求体:', JSON.stringify({ videoCount: videos.length, outputFormat }, null, 2));

    // 验证必填参数
    if (!videos || videos.length === 0) {
      return NextResponse.json(
        { error: '缺少必填参数：videos' },
        { status: 400 }
      );
    }

    if (videos.length < 2) {
      return NextResponse.json(
        { error: '至少需要2个视频片段才能拼接' },
        { status: 400 }
      );
    }

    // 检查ffmpeg是否安装
    try {
      await execAsync('ffmpeg -version');
    } catch (error) {
      console.error('ffmpeg未安装或不可用');
      return NextResponse.json(
        { error: '视频拼接功能需要ffmpeg，请联系管理员安装' },
        { status: 500 }
      );
    }

    // 创建临时目录
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'video-merge-'));
    console.log('临时目录:', tempDir);

    try {
      // 下载所有视频到临时目录
      const videoPaths: string[] = [];
      const videoDurations: number[] = [];

      for (let i = 0; i < videos.length; i++) {
        const videoUrl = videos[i];
        const filename = `video-${i}.mp4`;
        const filePath = path.join(tempDir, filename);

        console.log(`下载视频 ${i + 1}/${videos.length}:`, videoUrl.substring(0, 80) + '...');

        // 下载视频（使用 fetch 替代 axios）
        const response = await fetch(videoUrl, {
          signal: AbortSignal.timeout(30000), // 30秒超时
        });

        if (!response.ok) {
          throw new Error(`视频下载失败: ${response.statusText}`);
        }

        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // 保存到临时文件
        fs.writeFileSync(filePath, buffer);
        videoPaths.push(filePath);

        // 获取视频时长
        const duration = await getVideoDuration(filePath);
        videoDurations.push(duration);

        console.log(`  视频 ${i + 1} 时长: ${duration.toFixed(2)}秒`);
      }

      const totalDuration = videoDurations.reduce((sum, d) => sum + d, 0);
      console.log('总时长:', totalDuration.toFixed(2), '秒');

      // 创建视频列表文件
      const listFile = path.join(tempDir, 'video-list.txt');
      const listContent = videoPaths.map(p => `file '${p}'`).join('\n');
      fs.writeFileSync(listFile, listContent);
      console.log('视频列表文件:', listFile);

      // 输出文件路径
      const outputFile = path.join(tempDir, `output-${Date.now()}.${outputFormat}`);

      // 使用ffmpeg拼接视频
      // 使用concat协议可以更高效地拼接视频
      const ffmpegCommand = `ffmpeg -f concat -safe 0 -i "${listFile}" -c copy -y "${outputFile}"`;

      console.log('执行ffmpeg命令:', ffmpegCommand);
      const { stdout, stderr } = await execAsync(ffmpegCommand);
      console.log('ffmpeg输出:', stdout);
      if (stderr) {
        console.log('ffmpeg错误输出:', stderr);
      }

      // 检查输出文件是否生成
      if (!fs.existsSync(outputFile)) {
        throw new Error('视频拼接失败，输出文件未生成');
      }

      // 读取输出文件
      const outputBuffer = fs.readFileSync(outputFile);
      console.log('输出文件大小:', (outputBuffer.length / 1024 / 1024).toFixed(2), 'MB');

      // 生成唯一文件名
      const uniqueId = crypto.randomUUID();
      const outputFilename = `merged-video-${uniqueId}.${outputFormat}`;

      // 这里应该上传到对象存储，暂时返回base64
      // 注意：如果视频较大，base64可能会很大，实际使用时应该上传到对象存储
      const base64Video = `data:video/${outputFormat};base64,${outputBuffer.toString('base64')}`;

      console.log('========== 视频拼接完成 ==========');

      return NextResponse.json({
        success: true,
        mergedVideoUrl: base64Video,
        format: outputFormat,
        size: outputBuffer.length,
        duration: totalDuration,
        segmentCount: videos.length,
        segmentDurations: videoDurations,
      });

    } finally {
      // 清理临时文件
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
        console.log('已清理临时目录');
      } catch (error) {
        console.error('清理临时目录失败:', error);
      }
    }

  } catch (error) {
    console.error('视频拼接错误:', error);
    console.error('错误类型:', error instanceof Error ? error.constructor.name : typeof error);
    console.error('错误消息:', error instanceof Error ? error.message : String(error));

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '视频拼接失败'
      },
      { status: 500 }
    );
  }
}

/**
 * 获取视频时长
 */
async function getVideoDuration(videoPath: string): Promise<number> {
  const command = `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${videoPath}"`;
  const { stdout } = await execAsync(command);
  return parseFloat(stdout.trim());
}

/**
 * GET方法：查询支持的功能
 */
export async function GET() {
  return NextResponse.json({
    supported: true,
    features: [
      'concatenate-videos',
      'format-conversion',
      'audio-preservation'
    ],
    supportedFormats: ['mp4', 'webm', 'mov', 'avi'],
    description: '使用ffmpeg在服务端拼接多个视频片段',
  });
}
