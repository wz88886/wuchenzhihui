'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Sparkles, Video, Image, Wand2, Users, Zap, Lock, Leaf } from 'lucide-react';

export default function LandingPage() {
  const features = [
    {
      icon: <Image className="w-8 h-8 text-purple-600" />,
      title: '文生图',
      description: '使用 AI 根据文本描述生成高质量图片'
    },
    {
      icon: <Video className="w-8 h-8 text-blue-600" />,
      title: '文生视频',
      description: '将文字描述转化为精彩视频内容'
    },
    {
      icon: <Wand2 className="w-8 h-8 text-pink-600" />,
      title: '图生视频',
      description: '让静态图片动起来，生成流畅视频'
    },
    {
      icon: <Sparkles className="w-8 h-8 text-orange-600" />,
      title: 'AI 导演',
      description: '一键拆解剧本，自动生成分镜和角色'
    },
    {
      icon: <Zap className="w-8 h-8 text-yellow-600" />,
      title: '3D 建模',
      description: '从图片或文字生成 3D 模型'
    },
    {
      icon: <Users className="w-8 h-8 text-green-600" />,
      title: '语音合成',
      description: '高质量的 AI 语音合成和视频配音'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        {/* 背景装饰 */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-300/20 dark:bg-purple-900/20 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-300/20 dark:bg-blue-900/20 rounded-full blur-3xl"></div>
          <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-pink-300/20 dark:bg-pink-900/20 rounded-full blur-3xl"></div>
        </div>

        {/* 内容 */}
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16">
          <div className="text-center">
            {/* Logo */}
            <div className="flex items-center justify-center mb-8">
              <div className="w-16 h-16 bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg">
                <Leaf className="w-10 h-10 text-white" />
              </div>
            </div>

            {/* 标题 */}
            <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold text-gray-900 dark:text-white mb-6">
              无尘智绘
            </h1>

            {/* 副标题 */}
            <p className="text-xl sm:text-2xl text-gray-600 dark:text-gray-300 mb-8 max-w-3xl mx-auto">
              强大的 AI 创意生成平台
            </p>

            {/* 描述 */}
            <p className="text-lg text-gray-500 dark:text-gray-400 mb-12 max-w-2xl mx-auto">
              支持文生图、图生图、文生视频、图生视频、3D 建模等多种创意生成功能，让您的创意无限绽放
            </p>

            {/* CTA 按钮 */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
              <Link href="/auth">
                <Button className="w-full sm:w-auto bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-8 py-4 text-lg font-semibold shadow-lg hover:shadow-xl transition-all">
                  <Sparkles className="w-5 h-5 mr-2" />
                  立即开始
                </Button>
              </Link>
              <Link href="/auth">
                <Button className="w-full sm:w-auto bg-white dark:bg-gray-800 text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-700 px-8 py-4 text-lg font-semibold shadow-lg hover:shadow-xl transition-all border border-gray-200 dark:border-gray-700">
                  <Users className="w-5 h-5 mr-2" />
                  注册账号
                </Button>
              </Link>
            </div>

            {/* 统计数据 */}
            <div className="grid grid-cols-3 gap-8 max-w-3xl mx-auto mb-16">
              <div className="text-center">
                <div className="text-3xl font-bold text-purple-600 dark:text-purple-400 mb-1">10+</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">免费积分</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-600 dark:text-blue-400 mb-1">20+</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">AI 模型</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-pink-600 dark:text-pink-400 mb-1">∞</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">创意可能</div>
              </div>
            </div>
          </div>

          {/* 功能特性 */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <Card key={index} className="hover:shadow-xl transition-all border-2 border-transparent hover:border-purple-200 dark:hover:border-purple-800 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
                <CardContent className="p-6">
                  <div className="mb-4">{feature.icon}</div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* 登录提示 */}
          <div className="mt-16 text-center">
            <Card className="max-w-2xl mx-auto bg-gradient-to-r from-purple-100 to-blue-100 dark:from-purple-900/30 dark:to-blue-900/30 border-purple-200 dark:border-purple-800">
              <CardContent className="p-8">
                <div className="flex items-center justify-center mb-4">
                  <Lock className="w-8 h-8 text-purple-600 dark:text-purple-400" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">
                  需要登录才能使用所有功能
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  登录或注册后即可免费使用所有 AI 生成功能，并获得 10 个免费积分
                </p>
                <Link href="/auth">
                  <Button className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-8 py-3 font-semibold">
                    前往登录
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
