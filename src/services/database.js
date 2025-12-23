/**
 * 数据库服务模块
 * 
 * 负责SQLite数据库的初始化、表创建和数据CRUD操作
 * 使用react-native-sqlite-storage库进行数据库操作
 */

import SQLite from 'react-native-sqlite-storage';

// 启用SQLite调试模式，方便开发时查看SQL执行日志
SQLite.DEBUG(true);
// 启用Promise模式，使数据库操作支持async/await语法
SQLite.enablePromise(true);

// 数据库配置常量
const DATABASE_NAME = 'FinderApp.db'; // 数据库文件名
const DATABASE_VERSION = '1.0'; // 数据库版本号
const DATABASE_DISPLAY_NAME = 'Finder App Database'; // 数据库显示名称
const DATABASE_SIZE = 200000; // 数据库大小限制（200KB）

// 全局数据库实例变量，用于存储打开的数据库连接
let db = null;

/**
 * 初始化数据库
 * 
 * 功能：
 * 1. 打开或创建SQLite数据库文件
 * 2. 创建items表（如果不存在）
 * 
 * @returns {Promise<Object>} 返回数据库实例的Promise
 * @throws {Error} 如果数据库打开或表创建失败，会抛出错误
 */
export const initDatabase = () => {
  return new Promise((resolve, reject) => {
    SQLite.openDatabase(
      {
        name: DATABASE_NAME,
        location: 'default',
      },
      (database) => {
        db = database;
        createTable()
          .then(() => {
            console.log('Database initialized successfully');
            resolve(database);
          })
          .catch((error) => {
            console.error('Error creating table:', error);
            reject(error);
          });
      },
      (error) => {
        console.error('Error opening database:', error);
        reject(error);
      }
    );
  });
};

/**
 * 创建数据库表
 * 
 * 功能：创建items表用于存储物品信息
 * 
 * 表结构说明：
 * - id: 主键，自增整数，唯一标识每个物品记录
 * - image_path: 图片文件路径，文本类型，不能为空
 * - item_name: 物品名称（由ML Kit识别），文本类型，不能为空
 * - latitude: 纬度坐标，实数类型，不能为空
 * - longitude: 经度坐标，实数类型，不能为空
 * - created_at: 创建时间，ISO格式的文本字符串，不能为空
 * 
 * @returns {Promise<Object>} 返回执行结果的Promise
 * @throws {Error} 如果表创建失败，会抛出错误
 */
const createTable = () => {
  return new Promise((resolve, reject) => {
    // SQL语句：如果表不存在则创建，使用IF NOT EXISTS避免重复创建错误
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        image_path TEXT NOT NULL,
        item_name TEXT NOT NULL,
        latitude REAL NOT NULL,
        longitude REAL NOT NULL,
        created_at TEXT NOT NULL
      );
    `;

    db.executeSql(
      createTableQuery,
      [],
      (result) => {
        console.log('Table created successfully');
        resolve(result);
      },
      (error) => {
        console.error('Error creating table:', error);
        reject(error);
      }
    );
  });
};

/**
 * 插入新物品记录到数据库
 * 
 * 功能：将拍摄的物品信息保存到数据库
 * 
 * @param {string} imagePath - 图片文件的完整路径
 * @param {string} itemName - 物品名称（由图像识别API返回）
 * @param {number} latitude - 纬度坐标
 * @param {number} longitude - 经度坐标
 * @returns {Promise<number>} 返回新插入记录的ID
 * @throws {Error} 如果插入失败，会抛出错误
 * 
 * 使用示例：
 * const itemId = await insertItem('/path/to/image.jpg', '手机', 39.9042, 116.4074);
 */
export const insertItem = (imagePath, itemName, latitude, longitude) => {
  return new Promise((resolve, reject) => {
    // 生成ISO格式的时间戳字符串，用于记录创建时间
    const createdAt = new Date().toISOString();
    // 使用参数化查询（?占位符）防止SQL注入攻击
    const insertQuery = `
      INSERT INTO items (image_path, item_name, latitude, longitude, created_at)
      VALUES (?, ?, ?, ?, ?)
    `;

    db.executeSql(
      insertQuery,
      [imagePath, itemName, latitude, longitude, createdAt],
      (result) => {
        console.log('Item inserted successfully');
        resolve(result.insertId);
      },
      (error) => {
        console.error('Error inserting item:', error);
        reject(error);
      }
    );
  });
};

/**
 * 获取所有物品记录
 * 
 * 功能：从数据库查询所有已保存的物品，按创建时间倒序排列（最新的在前）
 * 
 * @returns {Promise<Array>} 返回物品对象数组的Promise
 * 每个物品对象包含：id, image_path, item_name, latitude, longitude, created_at
 * @throws {Error} 如果查询失败，会抛出错误
 * 
 * 使用示例：
 * const items = await getAllItems();
 * items.forEach(item => console.log(item.item_name));
 */
export const getAllItems = () => {
  return new Promise((resolve, reject) => {
    // ORDER BY created_at DESC：按创建时间降序排列，最新添加的在最前面
    const selectQuery = 'SELECT * FROM items ORDER BY created_at DESC';

    db.executeSql(
      selectQuery,
      [],
      (result) => {
        const items = [];
        const rows = result.rows;
        for (let i = 0; i < rows.length; i++) {
          items.push(rows.item(i));
        }
        console.log('Items retrieved:', items.length);
        resolve(items);
      },
      (error) => {
        console.error('Error retrieving items:', error);
        reject(error);
      }
    );
  });
};

/**
 * 根据ID获取单个物品记录
 * 
 * 功能：通过物品ID查询数据库，获取指定物品的详细信息
 * 
 * @param {number} id - 物品的唯一标识ID
 * @returns {Promise<Object|null>} 返回物品对象，如果不存在则返回null
 * @throws {Error} 如果查询失败，会抛出错误
 * 
 * 使用示例：
 * const item = await getItemById(1);
 * if (item) console.log(item.item_name);
 */
export const getItemById = (id) => {
  return new Promise((resolve, reject) => {
    // WHERE id = ?：使用参数化查询，根据ID精确匹配
    const selectQuery = 'SELECT * FROM items WHERE id = ?';

    db.executeSql(
      selectQuery,
      [id],
      (result) => {
        if (result.rows.length > 0) {
          resolve(result.rows.item(0));
        } else {
          resolve(null);
        }
      },
      (error) => {
        console.error('Error retrieving item:', error);
        reject(error);
      }
    );
  });
};

/**
 * 删除物品记录
 * 
 * 功能：从数据库中删除指定ID的物品记录
 * 
 * 注意：此操作只删除数据库记录，不会删除对应的图片文件
 * 如需同时删除图片文件，需要在调用此函数前手动删除
 * 
 * @param {number} id - 要删除的物品ID
 * @returns {Promise<Object>} 返回删除操作结果的Promise
 * @throws {Error} 如果删除失败，会抛出错误
 * 
 * 使用示例：
 * await deleteItem(1); // 删除ID为1的物品
 */
export const deleteItem = (id) => {
  return new Promise((resolve, reject) => {
    // DELETE FROM ... WHERE id = ?：删除指定ID的记录
    const deleteQuery = 'DELETE FROM items WHERE id = ?';

    db.executeSql(
      deleteQuery,
      [id],
      (result) => {
        console.log('Item deleted successfully');
        resolve(result);
      },
      (error) => {
        console.error('Error deleting item:', error);
        reject(error);
      }
    );
  });
};

/**
 * 关闭数据库连接
 * 
 * 功能：安全地关闭数据库连接，释放资源
 * 
 * 注意：在React Native应用中，通常不需要手动关闭数据库
 * 应用关闭时数据库会自动关闭。此函数主要用于特殊场景
 * 
 * @returns {Promise<void>} 返回关闭操作的Promise
 * @throws {Error} 如果关闭失败，会抛出错误
 */
export const closeDatabase = () => {
  return new Promise((resolve, reject) => {
    // 检查数据库是否已打开，避免重复关闭
    if (db) {
      db.close(
        () => {
          console.log('Database closed');
          db = null;
          resolve();
        },
        (error) => {
          console.error('Error closing database:', error);
          reject(error);
        }
      );
    } else {
      resolve();
    }
  });
};

