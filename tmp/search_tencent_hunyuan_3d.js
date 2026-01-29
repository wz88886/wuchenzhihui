const { SearchClient, Config } = require('coze-coding-dev-sdk');

const config = new Config();
const client = new SearchClient(config);

async function searchTencentHunyuan3D() {
  try {
    const response = await client.advancedSearch('腾讯混元3D模型生成API Action接口文档 site:tencentcloudapi.com', {
      searchType: 'web',
      count: 10,
      needUrl: true,
    });

    console.log('=== 搜索结果 ===\n');
    for (let i = 0; i < response.web_items.length; i++) {
      const item = response.web_items[i];
      console.log(`${i + 1}. ${item.title}`);
      console.log(`   URL: ${item.url}`);
      console.log(`   摘要: ${item.snippet.substring(0, 150)}...\n`);
    }
  } catch (error) {
    console.error('搜索失败:', error);
  }
}

searchTencentHunyuan3D();
