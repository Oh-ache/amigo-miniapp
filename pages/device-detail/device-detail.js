const http = require('../../utils/http.js')

Page({
  data: {
    device_host: 'http://192.168.31.112',
    device_host_display: '192.168.31.112',
    deviceStatus: null,
    resourceData: null,
    storageData: null,
    formattedUptime: '',
    formattedFlashSize: '',
    formattedFlashSpeed: '',
    formattedMemory: {
      heap: {},
      psram: {}
    },
    showImageModal: false,
    currentImageUrl: '',
    tapTimer: null,
    tapCount: 0,
    showWifiModal: false,
    wifiSsid: '',
    wifiPassword: '',
    showIpModal: false,
    newDeviceHost: '',
    showEPaperModal: false,
    epaperBmpUrl: '',
    epaperOriginalUrl: ''
  },
  
  onLoad(options) {
    const device_host = this.data.device_host
    const device_host_display = device_host.replace(/^https?:\/\//, '')
    this.setData({
      device_host_display: device_host_display
    })
    
    // 先进行heartbeat验证
    this.checkConnectionAndLoadData()
  },

  checkConnectionAndLoadData() {
    wx.showLoading({
      title: '连接中...'
    })
    
    const heartbeatUrl = this.data.device_host + '/heartbeat'
    
    wx.request({
      url: heartbeatUrl,
      method: 'GET',
      timeout: 5000,
      success: (res) => {
        wx.hideLoading()
        
        if (res.data === 'ok' || res.data === '"ok"' || res.data.toString().includes('ok')) {
          // 连接成功，加载页面数据
          this.getDeviceStatus()
          this.getResourceData()
          this.getStorageData()
        } else {
          wx.showModal({
            title: '连接失败',
            content: '设备连接异常，请检查网络或IP地址',
            showCancel: false,
            confirmText: '知道了'
          })
        }
      },
      fail: (err) => {
        wx.hideLoading()
        console.error('心跳验证失败:', err)
        wx.showModal({
          title: '连接失败',
          content: '设备连接异常，请检查网络或IP地址',
          showCancel: false,
          confirmText: '知道了'
        })
      }
    })
  },

  formatUptime(seconds) {
    if (typeof seconds !== 'number' || isNaN(seconds)) return '0秒'
    const minute = 60
    const hour = 60 * minute
    const day = 24 * hour
    const month = 30 * day
    const year = 365 * day
    
    if (seconds < minute) {
      return seconds + '秒'
    } else if (seconds < hour) {
      const mins = Math.floor(seconds / minute)
      const secs = seconds % minute
      return mins + '分' + secs + '秒'
    } else if (seconds < day) {
      const hours = Math.floor(seconds / hour)
      const mins = Math.floor((seconds % hour) / minute)
      return hours + '时' + mins + '分'
    } else if (seconds < month) {
      const days = Math.floor(seconds / day)
      const hours = Math.floor((seconds % day) / hour)
      return days + '天' + hours + '时'
    } else if (seconds < year) {
      const months = Math.floor(seconds / month)
      const days = Math.floor((seconds % month) / day)
      return months + '月' + days + '天'
    } else {
      const years = Math.floor(seconds / year)
      const months = Math.floor((seconds % year) / month)
      return years + '年' + months + '月'
    }
  },

  formatBytes(bytes) {
    const MB = bytes / (1024 * 1024)
    return MB.toFixed(2) + ' MB'
  },

  getDeviceStatus() {
    const url = this.data.device_host + '/status'
    wx.request({
      url: url,
      method: 'GET',
      success: (res) => {
        console.log('设备状态:', res.data)
        const formattedUptime = this.formatUptime(res.data.uptime)
        this.setData({
          deviceStatus: {
            ble: res.data.ble || {},
            wifi: res.data.wifi || {},
            web_server: res.data.web_server || {},
            e_paper: res.data.e_paper || {},
            uptime: res.data.uptime || 0,
            chip_temperature: res.data.chip_temperature || 0,
            restart_count: res.data.restart_count || 0
          },
          formattedUptime: formattedUptime
        })
      },
      fail: (err) => {
        console.error('获取设备状态失败:', err)
        wx.showToast({
          title: '获取设备状态失败',
          icon: 'none'
        })
      }
    })
  },

  getResourceData() {
    const url = this.data.device_host + '/resource'
    wx.request({
      url: url,
      method: 'GET',
      success: (res) => {
        console.log('资源数据:', res.data)
        const formattedFlashSize = this.formatBytes(res.data.flash.size)
        const formattedFlashSpeed = (res.data.flash.speed / 1000000).toFixed(2) + ' MHz'
        const formattedMemory = {
          heap: {
            total: this.formatBytes(res.data.memory.heap.total),
            used: this.formatBytes(res.data.memory.heap.used),
            free: this.formatBytes(res.data.memory.heap.free),
            usage: res.data.memory.heap.usage
          },
          psram: {
            total: this.formatBytes(res.data.memory.psram.total),
            used: this.formatBytes(res.data.memory.psram.used),
            free: this.formatBytes(res.data.memory.psram.free),
            usage: res.data.memory.psram.usage
          }
        }
        this.setData({
          resourceData: res.data,
          formattedFlashSize: formattedFlashSize,
          formattedFlashSpeed: formattedFlashSpeed,
          formattedMemory: formattedMemory
        })
      },
      fail: (err) => {
        console.error('获取资源数据失败:', err)
        wx.showToast({
          title: '获取资源数据失败',
          icon: 'none'
        })
      }
    })
  },

  getStorageData() {
    const url = this.data.device_host + '/storage'
    wx.request({
      url: url,
      method: 'GET',
      success: (res) => {
        console.log('存储数据:', res.data)
        this.setData({
          storageData: res.data
        })
      },
      fail: (err) => {
        console.error('获取存储数据失败:', err)
        wx.showToast({
          title: '获取存储数据失败',
          icon: 'none'
        })
      }
    })
  },
  
  onReady() {
    
  },
  
  onShow() {
    
  },
  
  onHide() {
    
  },
  
  onUnload() {
    
  },

  toggleBluetooth() {
    const isRunning = this.data.deviceStatus.ble.running
    const url = this.data.device_host + (isRunning ? '/ble/stop' : '/ble/start')
    
    wx.showLoading({
      title: isRunning ? '关闭中...' : '开启中...'
    })
    
    wx.request({
      url: url,
      method: 'GET',
      success: (res) => {
        wx.hideLoading()
        wx.showToast({
          title: isRunning ? '已关闭蓝牙' : '已开启蓝牙',
          icon: 'success'
        })
        setTimeout(() => {
          this.getDeviceStatus()
        }, 500)
      },
      fail: (err) => {
        wx.hideLoading()
        console.error('操作蓝牙失败:', err)
        wx.showToast({
          title: '操作失败',
          icon: 'none'
        })
      }
    })
  },

  showEPaperImage() {
    let tapCount = this.data.tapCount + 1
    this.setData({
      tapCount: tapCount
    })

    // 清除之前的定时器
    if (this.data.tapTimer) {
      clearTimeout(this.data.tapTimer)
    }

    if (tapCount === 1) {
      // 第一次点击，设置定时器等待双击
      const timer = setTimeout(() => {
        // 单击处理：展示图片
        this.handleSingleTap()
        this.setData({
          tapCount: 0,
          tapTimer: null
        })
      }, 300) // 300ms内判断是否双击
      this.setData({
        tapTimer: timer
      })
    } else if (tapCount === 2) {
      // 第二次点击，处理双击
      this.handleDoubleTap()
      this.setData({
        tapCount: 0,
        tapTimer: null
      })
    }
  },

  handleSingleTap() {
    let imageUrl = this.data.storageData?.image_url
    if (!imageUrl) {
      wx.showToast({
        title: '暂无图片',
        icon: 'none'
      })
      return
    }
    
    // 如果是相对路径，拼接完整URL
    if (imageUrl && !imageUrl.startsWith('http')) {
      imageUrl = this.data.device_host + imageUrl
    }
    
    console.log('图片URL:', imageUrl)
    
    wx.previewImage({
      urls: [imageUrl],
      current: imageUrl
    })
  },

  handleDoubleTap() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath
        // 检查文件扩展名是否为PNG
        const ext = tempFilePath.split('.').pop().toLowerCase()
        if (ext !== 'png') {
          wx.showToast({
            title: '请选择PNG图片',
            icon: 'none'
          })
          return
        }
        this.uploadImageToOssAndProcess(tempFilePath)
      },
      fail: (err) => {
        console.log('选择图片取消或失败', err)
      }
    })
  },

  uploadImageToOssAndProcess(filePath) {
    wx.showLoading({
      title: '上传中...',
      mask: true
    })

    http.uploadImageToOss(filePath).then(ossUrl => {
      console.log('OSS上传成功，URL:', ossUrl)
      this.setData({
        epaperOriginalUrl: ossUrl
      })
      this.convertPngToElnk(ossUrl)
    }).catch(err => {
      console.error('上传失败:', err)
      wx.hideLoading()
    })
  },

  convertPngToElnk(pngUrl) {
    wx.showLoading({
      title: '转换中...',
      mask: true
    })

    http.post('/api/sdk/convert/png_to_elnk', {
      url: pngUrl
    }).then(res => {
      wx.hideLoading()
      if (res.code === 0 && res.data && res.data.url) {
        this.setData({
          epaperBmpUrl: res.data.url,
          showEPaperModal: true
        })
      } else {
        wx.showToast({
          title: '转换失败',
          icon: 'none'
        })
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('转换失败:', err)
    })
  },

  previewEPaper() {
    if (this.data.epaperBmpUrl) {
      wx.previewImage({
        urls: [this.data.epaperBmpUrl],
        current: this.data.epaperBmpUrl
      })
    }
  },

  syncEPaper() {
    wx.showLoading({
      title: '同步中...',
      mask: true
    })

    const url = this.data.device_host + '/display-image'
    wx.request({
      url: url,
      method: 'POST',
      data: {
        url: this.data.epaperBmpUrl
      },
      header: {
        'content-type': 'application/json'
      },
      success: (res) => {
        wx.hideLoading()
        this.setData({
          showEPaperModal: false
        })
        wx.showToast({
          title: '同步成功',
          icon: 'success'
        })
        // 刷新storage数据
        setTimeout(() => {
          this.getStorageData()
        }, 1000)
      },
      fail: (err) => {
        wx.hideLoading()
        console.error('同步失败:', err)
        wx.showToast({
          title: '同步失败',
          icon: 'none'
        })
      }
    })
  },

  closeEPaperModal() {
    this.setData({
      showEPaperModal: false
    })
  },

  closeImageModal() {
    this.setData({
      showImageModal: false
    })
  },

  stopPropagation() {
    // 阻止事件冒泡
  },

  showHint() {
    wx.showModal({
      title: '操作提示',
      content: '• 点击蓝牙可开启/关闭蓝牙\n• 单击墨水屏查看当前图片\n• 双击墨水屏可上传新图片',
      showCancel: false,
      confirmText: '知道了'
    })
  },

  showNetworkHint() {
    wx.showModal({
      title: '联网信息',
      content: '内网IP：设备在局域网中的地址\nWiFi名称：当前连接的WiFi网络',
      showCancel: false,
      confirmText: '知道了'
    })
  },

  showWifiEditHint() {
    this.setData({
      showWifiModal: true,
      wifiSsid: this.data.storageData?.wifi?.ssid || '',
      wifiPassword: ''
    })
  },

  onWifiSsidInput(e) {
    this.setData({
      wifiSsid: e.detail.value
    })
  },

  onWifiPasswordInput(e) {
    this.setData({
      wifiPassword: e.detail.value
    })
  },

  closeWifiModal() {
    this.setData({
      showWifiModal: false
    })
  },

  confirmWifi() {
    const { wifiSsid, wifiPassword } = this.data
    
    if (!wifiSsid) {
      wx.showToast({
        title: '请输入WiFi名称',
        icon: 'none'
      })
      return
    }

    wx.showLoading({
      title: '配置中...'
    })

    const url = this.data.device_host + '/update_wifi'
    const credentials = `${wifiSsid},${wifiPassword}`
    
    wx.request({
      url: url,
      method: 'GET',
      data: {
        credentials: credentials
      },
      success: (res) => {
        wx.hideLoading()
        this.closeWifiModal()
        wx.showModal({
          title: '配置成功',
          content: '请重新连接设备',
          showCancel: false,
          confirmText: '知道了'
        })
      },
      fail: (err) => {
        wx.hideLoading()
        console.error('WiFi配置失败:', err)
        wx.showToast({
          title: '配置失败',
          icon: 'none'
        })
      }
    })
  },

  showDeviceHint() {
    wx.showModal({
      title: '设备信息',
      content: '运行时间：设备连续运行的时间\n芯片温度：当前芯片工作温度\n重启次数：设备累计重启次数（点击可重启设备）',
      showCancel: false,
      confirmText: '知道了'
    })
  },

  showRebootConfirm() {
    wx.showModal({
      title: '重启设备',
      content: '确定要重启设备吗？',
      confirmText: '确定',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          this.rebootDevice()
        }
      }
    })
  },

  rebootDevice() {
    wx.showLoading({
      title: '重启中...'
    })

    const url = this.data.device_host + '/reboot'
    wx.request({
      url: url,
      method: 'GET',
      success: (res) => {
        wx.hideLoading()
        wx.showModal({
          title: '重启成功',
          content: '设备正在重启，请稍后重新连接',
          showCancel: false,
          confirmText: '知道了'
        })
      },
      fail: (err) => {
        wx.hideLoading()
        console.error('重启失败:', err)
        wx.showModal({
          title: '重启成功',
          content: '设备正在重启，请稍后重新连接',
          showCancel: false,
          confirmText: '知道了'
        })
      }
    })
  },

  showIpEditHint() {
    this.setData({
      showIpModal: true,
      newDeviceHost: this.data.device_host_display
    })
  },

  onIpInput(e) {
    this.setData({
      newDeviceHost: e.detail.value
    })
  },

  closeIpModal() {
    this.setData({
      showIpModal: false
    })
  },

  confirmIp() {
    let newHost = this.data.newDeviceHost.trim()
    
    if (!newHost) {
      wx.showToast({
        title: '请输入IP地址',
        icon: 'none'
      })
      return
    }

    // 如果没有协议前缀，添加http://
    if (!newHost.startsWith('http://') && !newHost.startsWith('https://')) {
      newHost = 'http://' + newHost
    }

    wx.showLoading({
      title: '验证中...'
    })

    const heartbeatUrl = newHost + '/heartbeat'
    
    wx.request({
      url: heartbeatUrl,
      method: 'GET',
      timeout: 5000,
      success: (res) => {
        wx.hideLoading()
        
        if (res.data === 'ok' || res.data === '"ok"' || res.data.toString().includes('ok')) {
          // 验证成功，更新device_host和device_host_display
          const newHostDisplay = newHost.replace(/^https?:\/\//, '')
          this.setData({
            device_host: newHost,
            device_host_display: newHostDisplay,
            showIpModal: false
          })
          
          wx.showToast({
            title: '修改成功',
            icon: 'success'
          })
          
          // 刷新页面数据
          setTimeout(() => {
            this.getDeviceStatus()
            this.getResourceData()
            this.getStorageData()
          }, 500)
        } else {
          wx.showToast({
            title: '验证失败',
            icon: 'none'
          })
        }
      },
      fail: (err) => {
        wx.hideLoading()
        console.error('心跳验证失败:', err)
        wx.showToast({
          title: '无法连接设备',
          icon: 'none'
        })
      }
    })
  }
})
