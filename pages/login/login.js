// login.js
// 导入 HTTP 请求模块
const { post } = require('../../utils/http')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    currentTab: 0, // 0:微信登录 1:密码登录
    userInfo: {}, // 用户信息
    hasUserInfo: false, // 是否已获取用户信息
    username: '', // 用户名
    password: '' // 密码
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    // 检查用户是否已登录
    const isLoggedIn = wx.getStorageSync('isLoggedIn') || false
    if (isLoggedIn) {
      // 如果已经登录，直接跳转到连接页面
      wx.switchTab({
        url: '/pages/connection/connection'
      })
    }
  },

  /**
   * 切换登录方式
   */
  switchTab(e) {
    const tab = parseInt(e.currentTarget.dataset.tab)
    this.setData({
      currentTab: tab
    })
  },

  /**
   * 输入框变化
   */
  onInputChange(e) {
    const field = e.currentTarget.dataset.field
    const value = e.detail.value
    this.setData({
      [field]: value
    })
  },

  /**
   * 微信授权登录
   */
  loginWithWechat() {
    wx.showLoading({
      title: '获取用户信息...'
    })

    // 调用微信API获取用户信息
    wx.getUserProfile({
      desc: '用于完善用户资料', // 声明获取用户信息的用途
      success: (res) => {
        console.log('用户信息:', res.userInfo)
        this.setData({
          userInfo: res.userInfo,
          hasUserInfo: true
        })
        // 保存用户信息到本地存储
        wx.setStorageSync('userInfo', res.userInfo)

        // 执行登录逻辑
        this.loginSuccess()
      },
      fail: (err) => {
        console.error('获取用户信息失败:', err)
        wx.hideLoading()
        wx.showToast({
          title: '您拒绝了授权',
          icon: 'none'
        })
      }
    })
  },

  /**
   * 密码登录
   */
  loginWithPassword() {
    const { username, password } = this.data
    
    if (!username || !password) {
      wx.showToast({
        title: '请输入用户名和密码',
        icon: 'none'
      })
      return
    }

    wx.showLoading({
      title: '登录中...'
    })

    // 调用密码登录接口
    post('/api/user/login', {
      username: username,
      password: password
    }).then(res => {
      console.log('密码登录返回结果:', res)
      this.handleLoginSuccess(res)
    }).catch(err => {
      console.error('密码登录失败:', err)
      wx.hideLoading()
      wx.showToast({
        title: '登录失败',
        icon: 'none'
      })
    })
  },

  /**
   * 登录成功处理
   */
  loginSuccess() {
    // 获取用户的code
    wx.login({
      success: (res) => {
        if (res.code) {
          console.log('用户code:', res.code)
          // 调用登录接口
          this.loginToServer(res.code)
        } else {
          console.error('获取用户code失败:', res.errMsg)
          wx.hideLoading()
          wx.showToast({
            title: '登录失败',
            icon: 'none'
          })
        }
      },
      fail: (err) => {
        console.error('wx.login失败:', err)
        wx.hideLoading()
        wx.showToast({
          title: '登录失败',
          icon: 'none'
        })
      }
    })
  },

  /**
   * 调用服务器登录接口
   */
  loginToServer(code) {
    const app = getApp()
    // 调用服务器登录接口
    post('/api/user/third_login', {
      code: code,
      app_type: app.globalData.app_type
    }).then(res => {
      console.log('登录接口返回结果:', res)
      this.handleLoginSuccess(res)
    }).catch(err => {
      console.error('登录接口调用失败:', err)
      wx.hideLoading()
      wx.showToast({
        title: '登录失败',
        icon: 'none'
      })
    })
  },

  /**
   * 处理登录成功
   */
  handleLoginSuccess(res) {
    // 隐藏加载提示
    wx.hideLoading()

    // 保存登录状态
    wx.setStorageSync('isLoggedIn', true)

    // 保存用户信息和token到全局变量和本地存储
    const userInfo = {
      user_id: res.data.user_id,
      mobile: res.data.mobile,
      username: res.data.username,
      avatar: res.data.avatar,
      create_time: res.data.create_time
    }

    const app = getApp()
    app.setUserInfo(userInfo)
    app.setToken(res.data.token)

    // 跳转到连接页面
    wx.switchTab({
      url: '/pages/connection/connection'
    })

    wx.showToast({
      title: '登录成功',
      icon: 'success'
    })
  }
})