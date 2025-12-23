/**
 * Finder App - Android物品查找应用
 * 功能：拍照识别物品、记录位置、导航查找
 */

import React, {useEffect, useState} from 'react';
import {StatusBar, StyleSheet, useColorScheme, View, ActivityIndicator, Text} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import CameraScreen from './src/components/CameraScreen';
import FindScreen from './src/components/FindScreen';
import {initDatabase} from './src/services/database';

const Tab = createBottomTabNavigator();

function App() {
  const isDarkMode = useColorScheme() === 'dark';
  const [dbInitialized, setDbInitialized] = useState(false);
  const [dbError, setDbError] = useState(null);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      await initDatabase();
      setDbInitialized(true);
      console.log('应用初始化完成');
    } catch (error) {
      console.error('数据库初始化失败:', error);
      setDbError(error.message);
    }
  };

  if (dbError) {
    return (
      <SafeAreaProvider>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>初始化失败</Text>
          <Text style={styles.errorMessage}>{dbError}</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  if (!dbInitialized) {
    return (
      <SafeAreaProvider>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>正在初始化...</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
        <Tab.Navigator
          screenOptions={{
            tabBarActiveTintColor: '#007AFF',
            tabBarInactiveTintColor: '#999',
            headerStyle: {
              backgroundColor: '#fff',
            },
            headerTintColor: '#000',
            headerTitleStyle: {
              fontWeight: 'bold',
            },
          }}>
          <Tab.Screen
            name="Camera"
            component={CameraTab}
            options={{
              title: '拍照',
              tabBarLabel: '拍照',
            }}
          />
          <Tab.Screen
            name="Find"
            component={FindScreen}
            options={{
              title: '查找',
              tabBarLabel: '查找',
            }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

// 包装CameraScreen以处理导航
function CameraTab({navigation}) {
  const handleSaveComplete = () => {
    // 保存完成后切换到查找标签
    navigation.navigate('Find');
  };

  return <CameraScreen onSaveComplete={handleSaveComplete} />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
  },
  errorText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ff3b30',
    marginBottom: 10,
  },
  errorMessage: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
});

export default App;
