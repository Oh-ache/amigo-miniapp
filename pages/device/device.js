// 设备页面逻辑
const http = require('../../utils/http.js')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    devices: []
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    this.loadDeviceList()
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {
    this.loadDeviceList()
  },

  /**
   * 加载设备列表
   */
  loadDeviceList: function () {
    wx.showLoading({
      title: '加载中...',
      mask: true
    })

    http.get('/api/device/list').then(res => {
      wx.hideLoading()
      console.log('设备列表:', res)
      
      // 处理设备数据
      const deviceList = (res.data && res.data.list) || []
      const formattedDevices = deviceList.map(device => {
        return {
          id: device.device_id,
          name: device.name || 'ESP32S3',
          status: device.is_running === 1 ? '在线' : '离线',
          isRunning: device.is_running === 1,
          image: device.bmp_image || '/images/esp32.png',
          macAddress: device.mac_address,
          internalIp: device.internal_ip
        }
      })
      
      this.setData({
        devices: formattedDevices
      })
    }).catch(err => {
      wx.hideLoading()
      console.error('加载设备列表失败:', err)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    })
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh: function () {
    this.loadDeviceList()
    wx.stopPullDownRefresh()
  },

  /**
   * 设备点击事件
   */
  onDeviceClick: function (e) {
    const deviceId = e.currentTarget.dataset.id
    console.log('设备点击:', deviceId)
    wx.navigateTo({
      url: '/pages/device-detail/device-detail?id=' + deviceId
    })
  }
})