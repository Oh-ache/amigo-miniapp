/**
 * HTTP 请求模块
 * 提供通用的 HTTP 请求方法，支持自动域名拼接和环境配置
 */

// 获取小程序实例
const app = getApp()

/**
 * 通用 HTTP 请求方法
 * @param {Object} options 请求选项
 * @param {string} options.url 请求路径（支持相对路径或完整URL）
 * @param {string} options.method 请求方法（GET/POST/PUT/DELETE 等）
 * @param {Object} options.data 请求体数据
 * @param {Object} options.header 请求头
 * @param {boolean} options.showLoading 是否显示加载提示
 * @param {string} options.loadingText 加载提示文字
 * @returns {Promise} 返回 Promise 对象
 */
const request = (options) => {
  // 默认请求选项
  const defaultOptions = {
    method: 'GET',
    data: {},
    header: {
      // 默认添加 Authorization 请求头
      'Authorization': app.token ? `Bearer ${app.token}` : '',
    },
    showLoading: true,
    loadingText: '加载中...',
    ...options
  }

  // 合并用户自定义请求头
  if (options.header) {
    defaultOptions.header = {
      ...defaultOptions.header,
      ...options.header
    }
  }

  // 处理请求路径
  let url = defaultOptions.url

  // 检测请求路径是否包含域名
  if (!isValidUrl(url)) {
    // 如果是相对路径，拼接基础域名
    url = app.getBaseUrl() + url
  }

  // 显示加载提示
  if (defaultOptions.showLoading) {
    wx.showLoading({
      title: defaultOptions.loadingText,
      mask: true
    })
  }

  // 返回 Promise
  return new Promise((resolve, reject) => {
    wx.request({
      url,
      method: defaultOptions.method,
      data: defaultOptions.data,
      header: defaultOptions.header,
      success: (res) => {
        // 隐藏加载提示
        if (defaultOptions.showLoading) {
          wx.hideLoading()
        }

        // 处理响应结果
        if (res.statusCode === 200) {
          // 假设接口返回格式为 { code: 0, data: {}, msg: '' }
          if (res.data.code === 0) {
            resolve(res.data)
          } else {
            // 业务错误
            wx.showToast({
              title: res.data.msg || '请求失败',
              icon: 'none'
            })
            reject(res.data)
          }
        } else {
          // HTTP 错误
          wx.showToast({
            title: `请求失败: ${res.statusCode}`,
            icon: 'none'
          })
          reject(res)
        }
      },
      fail: (err) => {
        // 隐藏加载提示
        if (defaultOptions.showLoading) {
          wx.hideLoading()
        }

        // 网络错误
        wx.showToast({
          title: '网络连接失败',
          icon: 'none'
        })
        reject(err)
      }
    })
  })
}

/**
 * 检测字符串是否为有效的 URL（包含域名）
 * @param {string} str 字符串
 * @returns {boolean} 是否为有效 URL
 */
const isValidUrl = (str) => {
  // 检测字符串是否包含 http:// 或 https://
  return /^https?:\/\//.test(str)
}

/**
 * GET 请求
 * @param {string} url 请求路径
 * @param {Object} params 查询参数
 * @param {Object} options 其他请求选项
 * @returns {Promise} 返回 Promise 对象
 */
const get = (url, params = {}, options = {}) => {
  // 处理查询参数
  let queryString = ''
  if (Object.keys(params).length > 0) {
    queryString = '?' + Object.keys(params)
      .map(key => `${key}=${encodeURIComponent(params[key])}`)
      .join('&')
  }

  return request({
    url: url + queryString,
    method: 'GET',
    ...options
  })
}

/**
 * POST 请求
 * @param {string} url 请求路径
 * @param {Object} data 请求体数据
 * @param {Object} options 其他请求选项
 * @returns {Promise} 返回 Promise 对象
 */
const post = (url, data = {}, options = {}) => {
  return request({
    url,
    method: 'POST',
    data,
    header: {
      'content-type': 'application/json',
      ...options.header
    },
    ...options
  })
}

/**
 * PUT 请求
 * @param {string} url 请求路径
 * @param {Object} data 请求体数据
 * @param {Object} options 其他请求选项
 * @returns {Promise} 返回 Promise 对象
 */
const put = (url, data = {}, options = {}) => {
  return request({
    url,
    method: 'PUT',
    data,
    header: {
      'content-type': 'application/json',
      ...options.header
    },
    ...options
  })
}

/**
 * DELETE 请求
 * @param {string} url 请求路径
 * @param {Object} data 请求体数据
 * @param {Object} options 其他请求选项
 * @returns {Promise} 返回 Promise 对象
 */
const del = (url, data = {}, options = {}) => {
  return request({
    url,
    method: 'DELETE',
    data,
    ...options
  })
}

/**
 * 上传文件请求
 * @param {string} url 请求路径
 * @param {string} filePath 文件路径
 * @param {string} name 文件字段名
 * @param {Object} formData 其他表单数据
 * @param {Object} options 请求选项
 * @returns {Promise} 返回 Promise 对象
 */
const uploadFile = (url, filePath, name, formData = {}, options = {}) => {
  let fullUrl = url

  // 检测请求路径是否包含域名
  if (!isValidUrl(fullUrl)) {
    fullUrl = app.getBaseUrl() + fullUrl
  }

  // 构造请求头
  const header = {
    'Authorization': app.token ? `Bearer ${app.token}` : '',
    ...options.header
  }

  // 显示加载提示
  if (options.showLoading !== false) {
    wx.showLoading({
      title: options.loadingText || '上传中...',
      mask: true
    })
  }

  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: fullUrl,
      filePath,
      name,
      formData,
      header,
      success: (res) => {
        if (options.showLoading !== false) {
          wx.hideLoading()
        }

        // 解析响应数据
        let data
        try {
          data = JSON.parse(res.data)
        } catch (e) {
          data = res.data
        }

        if (res.statusCode === 200 && data.code === 0) {
          resolve(data)
        } else {
          wx.showToast({
            title: data.msg || '上传失败',
            icon: 'none'
          })
          reject(data)
        }
      },
      fail: (err) => {
        if (options.showLoading !== false) {
          wx.hideLoading()
        }

        wx.showToast({
          title: '上传失败',
          icon: 'none'
        })
        reject(err)
      }
    })
  })
}

/**
 * 下载文件请求
 * @param {string} url 文件路径
 * @param {Object} options 请求选项
 * @returns {Promise} 返回 Promise 对象
 */
const downloadFile = (url, options = {}) => {
  let fullUrl = url

  // 检测请求路径是否包含域名
  if (!isValidUrl(fullUrl)) {
    fullUrl = app.getBaseUrl() + fullUrl
  }

  // 构造请求头
  const header = {
    'Authorization': app.token ? `Bearer ${app.token}` : '',
    ...options.header
  }

  // 显示加载提示
  if (options.showLoading !== false) {
    wx.showLoading({
      title: options.loadingText || '下载中...',
      mask: true
    })
  }

  return new Promise((resolve, reject) => {
    wx.downloadFile({
      url: fullUrl,
      header,
      success: (res) => {
        if (options.showLoading !== false) {
          wx.hideLoading()
        }

        if (res.statusCode === 200) {
          resolve(res)
        } else {
          wx.showToast({
            title: '下载失败',
            icon: 'none'
          })
          reject(res)
        }
      },
      fail: (err) => {
        if (options.showLoading !== false) {
          wx.hideLoading()
        }

        wx.showToast({
          title: '下载失败',
          icon: 'none'
        })
        reject(err)
      }
    })
  })
}

// 导出模块
module.exports = {
  request,
  get,
  post,
  put,
  del,
  uploadFile,
  downloadFile
}

