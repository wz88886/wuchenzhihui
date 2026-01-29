/**
 * 3D 模型格式选项常量
 * - label: 页面显示的中文名称
 * - value: 提交给后端的英文格式标识
 */
export const MODEL_FORMAT_OPTIONS = [
  { value: 'GLB',  label: 'GLB（三维通用模型，推荐）' },
  { value: 'GLTF', label: 'GLTF（开放三维格式）' },
  { value: 'OBJ',  label: 'OBJ（通用几何模型）' },
  { value: 'STL',  label: 'STL（3D 打印格式）' },
  { value: 'FBX',  label: 'FBX（动画 / 骨骼模型）' },
  { value: 'USDZ', label: 'USDZ（Apple AR 格式）' }
];
