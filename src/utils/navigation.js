/**
 * 使用Haversine公式计算两点间的距离（米）
 * @param {number} lat1 起点纬度
 * @param {number} lon1 起点经度
 * @param {number} lat2 终点纬度
 * @param {number} lon2 终点经度
 * @returns {number} 距离（米）
 */
export const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371000; // 地球半径（米）
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return distance;
};

/**
 * 计算方位角（bearing）
 * @param {number} lat1 起点纬度
 * @param {number} lon1 起点经度
 * @param {number} lat2 终点纬度
 * @param {number} lon2 终点经度
 * @returns {number} 方位角（度）
 */
export const calculateBearing = (lat1, lon1, lat2, lon2) => {
  const dLon = toRadians(lon2 - lon1);
  const lat1Rad = toRadians(lat1);
  const lat2Rad = toRadians(lat2);
  
  const y = Math.sin(dLon) * Math.cos(lat2Rad);
  const x =
    Math.cos(lat1Rad) * Math.sin(lat2Rad) -
    Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLon);
  
  const bearing = toDegrees(Math.atan2(y, x));
  return (bearing + 360) % 360; // 转换为0-360度
};

/**
 * 将方位角转换为方向名称
 * @param {number} bearing 方位角（度）
 * @returns {string} 方向名称
 */
export const getDirectionName = (bearing) => {
  const directions = [
    '北',
    '东北',
    '东',
    '东南',
    '南',
    '西南',
    '西',
    '西北',
  ];
  
  const index = Math.round(bearing / 45) % 8;
  return directions[index];
};

/**
 * 格式化距离显示
 * @param {number} distance 距离（米）
 * @returns {string} 格式化的距离字符串
 */
export const formatDistance = (distance) => {
  if (distance < 1000) {
    return `${Math.round(distance)}米`;
  } else {
    return `${(distance / 1000).toFixed(2)}公里`;
  }
};

/**
 * 获取导航指示信息
 * @param {number} currentLat 当前位置纬度
 * @param {number} currentLon 当前位置经度
 * @param {number} targetLat 目标位置纬度
 * @param {number} targetLon 目标位置经度
 * @returns {object} 导航信息
 */
export const getNavigationInfo = (currentLat, currentLon, targetLat, targetLon) => {
  const distance = calculateDistance(currentLat, currentLon, targetLat, targetLon);
  const bearing = calculateBearing(currentLat, currentLon, targetLat, targetLon);
  const direction = getDirectionName(bearing);
  
  return {
    distance,
    bearing,
    direction,
    formattedDistance: formatDistance(distance),
  };
};

// 辅助函数：角度转弧度
const toRadians = (degrees) => {
  return (degrees * Math.PI) / 180;
};

// 辅助函数：弧度转角度
const toDegrees = (radians) => {
  return (radians * 180) / Math.PI;
};

