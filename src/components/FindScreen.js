/**
 * 查找界面组件
 * 
 * 功能：
 * 1. 显示所有已保存的物品列表
 * 2. 选择物品后显示导航信息（距离、方向）
 * 3. 删除物品记录
 * 4. 下拉刷新物品列表
 * 
 * 组件状态：
 * - items: 物品列表数组
 * - selectedItem: 当前选中的物品
 * - currentLocation: 当前位置信息
 * - navigationInfo: 导航信息（距离、方向、方位角）
 * - loading: 是否正在加载导航信息
 * - refreshing: 是否正在刷新列表
 */

import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import {getAllItems, deleteItem} from '../services/database';
import {getCurrentLocation, requestLocationPermission} from '../services/location';
import {getNavigationInfo} from '../utils/navigation';

const FindScreen = () => {
  // 状态管理
  const [items, setItems] = useState([]); // 物品列表
  const [selectedItem, setSelectedItem] = useState(null); // 选中的物品
  const [currentLocation, setCurrentLocation] = useState(null); // 当前位置
  const [navigationInfo, setNavigationInfo] = useState(null); // 导航信息
  const [loading, setLoading] = useState(false); // 加载状态
  const [refreshing, setRefreshing] = useState(false); // 刷新状态

  // 组件挂载时加载物品列表并请求位置权限
  useEffect(() => {
    loadItems();
    requestLocationPermission();
  }, []);

  /**
   * 加载物品列表
   * 
   * 功能：从数据库获取所有已保存的物品
   * 
   * 错误处理：如果加载失败，显示错误提示
   */
  const loadItems = async () => {
    try {
      const allItems = await getAllItems();
      setItems(allItems);
    } catch (error) {
      console.error('加载物品失败:', error);
      Alert.alert('错误', '加载物品列表失败');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadItems();
    setRefreshing(false);
  };

  /**
   * 处理物品选择
   * 
   * 功能：当用户点击某个物品时：
   * 1. 设置选中的物品
   * 2. 获取当前位置
   * 3. 计算当前位置到物品位置的距离和方向
   * 4. 显示导航信息
   * 
   * @param {Object} item - 选中的物品对象
   * 物品对象包含：id, image_path, item_name, latitude, longitude, created_at
   */
  const handleItemSelect = async (item) => {
    setSelectedItem(item); // 设置选中项
    setLoading(true); // 开始加载
    setNavigationInfo(null); // 清空之前的导航信息

    try {
      // 步骤1: 获取当前位置
      const location = await getCurrentLocation();
      setCurrentLocation(location);

      // 步骤2: 计算导航信息
      // 使用导航工具函数计算距离、方向、方位角
      const navInfo = getNavigationInfo(
        location.latitude, // 当前位置纬度
        location.longitude, // 当前位置经度
        item.latitude, // 物品位置纬度
        item.longitude // 物品位置经度
      );
      setNavigationInfo(navInfo); // 设置导航信息
    } catch (error) {
      console.error('获取位置失败:', error);
      Alert.alert('错误', '无法获取当前位置');
    } finally {
      setLoading(false); // 无论成功失败，都要结束加载状态
    }
  };

  const handleDeleteItem = (itemId) => {
    Alert.alert('删除物品', '确定要删除这个物品吗？', [
      {text: '取消', style: 'cancel'},
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteItem(itemId);
            await loadItems();
            if (selectedItem && selectedItem.id === itemId) {
              setSelectedItem(null);
              setNavigationInfo(null);
            }
          } catch (error) {
            console.error('删除失败:', error);
            Alert.alert('错误', '删除物品失败');
          }
        },
      },
    ]);
  };

  const renderItem = ({item}) => (
    <TouchableOpacity
      style={[
        styles.itemContainer,
        selectedItem && selectedItem.id === item.id && styles.selectedItem,
      ]}
      onPress={() => handleItemSelect(item)}>
      <Image
        source={{uri: `file://${item.image_path}`}}
        style={styles.itemImage}
        resizeMode="cover"
      />
      <View style={styles.itemInfo}>
        <Text style={styles.itemName}>{item.item_name}</Text>
        <Text style={styles.itemDate}>
          {new Date(item.created_at).toLocaleString('zh-CN')}
        </Text>
        <Text style={styles.itemLocation}>
          {item.latitude.toFixed(6)}, {item.longitude.toFixed(6)}
        </Text>
      </View>
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleDeleteItem(item.id)}>
        <Text style={styles.deleteButtonText}>删除</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>查找物品</Text>
      
      {selectedItem && (
        <View style={styles.navigationCard}>
          <Text style={styles.navigationTitle}>导航信息</Text>
          <Text style={styles.itemNameText}>{selectedItem.item_name}</Text>
          
          {loading ? (
            <ActivityIndicator size="large" color="#007AFF" style={styles.loader} />
          ) : navigationInfo ? (
            <View style={styles.navigationInfo}>
              <View style={styles.directionContainer}>
                <Text style={styles.directionText}>{navigationInfo.direction}</Text>
                <Text style={styles.distanceText}>
                  {navigationInfo.formattedDistance}
                </Text>
              </View>
              <Text style={styles.bearingText}>
                方位角: {navigationInfo.bearing.toFixed(1)}°
              </Text>
              {currentLocation && (
                <Text style={styles.locationText}>
                  当前位置: {currentLocation.latitude.toFixed(6)},{' '}
                  {currentLocation.longitude.toFixed(6)}
                </Text>
              )}
            </View>
          ) : (
            <Text style={styles.noInfoText}>点击物品查看导航信息</Text>
          )}
        </View>
      )}

      <FlatList
        data={items}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>还没有保存任何物品</Text>
            <Text style={styles.emptySubtext}>去拍照界面拍一张照片吧</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  list: {
    flex: 1,
  },
  listContent: {
    padding: 10,
  },
  itemContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 10,
    marginBottom: 10,
    padding: 10,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  selectedItem: {
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  itemImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 10,
  },
  itemInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  itemName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#333',
  },
  itemDate: {
    fontSize: 12,
    color: '#666',
    marginBottom: 3,
  },
  itemLocation: {
    fontSize: 11,
    color: '#999',
  },
  deleteButton: {
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  deleteButtonText: {
    color: '#ff3b30',
    fontSize: 14,
  },
  navigationCard: {
    backgroundColor: '#fff',
    margin: 10,
    padding: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  navigationTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  itemNameText: {
    fontSize: 16,
    color: '#007AFF',
    marginBottom: 15,
    fontWeight: '600',
  },
  navigationInfo: {
    alignItems: 'center',
  },
  directionContainer: {
    alignItems: 'center',
    marginBottom: 10,
  },
  directionText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 5,
  },
  distanceText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  bearingText: {
    fontSize: 14,
    color: '#666',
    marginTop: 10,
  },
  locationText: {
    fontSize: 12,
    color: '#999',
    marginTop: 5,
  },
  noInfoText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    padding: 20,
  },
  loader: {
    margin: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 18,
    color: '#999',
    marginBottom: 10,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#bbb',
  },
});

export default FindScreen;

