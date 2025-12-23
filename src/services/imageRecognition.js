/**
 * 图像识别服务模块
 * 
 * 负责使用Google ML Kit进行图像识别，识别图片中的物品
 * 
 * ML Kit Image Labeling功能：
 * - 可以识别图片中的常见物体、场景、活动等
 * - 返回多个标签及其置信度
 * - 支持离线识别（需要下载模型）
 */

import {imageLabeling} from '@react-native-ml-kit/image-labeling';
import {Image} from 'react-native';

/**
 * 识别图片中的物品
 * 
 * 功能：使用Google ML Kit Image Labeling API识别图片内容
 * 
 * 识别流程：
 * 1. 调用ML Kit的processImage方法处理图片
 * 2. ML Kit返回多个标签，按置信度从高到低排序
 * 3. 选择置信度最高的标签作为物品名称
 * 
 * @param {string} imageUri - 图片URI路径，支持file://协议
 * @returns {Promise<Object>} 返回识别结果的Promise
 * 返回对象结构：
 * - success: boolean - 识别是否成功
 * - itemName: string - 物品名称（置信度最高的标签）
 * - confidence: number - 置信度（0-1之间的数字）
 * - allLabels: Array - 所有识别到的标签数组
 * - error: string - 错误信息（仅在失败时存在）
 * 
 * 使用示例：
 * const result = await recognizeImage('file:///path/to/image.jpg');
 * if (result.success) {
 *   console.log(`识别到: ${result.itemName}, 置信度: ${result.confidence}`);
 * }
 */
export const recognizeImage = async (imageUri) => {
  try {
    console.log('开始识别图片:', imageUri);
    
    // 调用ML Kit的processImage方法进行图像标签识别
    // 该方法会分析图片并返回多个可能的标签
    const labels = await imageLabeling.processImage(imageUri);
    
    console.log('识别结果:', labels);
    
    // 检查是否有识别结果
    if (labels && labels.length > 0) {
      // ML Kit返回的标签已按置信度降序排列，第一个是置信度最高的
      const topLabel = labels[0];
      return {
        success: true,
        itemName: topLabel.text, // 标签文本（物品名称）
        confidence: topLabel.confidence, // 置信度（0-1）
        allLabels: labels, // 所有标签（可用于显示多个识别结果）
      };
    } else {
      // 没有识别到任何内容
      return {
        success: false,
        itemName: '未识别',
        confidence: 0,
        allLabels: [],
      };
    }
  } catch (error) {
    // 识别过程中发生错误
    console.error('图像识别错误:', error);
    return {
      success: false,
      itemName: '识别失败',
      confidence: 0,
      allLabels: [],
      error: error.message, // 错误信息
    };
  }
};

/**
 * 获取图片信息
 * 
 * 功能：获取图片的宽度和高度，用于验证图片是否有效
 * 
 * @param {string} imageUri - 图片URI路径
 * @returns {Promise<Object>} 返回图片信息的Promise
 * 返回对象包含：
 * - width: number - 图片宽度（像素）
 * - height: number - 图片高度（像素）
 * - uri: string - 图片URI
 * 
 * @throws {Error} 如果图片无效或无法读取，会抛出错误
 * 
 * 使用示例：
 * try {
 *   const info = await getImageInfo('file:///path/to/image.jpg');
 *   console.log(`图片尺寸: ${info.width}x${info.height}`);
 * } catch (error) {
 *   console.error('图片无效:', error);
 * }
 */
export const getImageInfo = (imageUri) => {
  return new Promise((resolve, reject) => {
    // 使用React Native的Image.getSize方法获取图片尺寸
    // 如果图片有效，会调用成功回调；如果无效，会调用失败回调
    Image.getSize(
      imageUri,
      // 成功回调：返回图片宽度和高度
      (width, height) => {
        resolve({width, height, uri: imageUri});
      },
      // 失败回调：图片无效或无法读取
      (error) => {
        reject(error);
      }
    );
  });
};

