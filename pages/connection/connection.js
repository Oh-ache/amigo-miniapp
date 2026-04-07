// connection.js
const http = require('../../utils/http.js')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    currentTab: 0, // 0:蓝牙连接 1:WiFi连接
    isScanning: false, // 是否正在扫描蓝牙设备
    bluetoothDevices: [], // 蓝牙设备列表
    selectedBluetoothDevice: null, // 选中的蓝牙设备
    isBluetoothListExpanded: false, // 蓝牙列表是否展开
    wifiSSID: '', // WiFi账号
    wifiPassword: '', // WiFi密码
    isConnected: false, // 是否已连接到蓝牙设备
    isSending: false, // 是否正在发送数据
    isBluetoothAdapterOpen: false, // 蓝牙适配器是否已开启
    services: [], // 蓝牙设备服务列表
    characteristics: {}, // 蓝牙设备特征值列表
    writeCharacteristic: null, // 可写特征值
    notifyCharacteristic: null, // 通知特征值
    isWaitingForIP: false, // 是否正在等待IP信息
    internalIp: null, // 保存解析到的内网IP
    isWaitingForWebServer: false, // 是否正在等待Web服务器启动
    macAddress: null // 保存MAC地址
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    console.log('====== connection 页面加载 ======')
    // 初始化页面数据
    this.initPage()
    // 页面初始化时调用tab切换函数，传入0
    this.switchTabContent(0)
    // 提前设置所有蓝牙相关监听器
    this.setupAllBLEListeners()
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 页面显示时检查蓝牙适配器状态
    this.checkBluetoothAdapter()
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
    // 页面卸载时关闭蓝牙连接
    this.closeBluetoothConnection()
  },

  /**
   * 设置所有蓝牙相关监听器
   */
  setupAllBLEListeners() {
    console.log('====== 设置所有蓝牙监听器 ======')
    
    // 1. 蓝牙特征值变化监听（最重要的）
    console.log('设置 onBLECharacteristicValueChange 监听器')
    wx.onBLECharacteristicValueChange((res) => {
      console.log('========== 收到蓝牙特征值变化 ==========')
      console.log('时间:', new Date().toLocaleTimeString())
      console.log('完整响应:', res)
      console.log('特征值UUID:', res.characteristicId)
      console.log('服务UUID:', res.serviceId)
      console.log('设备ID:', res.deviceId)
      console.log('value数据类型:', typeof res.value)
      console.log('value:', res.value)
      
      // 解析蓝牙返回的数据
      this.parseBluetoothData(res.value)
    })
    
    // 2. 蓝牙连接状态变化监听
    console.log('设置 onBLEConnectionStateChange 监听器')
    wx.onBLEConnectionStateChange((res) => {
      console.log('========== 蓝牙连接状态变化 ==========')
      console.log('连接状态:', res.connected ? '已连接' : '已断开')
      console.log('设备ID:', res.deviceId)
      console.log('完整响应:', res)
    })
    
    // 3. 蓝牙设备发现监听
    console.log('设置 onBluetoothDeviceFound 监听器')
    wx.onBluetoothDeviceFound((res) => {
      console.log('========== 发现蓝牙设备 ==========')
      console.log('设备列表:', res.devices)
    })
    
    // 4. 蓝牙适配器状态变化监听
    console.log('设置 onBluetoothAdapterStateChange 监听器')
    wx.onBluetoothAdapterStateChange((res) => {
      console.log('========== 蓝牙适配器状态变化 ==========')
      console.log('可用:', res.available)
      console.log('正在搜索:', res.discovering)
    })
    
    console.log('====== 所有蓝牙监听器设置完成 ======')
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {
    // 刷新页面数据
    this.initPage()
  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 初始化页面数据
   */
  initPage() {
    this.setData({
      currentTab: 0,
      isScanning: false,
      bluetoothDevices: [],
      selectedBluetoothDevice: null,
      isBluetoothListExpanded: false,
      wifiSSID: '',
      wifiPassword: '',
      isConnected: false,
      isSending: false,
      isBluetoothAdapterOpen: false,
      services: [],
      characteristics: {},
      writeCharacteristic: null,
      notifyCharacteristic: null,
      isWaitingForIP: false,
      internalIp: null,
      isWaitingForWebServer: false,
      macAddress: null
    })
  },

  /**
   * 检查蓝牙适配器状态
   */
  checkBluetoothAdapter() {
    // 检查蓝牙适配器状态
    wx.getBluetoothAdapterState({
      success: (res) => {
        console.log('蓝牙适配器状态:', res)
        this.setData({
          isBluetoothAdapterOpen: res.available
        })
      },
      fail: (err) => {
        console.error('检查蓝牙适配器状态失败:', err)
        this.setData({
          isBluetoothAdapterOpen: false
        })
      }
    })
  },

  /**
   * 打开蓝牙适配器
   */
  openBluetoothAdapter() {
    wx.openBluetoothAdapter({
      success: () => {
        console.log('蓝牙适配器已开启')
        this.setData({
          isBluetoothAdapterOpen: true
        })
        // 蓝牙适配器开启成功后，自动刷新蓝牙列表
        this.refreshBluetoothList()
      },
      fail: (err) => {
        console.error('打开蓝牙适配器失败:', err)
        wx.showToast({
          title: '请开启蓝牙权限',
          icon: 'none'
        })
      }
    })
  },

  /**
   * 切换tab内容的函数
   * @param {number} tab 0:蓝牙连接 1:WiFi连接
   */
  switchTabContent(tab) {
    // 更新当前tab状态
    this.setData({
      currentTab: tab
    })

    // 获取页面元素
    const query = wx.createSelectorQuery()

    // 获取蓝牙和WiFi的tab-item元素（通过data-tab属性）
    const bluetoothTab = query.select('[data-tab="0"]')
    const wifiTab = query.select('[data-tab="1"]')

    // 获取蓝牙和WiFi的连接内容元素
    const bluetoothContent = query.select('#bluetoothContent')
    const wifiContent = query.select('#wifiContent')

    // 执行查询
    query.exec(() => {
      if (tab === 0) {
        // 显示蓝牙连接，隐藏WiFi连接
        // 设置tab-item的active类
        bluetoothTab.evaluate((node) => {
          node.classList.add('active')
        })
        wifiTab.evaluate((node) => {
          node.classList.remove('active')
        })
        // 设置连接内容的display样式
        bluetoothContent.evaluate((node) => {
          node.style.display = 'block'
        })
        wifiContent.evaluate((node) => {
          node.style.display = 'none'
        })
      } else if (tab === 1) {
        // 显示WiFi连接，隐藏蓝牙连接
        // 设置tab-item的active类
        bluetoothTab.evaluate((node) => {
          node.classList.remove('active')
        })
        wifiTab.evaluate((node) => {
          node.classList.add('active')
        })
        // 设置连接内容的display样式
        bluetoothContent.evaluate((node) => {
          node.style.display = 'none'
        })
        wifiContent.evaluate((node) => {
          node.style.display = 'block'
        })
      }
    })

    // 检查蓝牙适配器状态
    if (tab === 0) {
      this.checkBluetoothAdapter()
    }
  },

  /**
   * 切换tab的点击事件处理函数
   */
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.switchTabContent(tab)
  },

  /**
   * 刷新蓝牙设备列表
   */
  refreshBluetoothList() {
    // 检查蓝牙适配器是否已开启
    if (!this.data.isBluetoothAdapterOpen) {
      this.openBluetoothAdapter()
      return
    }

    // 开始扫描蓝牙设备
    this.setData({
      isScanning: true,
      bluetoothDevices: [],
      selectedBluetoothDevice: null,
      isConnected: false,
      isBluetoothListExpanded: false
    })

    // 停止之前的扫描（如果有）
    wx.stopBluetoothDevicesDiscovery()

    // 开始扫描蓝牙设备
    wx.startBluetoothDevicesDiscovery({
      services: [], // 空数组表示扫描所有蓝牙设备
      allowDuplicatesKey: false, // 不允许重复上报同一设备
      success: () => {
        console.log('开始扫描蓝牙设备')

        // 设置定时器，5秒后停止扫描
        setTimeout(() => {
          this.stopBluetoothDiscovery()
        }, 5000)

        // 监听蓝牙设备发现事件
        wx.onBluetoothDeviceFound((res) => {
          console.log('发现蓝牙设备:', res)

          const devices = res.devices.filter(device => {
            // 简化过滤条件，只过滤掉无效设备
            return device && device.deviceId && !this.isDeviceDuplicate(device.deviceId)
          })

          // 添加到设备列表
          if (devices.length > 0) {
            this.setData({
              bluetoothDevices: [...this.data.bluetoothDevices, ...devices]
            })
            console.log('当前设备列表:', this.data.bluetoothDevices)
          }
        })
      },
      fail: (err) => {
        console.error('开始扫描蓝牙设备失败:', err)
        this.setData({
          isScanning: false
        })
        wx.showToast({
          title: '扫描失败',
          icon: 'none'
        })
      }
    })
  },

  /**
   * 停止蓝牙扫描
   */
  stopBluetoothDiscovery() {
    wx.stopBluetoothDevicesDiscovery({
      success: () => {
        console.log('停止扫描蓝牙设备')
        this.setData({
          isScanning: false
        })

        if (this.data.bluetoothDevices.length === 0) {
          wx.showToast({
            title: '未找到蓝牙设备',
            icon: 'none'
          })
        } else {
          console.log('扫描到的设备数量:', this.data.bluetoothDevices.length)
          console.log('设备列表:', this.data.bluetoothDevices)
        }
      },
      fail: (err) => {
        console.error('停止扫描蓝牙设备失败:', err)
        this.setData({
          isScanning: false
        })
      }
    })
  },

  /**
   * 检查设备是否已存在于列表中
   */
  isDeviceDuplicate(deviceId) {
    return this.data.bluetoothDevices.some(device => device.deviceId === deviceId)
  },

  /**
   * 切换蓝牙列表展开/收缩
   */
  toggleBluetoothList() {
    // 如果没有设备列表，不允许展开
    if (this.data.bluetoothDevices.length === 0) {
      wx.showToast({
        title: '暂无蓝牙设备，请先刷新',
        icon: 'none'
      })
      return
    }

    this.setData({
      isBluetoothListExpanded: !this.data.isBluetoothListExpanded
    })
  },

  /**
   * 选择蓝牙设备
   */
  selectBluetoothDevice(e) {
    const device = e.currentTarget.dataset.device
    console.log('选择的蓝牙设备:', device)

    // 检查是否有已连接的蓝牙设备
    if (this.data.isConnected) {
      // 如果已连接的设备就是当前选中的设备，不做任何操作
      if (this.data.selectedBluetoothDevice &&
          this.data.selectedBluetoothDevice.deviceId === device.deviceId) {
        this.setData({
          isBluetoothListExpanded: false
        })
        return
      }

      // 有已连接的设备，先关闭连接
      this.closeBluetoothConnection(() => {
        // 关闭连接后，和选中的蓝牙建立连接
        this.setData({
          selectedBluetoothDevice: device,
          isBluetoothListExpanded: false
        })
        this.connectToBluetoothDevice(device)
      })
    } else {
      // 没有连接，直接和选中的蓝牙建立连接
      this.setData({
        selectedBluetoothDevice: device,
        isBluetoothListExpanded: false
      })
      this.connectToBluetoothDevice(device)
    }
  },

  /**
   * 连接到蓝牙设备
   */
  connectToBluetoothDevice(device) {
    // 停止扫描
    if (this.data.isScanning) {
      this.stopBluetoothDiscovery()
    }

    // 连接到蓝牙设备
    wx.createBLEConnection({
      deviceId: device.deviceId,
      success: () => {
        console.log('成功连接到蓝牙设备')
        this.setData({
          isConnected: true
        })

        // 获取蓝牙设备服务
        this.getBluetoothServices(device.deviceId)
      },
      fail: (err) => {
        console.error('连接蓝牙设备失败:', err)

        // 显示更详细的连接失败信息
        let errorMessage = '连接失败'

        if (err.errCode === 10003) {
          errorMessage = '连接失败：无法连接到设备，请确保设备已开启并在通信范围内'
        } else if (err.errCode === 10012) {
          errorMessage = '连接失败：设备连接超时'
        } else if (err.errCode === 10004) {
          errorMessage = '连接失败：设备不存在'
        }

        wx.showToast({
          title: errorMessage,
          icon: 'none',
          duration: 3000
        })

        // 重置选中状态
        this.setData({
          selectedBluetoothDevice: null
        })
      }
    })
  },

  /**
   * 获取蓝牙设备服务
   */
  getBluetoothServices(deviceId) {
    wx.getBLEDeviceServices({
      deviceId: deviceId,
      success: (res) => {
        console.log('蓝牙设备服务:', res.services)
        this.setData({
          services: res.services
        })

        // 获取每个服务的特征值
        res.services.forEach(service => {
          this.getBluetoothCharacteristics(deviceId, service.uuid)
        })
      },
      fail: (err) => {
        console.error('获取蓝牙设备服务失败:', err)
      }
    })
  },

  /**
   * 获取蓝牙设备特征值
   */
  getBluetoothCharacteristics(deviceId, serviceId) {
    wx.getBLEDeviceCharacteristics({
      deviceId: deviceId,
      serviceId: serviceId,
      success: (res) => {
        console.log('蓝牙设备特征值:', res.characteristics)

        // 更新特征值列表
        const characteristics = { ...this.data.characteristics }
        characteristics[serviceId] = res.characteristics
        this.setData({
          characteristics
        })

        // 查找可写特征值
        let hasWriteCharacteristic = false
        res.characteristics.forEach(characteristic => {
          // 查找可写特征值（支持WRITE或WRITE_WITHOUT_RESPONSE属性）
          if ((characteristic.properties.write || characteristic.properties.writeNoResponse) && !hasWriteCharacteristic) {
            this.setData({
              writeCharacteristic: {
                deviceId,
                serviceId,
                characteristicId: characteristic.uuid
              }
            })
            hasWriteCharacteristic = true
            console.log('找到可写特征值:', characteristic.uuid)
          }

          // 对所有支持通知的特征值都启用通知
          if (characteristic.properties.notify || characteristic.properties.indicate) {
            console.log('发现支持通知的特征值:', characteristic.uuid)
            this.enableNotification(characteristic, serviceId, deviceId)
          }
          
          // 对可读的特征值也启用主动读取
          if (characteristic.properties.read) {
            console.log('发现可读特征值，开始定时读取:', characteristic.uuid)
            this.startReadCharacteristic(characteristic, serviceId, deviceId)
          }
        })
      },
      fail: (err) => {
        console.error('获取蓝牙设备特征值失败:', err)
      }
    })
  },

  /**
   * 启用通知
   */
  enableNotification(characteristic, serviceId, deviceId) {
    console.log('开始启用通知功能，characteristic:', characteristic, 'serviceId:', serviceId, 'deviceId:', deviceId)
    
    wx.notifyBLECharacteristicValueChange({
      deviceId: deviceId,
      serviceId: serviceId,
      characteristicId: characteristic.uuid,
      state: true,
      success: () => {
        console.log('通知功能已成功启用:', characteristic.uuid)
      },
      fail: (err) => {
        console.error('启用通知功能失败:', err)
      }
    })
  },

  /**
   * 开始定时读取特征值
   */
  startReadCharacteristic(characteristic, serviceId, deviceId) {
    console.log('开始定时读取特征值:', characteristic.uuid)
    
    // 保存定时器引用
    if (!this.readTimers) {
      this.readTimers = []
    }
    
    // 每1秒读取一次，持续30秒
    let readCount = 0
    const timer = setInterval(() => {
      if (readCount >= 30) {
        console.log('停止定时读取特征值:', characteristic.uuid)
        clearInterval(timer)
        return
      }
      
      readCount++
      console.log(`读取特征值 ${readCount}/30:`, characteristic.uuid)
      
      wx.readBLECharacteristicValue({
        deviceId: deviceId,
        serviceId: serviceId,
        characteristicId: characteristic.uuid,
        success: (res) => {
          console.log('读取特征值成功:', res)
          if (res.value) {
            this.parseBluetoothData(res.value)
          }
        },
        fail: (err) => {
          console.log('读取特征值失败:', err)
        }
      })
    }, 1000)
    
    this.readTimers.push(timer)
  },

  /**
   * 解析蓝牙返回的数据
   * @param {ArrayBuffer} buffer 蓝牙返回的数据
   */
  parseBluetoothData(buffer) {
    try {
      console.log('开始解析蓝牙数据...')
      console.log('buffer类型:', typeof buffer)
      console.log('buffer:', buffer)
      
      // 将 ArrayBuffer 转换为字符串
      const dataString = this.arrayBufferToString(buffer)
      console.log('转换后的字符串:', dataString)
      console.log('字符串长度:', dataString.length)

      // 只有在没有获取到IP时才解析
      if (!this.data.internalIp) {
        // 尝试多种方式匹配 IP 地址
        let internalIp = null
        
        // 方式1: 匹配 "WiFi连接成功,IP:192.168.31.112"
        const ipMatch1 = dataString.match(/IP:\s*([\d.]+)/)
        if (ipMatch1 && ipMatch1[1]) {
          internalIp = ipMatch1[1]
          console.log('方式1匹配到IP:', internalIp)
        }
        
        // 方式2: 直接匹配 IP 地址格式
        if (!internalIp) {
          const ipMatch2 = dataString.match(/(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})/)
          if (ipMatch2 && ipMatch2[1]) {
            internalIp = ipMatch2[1]
            console.log('方式2匹配到IP:', internalIp)
          }
        }
        
        // 方式3: 检查是否包含 "WiFi连接成功" 关键词
        const hasWifiSuccess = dataString.includes('WiFi连接成功') || 
                               dataString.includes('wifi连接成功') ||
                               dataString.includes('WIFI连接成功')
        
        console.log('是否包含WiFi连接成功:', hasWifiSuccess)
        
        if (internalIp) {
          console.log('解析到的内网IP:', internalIp)
          
          // 获取 MAC 地址（从蓝牙设备信息中）
          const macAddress = (this.data.selectedBluetoothDevice && this.data.selectedBluetoothDevice.deviceId) || 'unknown'
          console.log('MAC地址:', macAddress)
          
          // 保存 IP 和 MAC 地址
          this.setData({
            internalIp: internalIp,
            macAddress: macAddress
          })
          
          // 清除超时定时器
          if (this.timeoutTimer) {
            clearTimeout(this.timeoutTimer)
          }
          
          // 更新loading提示
          wx.showLoading({
            title: '连接设备中...',
            mask: true
          })
          
          // 开始轮询心跳接口
          this.pollHeartbeat()
        } else {
          console.log('未解析到IP地址，数据内容:', dataString)
        }
      }
    } catch (err) {
      console.error('解析蓝牙数据失败:', err)
      console.error('错误堆栈:', err.stack)
    }
  },

  /**
   * 将 ArrayBuffer 转换为字符串
   * @param {ArrayBuffer} buffer 要转换的 ArrayBuffer
   * @returns {string} 转换后的字符串
   */
  arrayBufferToString(buffer) {
    const uint8Array = new Uint8Array(buffer)
    let result = ''
    for (let i = 0; i < uint8Array.length; i++) {
      result += String.fromCharCode(uint8Array[i])
    }
    return result
  },

  /**
   * 处理设备信息，调用内网接口并上传数据
   * @param {string} internalIp 内网 IP
   * @param {string} macAddress MAC 地址
   */
  processDeviceInfo(internalIp, macAddress) {
    const deviceHost = `http://${internalIp}`
    
    // 并行请求 /resource 和 /storage 接口
    Promise.all([
      this.getDeviceResource(deviceHost),
      this.getDeviceStorage(deviceHost)
    ]).then(([resourceData, storageData]) => {
      console.log('获取设备数据成功:', { resourceData, storageData })
      
      // 获取当前用户 ID
      const app = getApp()
      const userInfo = wx.getStorageSync('userInfo') || app.userInfo
      const userId = (userInfo && userInfo.user_id) || 0
      
      // 获取 bmp 图片地址
      let bmpImage = ''
      if (storageData && storageData.image_url) {
        bmpImage = storageData.image_url
        if (bmpImage && !bmpImage.startsWith('http')) {
          bmpImage = deviceHost + bmpImage
        }
      }
      
      // 封装最终数据
      const finalData = {
        name: 'ESP32S3',
        user_id: userId,
        mac_address: macAddress,
        internal_ip: internalIp,
        bmp_image: bmpImage,
        is_running: 1,
        extra_data: JSON.stringify({
          resource: resourceData,
          storage: storageData
        })
      }
      
      console.log('封装的最终数据:', finalData)
      
      // 调用后端接口上传数据
      this.uploadDeviceData(finalData)
    }).catch(err => {
      console.error('获取设备数据失败:', err)
      wx.showToast({
        title: '获取设备信息失败',
        icon: 'none'
      })
    })
  },

  /**
   * 获取设备 /resource 接口数据
   * @param {string} deviceHost 设备主机地址
   * @returns {Promise} 返回 Promise
   */
  getDeviceResource(deviceHost) {
    return new Promise((resolve, reject) => {
      wx.request({
        url: `${deviceHost}/resource`,
        method: 'GET',
        timeout: 10000,
        success: (res) => {
          console.log('获取 /resource 成功:', res.data)
          resolve(res.data)
        },
        fail: (err) => {
          console.error('获取 /resource 失败:', err)
          reject(err)
        }
      })
    })
  },

  /**
   * 获取设备 /storage 接口数据
   * @param {string} deviceHost 设备主机地址
   * @returns {Promise} 返回 Promise
   */
  getDeviceStorage(deviceHost) {
    return new Promise((resolve, reject) => {
      wx.request({
        url: `${deviceHost}/storage`,
        method: 'GET',
        timeout: 10000,
        success: (res) => {
          console.log('获取 /storage 成功:', res.data)
          resolve(res.data)
        },
        fail: (err) => {
          console.error('获取 /storage 失败:', err)
          reject(err)
        }
      })
    })
  },

  /**
   * 上传设备数据到后端
   * @param {Object} data 设备数据
   */
  uploadDeviceData(data) {
    wx.showLoading({
      title: '上传中...',
      mask: true
    })
    
    http.post('/api/device/add', data).then(res => {
      wx.hideLoading()
      console.log('设备数据上传成功:', res)
      wx.showToast({
        title: '配网成功',
        icon: 'success'
      })
      
      // 配网成功后跳转到设备页面
      setTimeout(() => {
        wx.switchTab({
          url: '/pages/device/device'
        })
      }, 1500)
    }).catch(err => {
      wx.hideLoading()
      console.error('设备数据上传失败:', err)
      wx.showToast({
        title: '上传设备信息失败',
        icon: 'none'
      })
    })
  },

  /**
   * 关闭蓝牙连接
   */
  closeBluetoothConnection(callback) {
    if (this.data.selectedBluetoothDevice) {
      wx.closeBLEConnection({
        deviceId: this.data.selectedBluetoothDevice.deviceId,
        success: () => {
          console.log('蓝牙连接已关闭')
          this.setData({
            isConnected: false,
            selectedBluetoothDevice: null,
            services: [],
            characteristics: {},
            writeCharacteristic: null,
            notifyCharacteristic: null
          })
          if (callback) callback()
        },
        fail: (err) => {
          console.error('关闭蓝牙连接失败:', err)
          this.setData({
            isConnected: false,
            selectedBluetoothDevice: null,
            services: [],
            characteristics: {},
            writeCharacteristic: null,
            notifyCharacteristic: null
          })
          if (callback) callback()
        }
      })
    } else {
      if (callback) callback()
    }
  },

  /**
   * 输入框内容变化事件
   */
  onInputChange(e) {
    const field = e.currentTarget.dataset.field
    const value = e.detail.value
    this.setData({
      [field]: value
    })
  },

  /**
   * 发送WiFi信息到蓝牙设备
   */
  sendWiFiInfo() {
    if (!this.data.isConnected) {
      wx.showToast({
        title: '请先连接蓝牙设备',
        icon: 'none'
      })
      return
    }

    if (!this.data.wifiSSID || !this.data.wifiPassword) {
      wx.showToast({
        title: '请输入WiFi账号和密码',
        icon: 'none'
      })
      return
    }

    if (!this.data.writeCharacteristic) {
      wx.showToast({
        title: '未找到可写特征值',
        icon: 'none'
      })
      return
    }

    // 构造发送数据（WiFi账号和密码用逗号分隔）
    const data = `${this.data.wifiSSID},${this.data.wifiPassword}`
    console.log('准备发送的WiFi信息:', data)
    const buffer = new ArrayBuffer(data.length)
    const dataView = new DataView(buffer)
    for (let i = 0; i < data.length; i++) {
      dataView.setUint8(i, data.charCodeAt(i))
    }

    // 发送数据到蓝牙设备
    this.setData({
      isSending: true,
      isWaitingForIP: true
    })

    // 显示等待提示
    wx.showLoading({
      title: '等待设备连接WiFi...',
      mask: true
    })

    // 设置30秒超时
    const timeoutTimer = setTimeout(() => {
      if (this.data.isWaitingForIP) {
        wx.hideLoading()
        this.setData({
          isSending: false,
          isWaitingForIP: false
        })
        wx.showModal({
          title: '提示',
          content: '等待设备响应超时，请检查设备是否正常工作',
          showCancel: false
        })
      }
    }, 30000)

    // 保存定时器引用以便后续清除
    this.timeoutTimer = timeoutTimer

    // 使用获取到的特征值发送数据
    const { deviceId, serviceId, characteristicId } = this.data.writeCharacteristic
    wx.writeBLECharacteristicValue({
      deviceId: deviceId,
      serviceId: serviceId,
      characteristicId: characteristicId,
      value: buffer,
      success: () => {
        console.log('WiFi信息发送成功，等待设备返回IP信息...')
        this.setData({
          isSending: false
        })
        // 不关闭loading，继续等待IP信息
      },
      fail: (err) => {
        console.error('发送WiFi信息失败:', err)
        // 清除超时定时器
        if (this.timeoutTimer) {
          clearTimeout(this.timeoutTimer)
        }
        wx.hideLoading()
        this.setData({
          isSending: false,
          isWaitingForIP: false
        })
        wx.showToast({
          title: '发送失败',
          icon: 'none'
        })
      }
    })
  },

  /**
   * 发送WiFi信息到设备（WiFi连接方式）
   */
  sendWiFiInfoToDevice() {
    this.sendWiFiInfo()
  },

  /**
   * 轮询心跳接口
   */
  pollHeartbeat() {
    const deviceHost = `http://${this.data.internalIp}`
    console.log('开始轮询 heartbeat 接口:', `${deviceHost}/heartbeat`)
    
    const startTime = Date.now()
    const maxWaitTime = 5000 // 最大等待5秒
    const pollInterval = 500 // 每500ms轮询一次
    
    const poll = () => {
      const elapsed = Date.now() - startTime
      if (elapsed >= maxWaitTime) {
        console.error('心跳轮询超时')
        wx.hideLoading()
        wx.showToast({
          title: '连接设备超时',
          icon: 'none'
        })
        return
      }
      
      console.log(`轮询心跳 ${Math.round(elapsed / 1000)}s/${maxWaitTime / 1000}s`)
      
      wx.request({
        url: `${deviceHost}/heartbeat`,
        method: 'GET',
        timeout: 3000,
        success: (res) => {
          console.log('heartbeat 接口返回:', res)
          
          // 检查返回是否为 "ok"
          let isOk = false
          if (res.data === 'ok' || res.data === 'OK') {
            isOk = true
          } else if (typeof res.data === 'string' && res.data.toLowerCase() === 'ok') {
            isOk = true
          }
          
          if (isOk) {
            console.log('heartbeat 检查通过')
            wx.hideLoading()
            
            // 开始调用 /resource 和 /storage 接口
            this.processDeviceInfo(this.data.internalIp, this.data.macAddress)
          } else {
            // 返回但不是ok，继续轮询
            setTimeout(poll, pollInterval)
          }
        },
        fail: (err) => {
          console.log('心跳请求失败，继续轮询:', err)
          // 请求失败，继续轮询
          setTimeout(poll, pollInterval)
        }
      })
    }
    
    // 开始轮询
    poll()
  }
})

