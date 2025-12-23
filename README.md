# Finder App - Android物品查找应用

一个React Native Android应用，可以拍照识别物品、记录GPS位置，并通过导航功能帮助用户找到之前拍摄的物品。

## 功能特性

- 📸 **拍照识别**: 使用摄像头拍照，自动识别图片中的物品名称
- 📍 **位置记录**: 自动获取并保存照片拍摄时的GPS坐标
- 💾 **数据存储**: 将图片、物品名称和位置信息保存到SQLite数据库
- 🧭 **导航查找**: 根据当前位置和目标位置计算距离和方向，指导用户找到物品

## 技术栈

- **框架**: React Native 0.83.0
- **图像识别**: Google ML Kit Image Labeling
- **数据库**: SQLite (react-native-sqlite-storage)
- **摄像头**: react-native-vision-camera
- **定位**: @react-native-community/geolocation
- **文件系统**: react-native-fs
- **导航**: @react-navigation/native

## 安装和运行

### 前置要求

- Node.js >= 20
- Android Studio
- Android SDK (API Level 24+)
- 真实Android设备或模拟器（推荐真实设备以测试GPS功能）

### 安装步骤

1. 安装依赖：
```bash
cd FinderApp
npm install
```

2. 对于Android，还需要安装原生依赖：
```bash
cd android
./gradlew clean
cd ..
```

3. 运行应用：
```bash
npm run android
```

或者使用Metro bundler：
```bash
npm start
# 在另一个终端运行
npm run android
```

## 权限说明

应用需要以下权限：
- **摄像头权限**: 用于拍照
- **位置权限**: 用于获取GPS坐标
- **存储权限**: 用于保存图片文件

首次使用时，应用会请求这些权限。

## 使用说明

### 拍照功能

1. 打开应用，进入"拍照"标签
2. 授予摄像头和位置权限
3. 对准要识别的物品，点击拍照按钮
4. 应用会自动：
   - 拍摄照片
   - 获取当前位置
   - 识别物品名称
   - 保存图片和数据

### 查找功能

1. 进入"查找"标签
2. 查看已保存的物品列表
3. 点击某个物品查看导航信息
4. 应用会显示：
   - 物品名称
   - 距离当前位置的距离
   - 方向指示（北、东北、东等）
   - 方位角

## 项目结构

```
FinderApp/
├── src/
│   ├── components/          # UI组件
│   │   ├── CameraScreen.js  # 拍照界面
│   │   └── FindScreen.js    # 查找界面
│   ├── services/            # 服务层
│   │   ├── database.js      # 数据库操作
│   │   ├── imageRecognition.js # 图像识别
│   │   └── location.js      # 定位服务
│   └── utils/               # 工具函数
│       └── navigation.js    # 导航计算
├── android/                 # Android原生配置
└── App.tsx                  # 应用入口
```

## 代码逻辑结构详解

### 整体架构

应用采用**分层架构**设计，分为以下几个层次：

1. **UI层（Components）**: 负责用户界面展示和交互
2. **服务层（Services）**: 封装业务逻辑和外部API调用
3. **工具层（Utils）**: 提供通用的工具函数
4. **数据层（Database）**: 负责数据持久化存储

### 数据流图

```
用户操作 → UI组件 → 服务层 → 工具层 → 数据库/外部API
                ↓
            状态更新
                ↓
            UI刷新
```

### 核心模块详解

#### 1. App.tsx - 应用入口

**职责**：
- 初始化应用（数据库初始化）
- 配置导航结构（底部标签导航）
- 管理全局状态（数据库初始化状态）

**关键逻辑**：
```typescript
// 应用启动流程
1. 组件挂载 → initializeApp()
2. 初始化数据库 → initDatabase()
3. 创建导航结构 → Tab.Navigator
4. 渲染主界面 → CameraScreen / FindScreen
```

**状态管理**：
- `dbInitialized`: 数据库是否初始化完成
- `dbError`: 数据库初始化错误信息

#### 2. CameraScreen.js - 拍照界面

**职责**：
- 显示摄像头预览
- 处理拍照操作
- 协调各个服务完成拍照流程

**核心流程**：
```
用户点击拍照按钮
    ↓
takePicture() 函数执行
    ↓
[并行执行]
    ├─→ 拍照 (camera.takePhoto)
    ├─→ 获取位置 (getCurrentLocation)
    └─→ 图像识别 (recognizeImage)
    ↓
保存图片到文件系统 (RNFS.copyFile)
    ↓
保存数据到数据库 (insertItem)
    ↓
显示成功提示
```

**关键状态**：
- `isProcessing`: 控制拍照按钮禁用，防止重复操作
- `capturedPhoto`: 存储拍摄的照片URI，用于预览

**权限处理**：
- 摄像头权限：使用`useCameraPermission`钩子自动处理
- 位置权限：调用`requestLocationPermission`手动请求

#### 3. FindScreen.js - 查找界面

**职责**：
- 显示已保存的物品列表
- 计算并显示导航信息
- 处理物品删除操作

**核心流程**：
```
组件挂载
    ↓
loadItems() → 从数据库加载所有物品
    ↓
用户点击物品
    ↓
handleItemSelect()
    ├─→ 获取当前位置
    ├─→ 计算导航信息 (getNavigationInfo)
    └─→ 更新UI显示
```

**导航信息计算**：
```javascript
// 使用Haversine公式计算距离
distance = calculateDistance(currentLat, currentLon, itemLat, itemLon)

// 计算方位角
bearing = calculateBearing(currentLat, currentLon, itemLat, itemLon)

// 转换为方向名称
direction = getDirectionName(bearing) // 北、东北、东等
```

**列表渲染**：
- 使用`FlatList`组件实现高性能列表渲染
- 支持下拉刷新（`onRefresh`）
- 空状态处理（`ListEmptyComponent`）

#### 4. database.js - 数据库服务

**职责**：
- 数据库初始化和表创建
- 提供CRUD操作接口

**数据库设计**：
```sql
CREATE TABLE items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,  -- 自增主键
    image_path TEXT NOT NULL,              -- 图片路径
    item_name TEXT NOT NULL,                -- 物品名称
    latitude REAL NOT NULL,                 -- 纬度
    longitude REAL NOT NULL,                -- 经度
    created_at TEXT NOT NULL               -- 创建时间(ISO格式)
);
```

**关键函数**：
- `initDatabase()`: 打开数据库并创建表
- `insertItem()`: 插入新物品记录
- `getAllItems()`: 获取所有物品（按时间倒序）
- `getItemById()`: 根据ID获取单个物品
- `deleteItem()`: 删除物品记录

**错误处理**：
- 所有数据库操作都使用Promise，便于错误捕获
- 使用参数化查询防止SQL注入

#### 5. location.js - 定位服务

**职责**：
- 处理位置权限请求
- 获取当前位置
- 监听位置变化（可选功能）

**定位配置**：
```javascript
{
    enableHighAccuracy: true,  // 使用GPS高精度定位
    timeout: 15000,            // 15秒超时
    maximumAge: 10000           // 允许使用10秒内的缓存位置
}
```

**权限处理**：
- Android: 使用`PermissionsAndroid.request`请求权限
- iOS: 在Info.plist中配置，运行时自动请求

**返回数据结构**：
```javascript
{
    latitude: number,    // 纬度 (-90 到 90)
    longitude: number,   // 经度 (-180 到 180)
    accuracy: number     // 精度（米）
}
```

#### 6. imageRecognition.js - 图像识别服务

**职责**：
- 调用ML Kit API识别图片内容
- 处理识别结果

**识别流程**：
```
recognizeImage(imageUri)
    ↓
调用 ML Kit processImage()
    ↓
获取标签列表（按置信度排序）
    ↓
返回置信度最高的标签作为物品名称
```

**返回数据结构**：
```javascript
{
    success: boolean,           // 是否成功
    itemName: string,          // 物品名称
    confidence: number,         // 置信度 (0-1)
    allLabels: Array,          // 所有标签
    error?: string             // 错误信息（失败时）
}
```

**ML Kit说明**：
- 使用Google ML Kit Image Labeling
- 支持离线识别（需要下载模型）
- 返回多个标签，按置信度排序

#### 7. navigation.js - 导航工具

**职责**：
- 计算两点间距离（Haversine公式）
- 计算方位角
- 格式化距离和方向显示

**Haversine公式**：
```
用于计算地球表面两点间的大圆距离
R = 地球半径 (6371000米)
a = sin²(Δlat/2) + cos(lat1) × cos(lat2) × sin²(Δlon/2)
c = 2 × atan2(√a, √(1-a))
distance = R × c
```

**方位角计算**：
```
使用atan2函数计算从起点到终点的方位角
bearing = atan2(sin(Δlon) × cos(lat2), 
                 cos(lat1) × sin(lat2) - sin(lat1) × cos(lat2) × cos(Δlon))
```

**方向映射**：
```
0-22.5°   → 北
22.5-67.5° → 东北
67.5-112.5° → 东
... (每45度一个方向)
```

### 关键设计模式

#### 1. 服务层模式
- 将业务逻辑封装在services目录
- UI组件只负责展示和用户交互
- 便于测试和维护

#### 2. Promise/Async-Await
- 所有异步操作使用Promise
- 使用async/await提高代码可读性
- 统一的错误处理机制

#### 3. 状态管理
- 使用React Hooks管理组件状态
- 状态提升到合适的层级
- 避免不必要的状态更新

#### 4. 错误处理
- 使用try-catch捕获错误
- 用户友好的错误提示
- 日志记录便于调试

### 文件依赖关系

```
App.tsx
├── CameraScreen.js
│   ├── database.js (insertItem)
│   ├── location.js (getCurrentLocation, requestLocationPermission)
│   └── imageRecognition.js (recognizeImage)
│
└── FindScreen.js
    ├── database.js (getAllItems, deleteItem)
    ├── location.js (getCurrentLocation, requestLocationPermission)
    └── navigation.js (getNavigationInfo)
```

### 数据存储结构

**文件系统**：
```
/Pictures/FinderApp/
  ├── photo_1234567890.jpg
  ├── photo_1234567891.jpg
  └── ...
```

**数据库**：
```
FinderApp.db
└── items 表
    ├── id (主键)
    ├── image_path (文件路径)
    ├── item_name (物品名称)
    ├── latitude (纬度)
    ├── longitude (经度)
    └── created_at (创建时间)
```

### 性能优化考虑

1. **图片处理**：
   - 使用时间戳生成唯一文件名
   - 图片保存在应用目录，避免权限问题

2. **列表渲染**：
   - 使用FlatList虚拟化长列表
   - 图片使用resizeMode优化显示

3. **定位优化**：
   - 使用缓存位置减少GPS调用
   - 设置合理的超时时间

4. **数据库查询**：
   - 使用索引优化查询（id主键自动索引）
   - 按时间倒序排列，最新数据在前

## 数据库结构

`items` 表包含以下字段：
- `id`: 主键
- `image_path`: 图片文件路径
- `item_name`: 物品名称（由ML Kit识别）
- `latitude`: 纬度
- `longitude`: 经度
- `created_at`: 创建时间

## 注意事项

1. **ML Kit要求**: 需要Google Play Services支持，确保设备已安装
2. **GPS测试**: GPS功能需要在真实设备上测试，模拟器可能无法获取准确位置
3. **图像识别**: ML Kit的图像识别可能需要网络连接（取决于配置）
4. **权限处理**: 应用会处理权限请求，但用户拒绝权限可能导致功能不可用

## API文档

### 数据库服务 API

#### `initDatabase()`
初始化数据库连接并创建表。

**返回**: `Promise<Object>` - 数据库实例

**示例**:
```javascript
import {initDatabase} from './src/services/database';

await initDatabase();
```

#### `insertItem(imagePath, itemName, latitude, longitude)`
插入新物品记录。

**参数**:
- `imagePath` (string): 图片文件路径
- `itemName` (string): 物品名称
- `latitude` (number): 纬度
- `longitude` (number): 经度

**返回**: `Promise<number>` - 新插入记录的ID

**示例**:
```javascript
const itemId = await insertItem(
  '/path/to/image.jpg',
  '手机',
  39.9042,
  116.4074
);
```

#### `getAllItems()`
获取所有物品记录。

**返回**: `Promise<Array>` - 物品对象数组

**示例**:
```javascript
const items = await getAllItems();
items.forEach(item => {
  console.log(item.item_name, item.latitude, item.longitude);
});
```

#### `getItemById(id)`
根据ID获取单个物品。

**参数**: `id` (number) - 物品ID

**返回**: `Promise<Object|null>` - 物品对象或null

#### `deleteItem(id)`
删除物品记录。

**参数**: `id` (number) - 要删除的物品ID

**返回**: `Promise<Object>` - 删除操作结果

### 定位服务 API

#### `requestLocationPermission()`
请求位置权限（Android）。

**返回**: `Promise<boolean>` - 权限是否授予

#### `getCurrentLocation()`
获取当前位置。

**返回**: `Promise<Object>` - 位置对象
```javascript
{
  latitude: number,
  longitude: number,
  accuracy: number
}
```

**示例**:
```javascript
const location = await getCurrentLocation();
console.log(`当前位置: ${location.latitude}, ${location.longitude}`);
```

#### `watchPosition(callback)`
监听位置变化。

**参数**: `callback` (Function) - 位置更新回调

**返回**: `number` - 监听ID

**示例**:
```javascript
const watchId = watchPosition((location) => {
  console.log('位置更新:', location);
});
```

#### `clearWatch(watchId)`
停止监听位置。

**参数**: `watchId` (number) - 监听ID

### 图像识别服务 API

#### `recognizeImage(imageUri)`
识别图片中的物品。

**参数**: `imageUri` (string) - 图片URI路径

**返回**: `Promise<Object>` - 识别结果
```javascript
{
  success: boolean,
  itemName: string,
  confidence: number,
  allLabels: Array,
  error?: string
}
```

**示例**:
```javascript
const result = await recognizeImage('file:///path/to/image.jpg');
if (result.success) {
  console.log(`识别到: ${result.itemName}`);
  console.log(`置信度: ${result.confidence}`);
}
```

### 导航工具 API

#### `calculateDistance(lat1, lon1, lat2, lon2)`
计算两点间距离（米）。

**参数**:
- `lat1`, `lon1`: 起点坐标
- `lat2`, `lon2`: 终点坐标

**返回**: `number` - 距离（米）

#### `calculateBearing(lat1, lon1, lat2, lon2)`
计算方位角（度）。

**返回**: `number` - 方位角（0-360度）

#### `getDirectionName(bearing)`
将方位角转换为方向名称。

**参数**: `bearing` (number) - 方位角

**返回**: `string` - 方向名称（北、东北、东等）

#### `formatDistance(distance)`
格式化距离显示。

**参数**: `distance` (number) - 距离（米）

**返回**: `string` - 格式化的距离字符串

**示例**:
```javascript
formatDistance(500);   // "500米"
formatDistance(1500);  // "1.50公里"
```

#### `getNavigationInfo(currentLat, currentLon, targetLat, targetLon)`
获取完整的导航信息。

**返回**: `Object`
```javascript
{
  distance: number,              // 距离（米）
  bearing: number,               // 方位角（度）
  direction: string,             // 方向名称
  formattedDistance: string       // 格式化的距离
}
```

## 代码示例

### 完整的拍照流程

```javascript
import {recognizeImage} from './src/services/imageRecognition';
import {getCurrentLocation} from './src/services/location';
import {insertItem} from './src/services/database';
import RNFS from 'react-native-fs';

async function takeAndSavePhoto(photoPath) {
  try {
    // 1. 获取位置
    const location = await getCurrentLocation();
    
    // 2. 识别图片
    const result = await recognizeImage(`file://${photoPath}`);
    
    // 3. 保存图片
    const destPath = `${RNFS.PicturesDirectoryPath}/FinderApp/photo.jpg`;
    await RNFS.copyFile(photoPath, destPath);
    
    // 4. 保存到数据库
    const itemId = await insertItem(
      destPath,
      result.itemName,
      location.latitude,
      location.longitude
    );
    
    console.log('保存成功，ID:', itemId);
  } catch (error) {
    console.error('保存失败:', error);
  }
}
```

### 查找物品并计算导航

```javascript
import {getAllItems} from './src/services/database';
import {getCurrentLocation} from './src/services/location';
import {getNavigationInfo} from './src/utils/navigation';

async function findItem(itemId) {
  try {
    // 1. 获取所有物品
    const items = await getAllItems();
    const item = items.find(i => i.id === itemId);
    
    if (!item) {
      console.log('物品不存在');
      return;
    }
    
    // 2. 获取当前位置
    const currentLocation = await getCurrentLocation();
    
    // 3. 计算导航信息
    const navInfo = getNavigationInfo(
      currentLocation.latitude,
      currentLocation.longitude,
      item.latitude,
      item.longitude
    );
    
    console.log(`物品: ${item.item_name}`);
    console.log(`距离: ${navInfo.formattedDistance}`);
    console.log(`方向: ${navInfo.direction}`);
  } catch (error) {
    console.error('查找失败:', error);
  }
}
```

## 开发说明

### 添加新功能

#### 修改数据库结构
1. 编辑 `src/services/database.js`
2. 修改 `createTable()` 函数中的SQL语句
3. 添加新的CRUD函数

#### 添加新的识别模型
1. 编辑 `src/services/imageRecognition.js`
2. 导入新的ML Kit模型
3. 修改 `recognizeImage()` 函数

#### 自定义导航算法
1. 编辑 `src/utils/navigation.js`
2. 修改 `calculateDistance()` 或 `calculateBearing()` 函数
3. 或添加新的导航算法函数

### 调试

#### 查看日志
```bash
# Android日志
adb logcat | grep ReactNativeJS

# 或使用React Native调试器
# 在应用中摇动设备，选择"Debug"
```

#### 数据库查看
1. 使用adb pull获取数据库文件：
```bash
adb pull /data/data/com.finderapp/databases/FinderApp.db
```

2. 使用SQLite浏览器打开数据库文件：
   - DB Browser for SQLite
   - SQLiteStudio
   - 或任何SQLite客户端工具

#### 常见问题排查

**问题1: 摄像头无法打开**
- 检查AndroidManifest.xml中的权限配置
- 确认设备有摄像头硬件
- 检查是否有其他应用占用摄像头

**问题2: 无法获取位置**
- 确认位置权限已授予
- 检查设备GPS是否开启
- 在真实设备上测试（模拟器可能无法获取GPS）

**问题3: 图像识别失败**
- 确认Google Play Services已安装
- 检查网络连接（某些ML Kit功能需要网络）
- 确认图片路径正确且文件存在

**问题4: 数据库操作失败**
- 检查数据库是否已初始化
- 确认文件路径权限
- 查看日志中的具体错误信息

### 扩展建议

1. **添加图片预览功能**: 在FindScreen中点击图片可查看大图
2. **添加地图显示**: 使用react-native-maps显示物品位置
3. **添加搜索功能**: 按物品名称搜索
4. **添加分类功能**: 为物品添加分类标签
5. **添加分享功能**: 分享物品位置给其他用户
6. **添加云同步**: 将数据同步到云端
7. **添加离线地图**: 使用离线地图包支持无网络导航

## 代码注释说明

所有代码文件都已添加详细的中文注释，包括：

1. **文件头注释**: 说明文件的功能和职责
2. **函数注释**: 使用JSDoc格式，说明参数、返回值和功能
3. **行内注释**: 解释关键代码逻辑
4. **使用示例**: 在注释中提供代码使用示例

### 注释规范

- 使用中文注释，便于理解
- 函数注释包含参数说明、返回值说明、使用示例
- 复杂逻辑添加行内注释说明
- 关键步骤添加流程说明

### 查看注释

所有源代码文件都包含详细注释：
- `src/services/database.js` - 数据库操作注释
- `src/services/location.js` - 定位服务注释
- `src/services/imageRecognition.js` - 图像识别注释
- `src/utils/navigation.js` - 导航工具注释
- `src/components/CameraScreen.js` - 拍照界面注释
- `src/components/FindScreen.js` - 查找界面注释
- `App.tsx` - 应用入口注释

## 技术实现细节

### 权限处理流程

```
应用启动
    ↓
检查权限状态
    ↓
[权限未授予]
    ↓
显示权限请求对话框
    ↓
用户选择
    ├─→ 允许 → 继续功能
    └─→ 拒绝 → 显示提示，功能受限
```

### 数据保存流程

```
用户拍照
    ↓
并行执行
    ├─→ 保存图片到文件系统
    └─→ 保存数据到数据库
    ↓
显示成功提示
```

### 导航计算流程

```
用户选择物品
    ↓
获取当前位置
    ↓
计算距离（Haversine公式）
    ↓
计算方位角
    ↓
转换为方向名称
    ↓
显示导航信息
```

## 性能优化

1. **图片处理**: 使用时间戳避免文件名冲突，不压缩原图保持质量
2. **列表渲染**: FlatList虚拟化，只渲染可见项
3. **定位优化**: 使用缓存位置，减少GPS调用
4. **数据库**: 使用索引优化查询性能

## 安全性考虑

1. **SQL注入防护**: 所有数据库查询使用参数化查询
2. **文件权限**: 图片保存在应用私有目录
3. **权限请求**: 运行时动态请求，不强制要求
4. **错误处理**: 完善的错误捕获和用户提示

## 未来改进方向

1. **性能优化**:
   - 图片压缩和缩略图生成
   - 数据库查询优化
   - 列表虚拟化优化

2. **功能增强**:
   - 地图集成
   - 离线支持
   - 云同步功能
   - 多语言支持

3. **用户体验**:
   - 更好的错误提示
   - 加载动画优化
   - 手势操作支持

## 许可证

MIT License

## 贡献指南

欢迎提交Issue和Pull Request！

### 提交代码前请确保：
1. 代码已添加详细注释
2. 遵循现有代码风格
3. 测试通过
4. 更新相关文档
