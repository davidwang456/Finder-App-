/**
 * 拍照界面组件
 * 
 * 功能：
 * 1. 显示摄像头预览画面
 * 2. 拍照并获取GPS位置
 * 3. 调用图像识别API识别物品
 * 4. 保存图片和物品信息到数据库
 * 
 * 组件状态：
 * - isProcessing: 是否正在处理照片（拍照、识别、保存）
 * - capturedPhoto: 已拍摄的照片URI（用于预览）
 * 
 * 权限处理：
 * - 摄像头权限：使用react-native-vision-camera的权限钩子
 * - 位置权限：调用location服务请求权限
 */

import React, {useEffect, useRef, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import {Camera, useCameraDevice, useCameraPermission} from 'react-native-vision-camera';
import RNFS from 'react-native-fs';
import {recognizeImage} from '../services/imageRecognition';
import {getCurrentLocation, requestLocationPermission} from '../services/location';
import {insertItem} from '../services/database';

/**
 * CameraScreen组件
 * 
 * @param {Function} onSaveComplete - 保存完成后的回调函数（可选）
 * 当用户完成拍照并保存后，会调用此函数，通常用于导航到其他页面
 */
const CameraScreen = ({onSaveComplete}) => {
  // 摄像头引用，用于调用拍照方法
  const camera = useRef(null);
  // 获取后置摄像头设备
  const device = useCameraDevice('back');
  // 摄像头权限状态和请求函数
  const {hasPermission, requestPermission} = useCameraPermission();
  // 是否正在处理照片（拍照、识别、保存）
  const [isProcessing, setIsProcessing] = useState(false);
  // 已拍摄的照片URI（用于显示预览）
  const [capturedPhoto, setCapturedPhoto] = useState(null);

  // 组件挂载时检查权限
  useEffect(() => {
    checkPermissions();
  }, []);

  /**
   * 检查并请求必要的权限
   * 
   * 功能：
   * 1. 检查摄像头权限，如果没有则请求
   * 2. 请求位置权限
   * 
   * 注意：如果权限被拒绝，会显示提示信息
   */
  const checkPermissions = async () => {
    if (!hasPermission) {
      const granted = await requestPermission();
      if (!granted) {
        Alert.alert('权限被拒绝', '需要摄像头权限才能拍照');
      }
    }
    await requestLocationPermission();
  };

  /**
   * 拍照并处理照片
   * 
   * 功能流程：
   * 1. 检查摄像头是否准备好
   * 2. 拍摄照片
   * 3. 获取当前GPS位置
   * 4. 调用图像识别API识别物品
   * 5. 将图片保存到应用目录
   * 6. 将物品信息保存到数据库
   * 7. 显示保存成功提示
   * 
   * 错误处理：
   * - 如果位置获取失败，使用默认位置(0, 0)
   * - 如果任何步骤失败，显示错误提示并重置状态
   */
  const takePicture = async () => {
    // 检查摄像头是否可用
    if (!camera.current || !device) {
      Alert.alert('错误', '摄像头未准备好');
      return;
    }

    try {
      setIsProcessing(true); // 开始处理，禁用拍照按钮
      
      // 步骤1: 拍照
      // takePhoto方法返回一个Promise，包含照片信息
      const photo = await camera.current.takePhoto({
        flash: 'off', // 关闭闪光灯
        qualityPrioritization: 'speed', // 优先速度而非质量
      });

      console.log('照片已拍摄:', photo.path);
      // 设置预览图片URI，显示拍摄的照片
      setCapturedPhoto(`file://${photo.path}`);

      // 步骤2: 获取GPS位置
      // 尝试获取当前位置，如果失败则使用默认位置
      let location;
      try {
        location = await getCurrentLocation();
        console.log('位置信息:', location);
      } catch (locationError) {
        console.error('获取位置失败:', locationError);
        Alert.alert('警告', '无法获取位置信息，将使用默认位置');
        // 使用默认位置，避免后续流程中断
        location = {latitude: 0, longitude: 0};
      }

      // 步骤3: 图像识别
      // 调用ML Kit识别图片中的物品
      const recognitionResult = await recognizeImage(`file://${photo.path}`);
      console.log('识别结果:', recognitionResult);

      // 步骤4: 保存图片到应用目录
      // 创建应用专用的图片目录
      const picturesDir = `${RNFS.PicturesDirectoryPath}/FinderApp`;
      await RNFS.mkdir(picturesDir); // 确保目录存在
      
      // 生成唯一的文件名（使用时间戳）
      const timestamp = new Date().getTime();
      const fileName = `photo_${timestamp}.jpg`;
      const destinationPath = `${picturesDir}/${fileName}`;
      
      // 将临时照片文件复制到应用目录
      await RNFS.copyFile(photo.path, destinationPath);
      console.log('图片已保存到:', destinationPath);

      // 步骤5: 保存到数据库
      // 将物品信息（图片路径、名称、位置）保存到SQLite数据库
      const itemId = await insertItem(
        destinationPath, // 图片路径
        recognitionResult.itemName, // 识别到的物品名称
        location.latitude, // 纬度
        location.longitude // 经度
      );

      console.log('数据已保存，ID:', itemId);

      Alert.alert(
        '保存成功',
        `物品: ${recognitionResult.itemName}\n置信度: ${(recognitionResult.confidence * 100).toFixed(1)}%`,
        [
          {
            text: '继续拍照',
            onPress: () => {
              setCapturedPhoto(null);
              setIsProcessing(false);
            },
          },
          {
            text: '完成',
            onPress: () => {
              setCapturedPhoto(null);
              setIsProcessing(false);
              if (onSaveComplete) {
                onSaveComplete();
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error('拍照或处理错误:', error);
      Alert.alert('错误', `处理照片时出错: ${error.message}`);
      setIsProcessing(false);
      setCapturedPhoto(null);
    }
  };

  if (!hasPermission) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>需要摄像头权限</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>请求权限</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!device) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>摄像头不可用</Text>
      </View>
    );
  }

  if (capturedPhoto) {
    return (
      <View style={styles.container}>
        <Image source={{uri: capturedPhoto}} style={styles.preview} />
        {isProcessing && (
          <View style={styles.processingOverlay}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={styles.processingText}>正在处理...</Text>
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Camera
        ref={camera}
        style={styles.camera}
        device={device}
        isActive={true}
        photo={true}
      />
      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.captureButton, isProcessing && styles.captureButtonDisabled]}
          onPress={takePicture}
          disabled={isProcessing}>
          {isProcessing ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <View style={styles.captureButtonInner} />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  controls: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  captureButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#ddd',
  },
  captureButtonDisabled: {
    opacity: 0.5,
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff',
  },
  preview: {
    flex: 1,
    width: '100%',
  },
  processingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  processingText: {
    color: '#fff',
    marginTop: 10,
    fontSize: 16,
  },
  text: {
    color: '#fff',
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    alignSelf: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default CameraScreen;

