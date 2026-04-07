// app.js
App({
  onLaunch() {
    // 展示本地存储能力
    const logs = wx.getStorageSync('logs') || []
    logs.unshift(Date.now())
    wx.setStorageSync('logs', logs)

    // 初始化用户信息和 token
    this.initUserInfo()
  },

  /**
   * 根据编译环境获取基础域名
   * 开发环境: https://dev-api.example.com
   * 测试环境: https://test-api.example.com
   * 生产环境: https://api.example.com
   */
  getBaseUrl() {
    // 获取编译环境信息
    // 在小程序中，可以通过 __wxConfig 变量获取环境信息，但这种方式可能不够稳定
    // 更可靠的方式是在构建时通过环境变量注入

    // 暂时默认返回开发环境域名
    const env = wx.getStorageSync('env') || 'development'

    const baseUrls = {
      // development: 'http://192.168.31.62:9090',
      // testing: 'http://192.168.31.62:9090',
      development: 'https://amigo-api.blestgirl.top',
      testing: 'https://amigo-api.blestgirl.top',
      production: 'https://amigo-api.blestgirl.top'
    }

    return baseUrls[env] || baseUrls.development
  },

  /**
   * 初始化用户信息
   */
  initUserInfo() {
    // 从存储中获取用户信息和 token
    const userInfo = wx.getStorageSync('userInfo')
    const token = wx.getStorageSync('token')

    // 设置到全局属性
    this.userInfo = userInfo
    this.token = token
  },

  /**
   * 设置用户信息
   * @param {Object} userInfo 用户信息
   */
  setUserInfo(userInfo) {
    this.userInfo = userInfo
    wx.setStorageSync('userInfo', userInfo)
  },

  /**
   * 设置 token
   * @param {string} token 访问令牌
   */
  setToken(token) {
    this.token = token
    wx.setStorageSync('token', token)
  },

  /**
   * 清除用户信息和 token
   */
  clearUserInfo() {
    this.userInfo = null
    this.token = ''
    wx.removeStorageSync('userInfo')
    wx.removeStorageSync('token')
    wx.removeStorageSync('isLoggedIn')
  },

  globalData: {
    app_type: "default"
  }
})
