// 设备页面逻辑
Page({
  /**
   * 页面的初始数据
   */
  data: {
    devices: [
      { id: 1, name: '智能手表', icon: '📱', status: '在线' },
      { id: 2, name: '智能插座', icon: '🔌', status: '离线' },
      { id: 3, name: '智能灯泡', icon: '💡', status: '在线' }
    ]
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {

  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh: function () {
    // 模拟刷新
    setTimeout(() => {
      wx.stopPullDownRefresh()
      wx.showToast({
        title: '刷新成功',
        icon: 'success'
      })
    }, 1000)
  },

  /**
   * 添加设备
   */
  addDevice: function () {
    wx.showToast({
      title: '添加设备功能开发中',
      icon: 'none'
    })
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
  },

  /**
   * 跳转到连接页面
   */
  goToConnection: function () {
    wx.switchTab({
      url: '/pages/connection/connection'
    })
  }
})

