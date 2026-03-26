// connection.js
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
    notifyCharacteristic: null // 通知特征值
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    // 初始化页面数据
    this.initPage()
    // 页面初始化时调用tab切换函数，传入0
    this.switchTabContent(0)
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
      notifyCharacteristic: null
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

        // 查找可写和通知特征值
        res.characteristics.forEach(characteristic => {
          // 查找可写特征值（支持WRITE或WRITE_WITHOUT_RESPONSE属性）
          if ((characteristic.properties.write || characteristic.properties.writeNoResponse) && !this.data.writeCharacteristic) {
            this.setData({
              writeCharacteristic: {
                deviceId,
                serviceId,
                characteristicId: characteristic.uuid
              }
            })
          }

          // 查找通知特征值（支持NOTIFY或INDICATE属性）
          if ((characteristic.properties.notify || characteristic.properties.indicate) && !this.data.notifyCharacteristic) {
            this.setData({
              notifyCharacteristic: {
                deviceId,
                serviceId,
                characteristicId: characteristic.uuid
              }
            })

            // 启用通知
            this.enableNotification(characteristic, serviceId)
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
  enableNotification(characteristic, serviceId) {
    wx.notifyBLECharacteristicValueChange({
      deviceId: this.data.selectedBluetoothDevice.deviceId,
      serviceId: serviceId,
      characteristicId: characteristic.uuid,
      state: true,
      success: () => {
        console.log('通知功能已启用:', characteristic.uuid)

        // 监听特征值变化
        wx.onBLECharacteristicValueChange((res) => {
          console.log('特征值变化:', res)
          // 这里可以处理接收到的数据
        })
      },
      fail: (err) => {
        console.error('启用通知功能失败:', err)
      }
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
    console.log(data)
    const buffer = new ArrayBuffer(data.length)
    const dataView = new DataView(buffer)
    for (let i = 0; i < data.length; i++) {
      dataView.setUint8(i, data.charCodeAt(i))
    }

    // 发送数据到蓝牙设备
    this.setData({
      isSending: true
    })

    // 使用获取到的特征值发送数据
    const { deviceId, serviceId, characteristicId } = this.data.writeCharacteristic
    wx.writeBLECharacteristicValue({
      deviceId: deviceId,
      serviceId: serviceId,
      characteristicId: characteristicId,
      value: buffer,
      success: () => {
        console.log('WiFi信息发送成功')
        this.setData({
          isSending: false
        })
        wx.showToast({
          title: '发送成功',
          icon: 'success'
        })
      },
      fail: (err) => {
        console.error('发送WiFi信息失败:', err)
        this.setData({
          isSending: false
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
  }
})

