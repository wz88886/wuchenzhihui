# 腾讯混元生图API配置指南

## 问题说明

河南用户在使用腾讯云API时，可能会发现没有"河南"地区的选项。这是正常的，腾讯云的混元AI Art API目前支持以下地区：

| 地区 | Region ID | 适用场景 |
|------|-----------|----------|
| 华东-上海 | `ap-shanghai` | ✅ 推荐（距离河南最近，AI Art API支持） |
| 华南-广州 | `ap-guangzhou` | 可选（AI Art API支持） |
| 华北-北京 | `ap-beijing` | ❌ 不支持（AI Art API暂未支持） |

**河南用户建议使用华东-上海地区（ap-shanghai），这是最优选择。**

**注意：腾讯混元AI Art API暂不支持北京地区。**

## 获取腾讯混元API密钥

### 步骤 1：注册腾讯云账号

1. 访问 [腾讯云官网](https://cloud.tencent.com/)
2. 注册并登录账号
3. 完成实名认证（需要提供身份证信息）

### 步骤 2：开通混元大模型服务

1. 访问 [腾讯云混元大模型控制台](https://console.cloud.tencent.com/hunyuan)
2. 点击"立即开通"
3. 同意服务协议并开通服务

### 步骤 3：创建API密钥

1. 在控制台左侧导航栏，点击"访问管理" -> "API密钥管理"
2. 点击"新建密钥"按钮
3. 创建成功后会显示：
   - `SecretId`：类似 `AKIDxxxxxxxxxxxxxxxxxx`
   - `SecretKey`：类似 `xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`

### 步骤 4：配置环境变量

将获取的密钥配置到项目的 `.env.local` 文件中：

```bash
# 腾讯混元生图API配置
TENCENT_SECRET_ID=your_secret_id_here
TENCENT_SECRET_KEY=your_secret_key_here
# 地区选择：ap-shanghai（上海，推荐河南用户）、ap-guangzhou（广州）
TENCENT_REGION=ap-shanghai
```

### 步骤 5：重启服务

配置完成后，需要重启开发服务才能生效：

```bash
# 停止当前服务（如果正在运行）
# 然后重新启动
npm run dev
# 或使用项目脚本
bash .cozeproj/scripts/dev_run.sh 2>&1 > /dev/null &
```

## 使用方法

### 在页面中使用

1. 打开应用首页
2. 点击导航栏的"文生图"或"图生图"
3. 在底部操作栏中，会看到"API服务"选择按钮
4. 点击切换到"腾讯混元"
5. 点击"地区"按钮选择：
   - **上海**（推荐河南用户，距离最近且AI Art API支持）
   - 广州
6. 输入提示词，点击"生成"即可

### API对比

| 特性 | Coze (豆包) | 腾讯混元 |
|------|-----------|----------|
| 模型 | SeeDream | Hunyuan |
| 地区限制 | 无 | 需要选择地区（仅支持上海和广州） |
| 认证方式 | API Key | SecretId + SecretKey |
| 签名算法 | - | TC3-HMAC-SHA256 |
| 默认地区 | - | 上海（ap-shanghai） |

## 常见问题

### Q: 为什么没有河南地区？
A: 腾讯云在河南没有数据中心，且AI Art API暂不支持北京地区。河南用户建议使用上海地区，延迟较低且完全满足使用需求。

### Q: 如何切换API服务？
A: 在文生图/图生图页面底部，点击"API服务"按钮可以在"Coze (豆包)"和"腾讯混元"之间切换。

### Q: 地区选择有什么影响？
A: 主要影响网络延迟。上海地区对河南用户最优，广州也可以使用，但延迟可能稍高。注意：AI Art API暂不支持北京地区。
A: 主要影响网络延迟。北京地区对河南用户最优，上海和广州也可以使用，但延迟可能稍高。

### Q: 密钥泄露了怎么办？
A: 请立即在腾讯云控制台禁用旧密钥，并创建新的密钥。

### Q: 如何检查API是否配置成功？
A: 查看浏览器控制台（F12），如果看到生成日志中有"当前地区: ap-shanghai"，说明配置成功。

## 技术细节

### 签名算法

腾讯云API使用TC3-HMAC-SHA256签名算法，流程如下：

1. 拼接规范请求串
2. 拼接待签名字符串
3. 计算签名
4. 拼接Authorization头

详细文档：[腾讯云API签名](https://cloud.tencent.com/document/product/213/41620)

### API端点

```
POST https://hunyuan.tencentcloudapi.com/
```

### 支持的操作

- `TextToImage` - 文生图
- `ImageToImage` - 图生图

## 费用说明

腾讯混元API按调用次数收费，具体价格请参考官方文档：[混元大模型计费](https://cloud.tencent.com/document/product/1729/104753)

新用户通常有免费额度，可以在控制台查看。

## 技术支持

如有问题，请联系：
- 腾讯云文档：[https://cloud.tencent.com/document/product/1729](https://cloud.tencent.com/document/product/1729)
- 项目反馈：提交Issue到项目仓库

---

**最后更新**: 2025-01-13
