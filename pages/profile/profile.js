// 个人中心页面逻辑
const app = getApp()
const http = require('../../utils/http.js')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    userInfo: {},
    editUserInfo: {},
    isLoggedIn: false,
    showEditModal: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    this.loadUserInfo()
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {
    this.loadUserInfo()
  },

  /**
   * 加载用户信息
   */
  loadUserInfo: function () {
    const isLoggedIn = wx.getStorageSync('isLoggedIn') || false
    const userInfo = wx.getStorageSync('userInfo') || {}

    this.setData({
      isLoggedIn,
      userInfo,
      editUserInfo: {
        username: userInfo.username || '',
        avatar: userInfo.avatar || ''
      }
    })
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh: function () {
    setTimeout(() => {
      wx.stopPullDownRefresh()
      wx.showToast({
        title: '刷新成功',
        icon: 'success'
      })
    }, 1000)
  },

  /**
   * 选择头像
   */
  chooseAvatar: function () {
    if (!this.data.isLoggedIn) {
      wx.navigateTo({
        url: '/pages/login/login'
      })
      return
    }

    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath

        this.uploadAvatarAndSave(tempFilePath)
      }
    })
  },

  /**
   * 上传头像并保存
   */
  uploadAvatarAndSave: function (tempFilePath) {
    console.log('开始上传头像，tempFilePath:', tempFilePath)
    
    wx.showLoading({
      title: '上传中...',
      mask: true
    })

    http.uploadImageToOss(tempFilePath).then(ossUrl => {
      console.log('OSS上传成功，URL:', ossUrl)
      
      this.updateUserInfo({
        user_id: this.data.userInfo.id || this.data.userInfo.user_id || 1,
        username: this.data.editUserInfo.username || this.data.userInfo.username,
        avatar: ossUrl
      })
    }).catch(err => {
      console.error('上传失败:', err)
      wx.hideLoading()
    })
  },

  /**
   * 编辑昵称
   */
  editUsername: function () {
    if (!this.data.isLoggedIn) {
      wx.navigateTo({
        url: '/pages/login/login'
      })
      return
    }

    this.setData({
      showEditModal: true
    })
  },

  /**
   * 隐藏编辑弹窗
   */
  hideEditModal: function () {
    this.setData({
      showEditModal: false,
      'editUserInfo.username': this.data.userInfo.username || ''
    })
  },

  /**
   * 阻止事件冒泡
   */
  stopPropagation: function () {
  },

  /**
   * 昵称输入
   */
  onUsernameInput: function (e) {
    this.setData({
      'editUserInfo.username': e.detail.value
    })
  },

  /**
   * 保存用户信息
   */
  saveUserInfo: function () {
    const editUserInfo = this.data.editUserInfo
    const userInfo = this.data.userInfo

    if (!editUserInfo.username) {
      wx.showToast({
        title: '昵称不能为空',
        icon: 'none'
      })
      return
    }

    this.updateUserInfo({
      user_id: userInfo.id || userInfo.user_id || 1,
      username: editUserInfo.username || userInfo.username
    })
  },

  /**
   * 更新用户信息
   */
  updateUserInfo: function (params) {
    if (!params.username && !params.avatar) {
      wx.showToast({
        title: '昵称和头像不能同时为空',
        icon: 'none'
      })
      return
    }

    wx.showLoading({
      title: '保存中...',
      mask: true
    })

    http.post('/api/user/update', params).then(res => {
      wx.hideLoading()
      
      const newUserInfo = {
        ...this.data.userInfo,
        username: params.username || this.data.userInfo.username,
        avatar: params.avatar || this.data.userInfo.avatar
      }

      this.setData({
        userInfo: newUserInfo,
        editUserInfo: {
          username: params.username || this.data.userInfo.username,
          avatar: params.avatar || this.data.userInfo.avatar
        },
        showEditModal: false
      })

      wx.setStorageSync('userInfo', newUserInfo)
      app.setUserInfo(newUserInfo)

      wx.showToast({
        title: '保存成功',
        icon: 'success'
      })
    }).catch(err => {
      wx.hideLoading()
    })
  },

  /**
   * 菜单点击事件
   */
  onMenuItemClick: function (e) {
    const item = e.currentTarget.dataset.item

    if (!this.data.isLoggedIn) {
      wx.navigateTo({
        url: '/pages/login/login'
      })
      return
    }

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
      wx.navigateTo({
        url: '/pages/login/login'
      })
      return
    }

    wx.showModal({
      title: '确认退出',
      content: '您确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          wx.removeStorageSync('isLoggedIn')
          wx.removeStorageSync('userInfo')
          wx.removeStorageSync('token')
          app.clearUserInfo()

          this.setData({
            isLoggedIn: false,
            userInfo: {},
            editUserInfo: {}
          })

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