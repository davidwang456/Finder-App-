/**
 * 定位服务模块
 * 
 * 负责处理GPS定位相关的功能，包括：
 * 1. 位置权限请求
 * 2. 获取当前位置
 * 3. 监听位置变化
 * 
 * 使用@react-native-community/geolocation库进行定位操作
 */

import Geolocation from '@react-native-community/geolocation';
import {Platform, PermissionsAndroid} from 'react-native';

/**
 * 请求位置权限
 * 
 * 功能：在Android平台上请求精确位置权限（ACCESS_FINE_LOCATION）
 * 
 * 权限说明：
 * - ACCESS_FINE_LOCATION：精确位置权限，使用GPS获取位置，精度较高
 * - ACCESS_COARSE_LOCATION：粗略位置权限，使用网络定位，精度较低
 * 
 * 注意：iOS平台的位置权限需要在Info.plist中配置，运行时自动请求
 * 
 * @returns {Promise<boolean>} 返回权限是否授予的Promise
 * - true: 权限已授予
 * - false: 权限被拒绝或请求失败
 * 
 * 使用示例：
 * const granted = await requestLocationPermission();
 * if (granted) {
 *   // 可以获取位置信息
 * }
 */
export const requestLocationPermission = async () => {
  if (Platform.OS === 'android') {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: '位置权限',
          message: '应用需要访问您的位置信息以记录物品位置',
          buttonNeutral: '稍后询问',
          buttonNegative: '拒绝',
          buttonPositive: '允许',
        }
      );
      if (granted === PermissionsAndroid.RESULTS.GRANTED) {
        console.log('位置权限已授予');
        return true;
      } else {
        console.log('位置权限被拒绝');
        return false;
      }
    } catch (err) {
      console.warn('请求位置权限时出错:', err);
      return false;
    }
  }
  return true;
};

/**
 * 获取当前位置
 * 
 * 功能：获取设备当前的GPS坐标（经纬度）
 * 
 * 定位选项说明：
 * - enableHighAccuracy: true - 启用高精度定位（使用GPS而非网络定位）
 * - timeout: 15000 - 定位超时时间15秒，超时后返回错误
 * - maximumAge: 10000 - 允许使用10秒内的缓存位置，提高响应速度
 * 
 * @returns {Promise<Object>} 返回位置信息的Promise
 * 返回对象包含：
 * - latitude: 纬度（-90到90之间的数字）
 * - longitude: 经度（-180到180之间的数字）
 * - accuracy: 定位精度（米），数值越小精度越高
 * 
 * @throws {Error} 如果定位失败（超时、权限被拒绝等），会抛出错误
 * 
 * 使用示例：
 * try {
 *   const location = await getCurrentLocation();
 *   console.log(`当前位置: ${location.latitude}, ${location.longitude}`);
 * } catch (error) {
 *   console.error('定位失败:', error);
 * }
 */
export const getCurrentLocation = () => {
  return new Promise((resolve, reject) => {
    // 调用Geolocation API获取当前位置
    Geolocation.getCurrentPosition(
      // 成功回调：位置获取成功
      (position) => {
        // 从position对象中提取经纬度坐标
        const {latitude, longitude} = position.coords;
        console.log('当前位置:', latitude, longitude);
        // 返回格式化的位置信息
        resolve({
          latitude,
          longitude,
          accuracy: position.coords.accuracy, // 定位精度（米）
        });
      },
      // 失败回调：位置获取失败
      (error) => {
        console.error('获取位置失败:', error);
        reject(error);
      },
      // 定位选项配置
      {
        enableHighAccuracy: true, // 启用高精度GPS定位
        timeout: 15000, // 15秒超时
        maximumAge: 10000, // 允许使用10秒内的缓存位置
      }
    );
  });
};

/**
 * 监听位置变化
 * 
 * 功能：持续监听设备位置变化，每次位置更新时调用回调函数
 * 
 * 使用场景：适用于需要实时跟踪位置的场景，如导航应用
 * 
 * @param {Function} callback - 位置更新时的回调函数
 * 回调函数接收一个位置对象参数：{latitude, longitude, accuracy}
 * 
 * @returns {number} 返回监听ID，用于后续停止监听
 * 
 * 使用示例：
 * const watchId = watchPosition((location) => {
 *   console.log('位置更新:', location);
 * });
 * // 稍后停止监听
 * clearWatch(watchId);
 */
export const watchPosition = (callback) => {
  // 开始监听位置变化，返回监听ID
  const watchId = Geolocation.watchPosition(
    // 位置更新回调
    (position) => {
      const {latitude, longitude} = position.coords;
      // 调用用户提供的回调函数，传递格式化的位置信息
      callback({
        latitude,
        longitude,
        accuracy: position.coords.accuracy,
      });
    },
    // 错误回调
    (error) => {
      console.error('监听位置失败:', error);
    },
    // 定位选项（与getCurrentLocation相同）
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 10000,
    }
  );
  return watchId; // 返回监听ID，用于停止监听
};

/**
 * 停止监听位置变化
 * 
 * 功能：停止之前启动的位置监听
 * 
 * @param {number} watchId - watchPosition返回的监听ID
 * 
 * 使用示例：
 * const watchId = watchPosition(callback);
 * // ... 使用监听
 * clearWatch(watchId); // 停止监听
 */
export const clearWatch = (watchId) => {
  Geolocation.clearWatch(watchId);
};

