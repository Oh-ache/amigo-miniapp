/**
 * HTTP 请求模块
 * 提供通用的 HTTP 请求方法，支持自动域名拼接和环境配置
 */

/**
 * 处理401未授权
 */
const handleUnauthorized = () => {
  // 清除用户信息
  wx.removeStorageSync('isLoggedIn')
  wx.removeStorageSync('userInfo')
  wx.removeStorageSync('token')
  
  const app = getApp()
  if (app.clearUserInfo) {
    app.clearUserInfo()
  }
  
  // 跳转到登录页
  wx.showToast({
    title: '登录已失效，请重新登录',
    icon: 'none',
    duration: 1500
  })
  
  setTimeout(() => {
    wx.navigateTo({
      url: '/pages/login/login'
    })
  }, 1500)
}

/**
 * 获取小程序实例和token
 * 在函数调用时获取，确保token是最新的
 */
const getRequestContext = () => {
  const app = getApp()
  const token = wx.getStorageSync('token') || app.token
  return { app, token }
}

/**
 * 生成文件名
 * 格式：test/年月日时分秒8位随机字符.png
 */
const generateFileName = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const seconds = String(now.getSeconds()).padStart(2, '0')
  const timestamp = `${year}${month}${day}${hours}${minutes}${seconds}`
  const randomStr = Math.random().toString(36).substring(2, 10)
  return `test/${timestamp}${randomStr}.png`
}

/**
 * 上传文件到OSS
 * @param {string} filePath 本地文件路径
 * @param {Object} options 选项
 * @returns {Promise} 返回Promise，包含上传后的OSS地址
 */
const uploadImageToOss = (filePath, options = {}) => {
  return new Promise((resolve, reject) => {
    const fileName = generateFileName()
    console.log('生成的文件名:', fileName)
    
    // 1. 获取上传凭证
    post('/api/sdk/oss/upload_token', {
      file_name: fileName
    }).then(tokenRes => {
      console.log('获取上传凭证成功:', tokenRes)

      const ossData = tokenRes.data
      console.log('OSS上传凭证:', ossData)

      // 2. 提取预签名URL中的信息
      const signedUrl = ossData.token
      console.log('预签名URL:', signedUrl)
      
      // 解析URL获取host和path
      const protocolEndIndex = signedUrl.indexOf('://')
      const pathStartIndex = signedUrl.indexOf('/', protocolEndIndex + 3)
      const queryStartIndex = signedUrl.indexOf('?')
      
      const host = signedUrl.substring(0, pathStartIndex)
      const key = queryStartIndex > 0 
        ? signedUrl.substring(pathStartIndex + 1, queryStartIndex)
        : signedUrl.substring(pathStartIndex + 1)
      
      console.log('提取的host:', host)
      console.log('提取的key:', key)
      
      // 3. 读取文件为ArrayBuffer
      wx.getFileSystemManager().readFile({
        filePath: filePath,
        success: (readRes) => {
          console.log('文件读取成功')
          
          // 4. 使用wx.request上传到OSS
          wx.request({
            url: signedUrl,
            method: 'PUT',
            header: {
              'Content-Type': 'image/png'
            },
            data: readRes.data,
            success: (uploadRes) => {
              console.log('OSS上传响应:', uploadRes)
              if (uploadRes.statusCode === 200 || uploadRes.statusCode === 204) {
                console.log('OSS上传成功！')
                const ossUrl = `${host}/${key}`
                resolve(ossUrl)
              } else {
                wx.showToast({
                  title: '上传失败',
                  icon: 'none'
                })
                reject(new Error('上传失败'))
              }
            },
            fail: (err) => {
              console.error('OSS上传失败:', err)
              wx.showToast({
                title: '上传失败',
                icon: 'none'
              })
              reject(err)
            }
          })
        },
        fail: (err) => {
          console.error('读取文件失败:', err)
          wx.showToast({
            title: '读取文件失败',
            icon: 'none'
          })
          reject(err)
        }
      })
    }).catch(err => {
      console.error('获取上传凭证失败:', err)
      wx.showToast({
        title: '获取上传凭证失败',
        icon: 'none'
      })
      reject(err)
    })
  })
}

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
  const { app, token } = getRequestContext()
  
  // 默认请求选项
  const defaultOptions = {
    method: 'GET',
    data: {},
    header: {},
    showLoading: true,
    loadingText: '加载中...',
    ...options
  }

  // 合并请求头：先用户自定义，再我们的设置（确保我们的设置优先级更高）
  let finalHeader = {}
  
  // 先添加用户自定义请求头
  if (options.header) {
    finalHeader = { ...options.header }
  }
  
  // 确保content-type存在
  if (!finalHeader['content-type'] && !finalHeader['Content-Type']) {
    finalHeader['content-type'] = 'application/json'
  }
  
  // 添加Authorization请求头（大写，确保与后端一致）
  if (token) {
    finalHeader['Authorization'] = `Bearer ${token}`
  }
  
  defaultOptions.header = finalHeader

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

        // 处理401未授权
        if (res.statusCode === 401) {
          handleUnauthorized()
          reject(res)
          return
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
  // 合并 header，content-type 可以被 request 函数覆盖
  const mergedOptions = {
    ...options,
    header: {
      'content-type': 'application/json',
      ...options.header
    }
  }
  
  return request({
    url,
    method: 'POST',
    data,
    ...mergedOptions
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
  // 合并 header，content-type 可以被 request 函数覆盖
  const mergedOptions = {
    ...options,
    header: {
      'content-type': 'application/json',
      ...options.header
    }
  }
  
  return request({
    url,
    method: 'PUT',
    data,
    ...mergedOptions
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
 * @param {string} url 请求路径（暂不使用，保留兼容）
 * @param {string} filePath 文件路径
 * @param {string} name 文件字段名（暂不使用，保留兼容）
 * @param {Object} formData 其他表单数据（暂不使用，保留兼容）
 * @param {Object} options 请求选项
 * @returns {Promise} 返回 Promise 对象
 */
const uploadFile = async (url, filePath, name, formData = {}, options = {}) => {
  try {
    return await uploadImageToOss(filePath, options)
  } catch (error) {
    throw error
  }
}

/**
 * 下载文件请求
 * @param {string} url 文件路径
 * @param {Object} options 其他请求选项
 * @returns {Promise} 返回 Promise 对象
 */
const downloadFile = (url, options = {}) => {
  const { app, token } = getRequestContext()
  let fullUrl = url

  // 检测请求路径是否包含域名
  if (!isValidUrl(fullUrl)) {
    fullUrl = app.getBaseUrl() + fullUrl
  }

  // 构造请求头
  const header = {
    ...options.header
  }

  // 添加Authorization请求头（大写，确保与后端一致）
  if (token) {
    header['Authorization'] = `Bearer ${token}`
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

        // 处理401未授权
        if (res.statusCode === 401) {
          handleUnauthorized()
          reject(res)
          return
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
  downloadFile,
  uploadImageToOss
}