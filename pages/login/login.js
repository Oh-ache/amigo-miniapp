// login.js
// 导入 HTTP 请求模块
const { post } = require('../../utils/http')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    userInfo: {}, // 用户信息
    hasUserInfo: false // 是否已获取用户信息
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
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {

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

  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {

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
    post('/api/user/login_miniapp', {
      code: code,
      app_type: app.globalData.app_type
    }).then(res => {
      console.log('登录接口返回结果:', res)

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

      app.setUserInfo(userInfo)
      app.setToken(res.data.token)

      // 跳转到连接页面（默认tab）
      wx.switchTab({
        url: '/pages/connection/connection'
      })

      wx.showToast({
        title: '登录成功',
        icon: 'success'
      })
    }).catch(err => {
      console.error('登录接口调用失败:', err)
      wx.hideLoading()
      wx.showToast({
        title: '登录失败',
        icon: 'none'
      })
    })
  }
})

