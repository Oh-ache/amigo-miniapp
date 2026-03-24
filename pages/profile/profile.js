// 个人中心页面逻辑
const app = getApp()

Page({
  /**
   * 页面的初始数据
   */
  data: {
    userInfo: {},
    isLoggedIn: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    // 检查用户是否已登录
    const isLoggedIn = wx.getStorageSync('isLoggedIn') || false
    const userInfo = wx.getStorageSync('userInfo') || {}

    this.setData({
      isLoggedIn,
      userInfo
    })
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {
    // 每次页面显示时，检查用户登录状态
    const isLoggedIn = wx.getStorageSync('isLoggedIn') || false
    const userInfo = wx.getStorageSync('userInfo') || {}

    this.setData({
      isLoggedIn,
      userInfo
    })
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
   * 菜单点击事件
   */
  onMenuItemClick: function (e) {
    const item = e.currentTarget.dataset.item

    if (!this.data.isLoggedIn) {
      // 未登录，跳转到登录页面
      wx.navigateTo({
        url: '/pages/login/login'
      })
      return
    }

    // 根据点击的菜单跳转到相应页面
    switch (item) {
      case 'profile':
        this.navigateToProfile()
        break
      case 'security':
        this.navigateToSecurity()
        break
      case 'address':
        this.navigateToAddress()
        break
      case 'notifications':
        this.navigateToNotifications()
        break
      case 'help':
        this.navigateToHelp()
        break
      case 'about':
        this.navigateToAbout()
        break
      default:
        wx.showToast({
          title: '功能开发中',
          icon: 'none'
        })
        break
    }
  },

  /**
   * 跳转到个人信息页面
   */
  navigateToProfile: function () {
    wx.showToast({
      title: '个人信息功能开发中',
      icon: 'none'
    })
  },

  /**
   * 跳转到安全设置页面
   */
  navigateToSecurity: function () {
    wx.showToast({
      title: '安全设置功能开发中',
      icon: 'none'
    })
  },

  /**
   * 跳转到收货地址页面
   */
  navigateToAddress: function () {
    wx.showToast({
      title: '收货地址功能开发中',
      icon: 'none'
    })
  },

  /**
   * 跳转到通知设置页面
   */
  navigateToNotifications: function () {
    wx.showToast({
      title: '通知设置功能开发中',
      icon: 'none'
    })
  },

  /**
   * 跳转到帮助与反馈页面
   */
  navigateToHelp: function () {
    wx.showToast({
      title: '帮助与反馈功能开发中',
      icon: 'none'
    })
  },

  /**
   * 跳转到关于我们页面
   */
  navigateToAbout: function () {
    wx.showToast({
      title: '关于我们功能开发中',
      icon: 'none'
    })
  },

  /**
   * 退出登录
   */
  logout: function () {
    if (!this.data.isLoggedIn) {
      // 未登录，跳转到登录页面
      wx.navigateTo({
        url: '/pages/login/login'
      })
      return
    }

    // 显示确认对话框
    wx.showModal({
      title: '确认退出',
      content: '您确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          // 清除登录状态
          wx.removeStorageSync('isLoggedIn')
          wx.removeStorageSync('userInfo')
          wx.removeStorageSync('token')
          app.clearUserInfo()

          // 更新页面数据
          this.setData({
            isLoggedIn: false,
            userInfo: {}
          })

          // 跳转到登录页面
          wx.navigateTo({
            url: '/pages/login/login'
          })

          wx.showToast({
            title: '已退出登录',
            icon: 'success'
          })
        }
      }
    })
  }
})

