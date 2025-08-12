// 简单的请求封装（支持微信小程序环境）
// 中文注释：统一处理基础地址、错误提示和 JSON 请求

const FORUM_BASE_URL = 'http://127.0.0.1:8000/api/v1/ForumManager'
const USER_BASE_URL = 'http://127.0.0.1:8000/api/v1'

// 封装论坛请求方法
export function request(path, data = {}, method = 'POST', extraOptions = {}) {
  console.log(`🚀 发送请求到: ${FORUM_BASE_URL}${path}`)
  console.log(`📦 请求数据:`, data)
  console.log(`🔍 数据类型检查:`, {
    user_id: { value: data.user_id, type: typeof data.user_id },
    page: { value: data.page, type: typeof data.page },
    page_size: { value: data.page_size, type: typeof data.page_size },
    sort_type: { value: data.sort_type, type: typeof data.sort_type }
  })
  
  return new Promise((resolve, reject) => {
    uni.request({
      url: `${FORUM_BASE_URL}${path}`,
      method,
      data,
      header: { 'Content-Type': 'application/json', ...(extraOptions.header || {}) },
      timeout: extraOptions.timeout || 10000,
      success: (res) => {
        console.log(`📥 响应状态: ${res.statusCode}`)
        console.log(`📥 响应数据:`, res.data)
        
        // 中文注释：HTTP 200 也可能是业务失败，这里直接返回data给调用方判断
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data)
        } else {
          console.error(`❌ HTTP ${res.statusCode} 错误:`, res.data)
          uni.showToast({ title: '网络错误', icon: 'none' })
          reject(new Error(`HTTP ${res.statusCode}`))
        }
      },
      fail: (err) => {
        console.error(`❌ 请求失败:`, err)
        uni.showToast({ title: '请求失败，请检查网络', icon: 'none' })
        reject(err)
      }
    })
  })
}

// 论坛相关接口
export const ForumAPI = {
  // 获取帖子列表
  getPostsList(payload) {
    return request('/get_posts_list', payload)
  },
  // 搜索帖子
  searchPosts(payload) {
    return request('/search_posts', payload)
  },
  // 创建帖子
  createPost(payload) {
    return request('/create_post', payload)
  },
  // 点赞/取消点赞帖子
  togglePostLike(payload) {
    return request('/toggle_post_like', payload)
  },
  // 帖子详情
  getPostDetail(payload) {
    return request('/get_post_detail', payload)
  },
  // 发布评论
  createComment(payload) {
    return request('/create_comment', payload)
  },
  // 获取帖子评论
  getPostComments(payload) {
    return request('/get_post_comments', payload)
  },
  // 评论点赞/取消点赞
  toggleCommentLike(payload) {
    return request('/toggle_comment_like', payload)
  }
}

// 用户管理相关接口（与后端 UserManagement 对接）
// 中文注释：严格使用 openid 字符串作为 user_id
function requestUser(path, data = {}, method = 'POST', extraOptions = {}) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: `${USER_BASE_URL}${path}`,
      method,
      data,
      header: { 'Content-Type': 'application/json', ...(extraOptions.header || {}) },
      timeout: extraOptions.timeout || 10000,
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data)
        } else {
          reject(new Error(`HTTP ${res.statusCode}`))
        }
      },
      fail: (err) => reject(err)
    })
  })
}

// 中文注释：以下方法名称与 FRONTEND_USER_API.md 一致，方便对照文档
export const UserAPI = {
  // 创建用户（传入 openid 字符串）
  createUser(payload) {
    return requestUser('/UserManagement/create_new_user', payload)
  },
  // 编辑用户年龄
  editUserAge(payload) {
    return requestUser('/UserManagement/edit_user_age', payload)
  },
  // 编辑用户目标性别
  editTargetGender(payload) {
    return requestUser('/UserManagement/edit_target_gender', payload)
  },
  // 编辑用户简介
  editUserSummary(payload) {
    return requestUser('/UserManagement/edit_summary', payload)
  },
  // 保存用户信息到数据库
  saveUserToDB(payload = {}) {
    return requestUser('/UserManagement/save_to_database', payload)
  },
  // 根据 user_id 获取用户信息
  getUserInfo(payload) {
    return requestUser('/UserManagement/get_user_info_with_user_id', payload)
  },
  // 注销用户
  deactivateUser(payload) {
    return requestUser('/UserManagement/deactivate_user', payload)
  }
}

// 将 openid 稳定映射为论坛需要的数值 ID（仅用于 ForumManager）
// 中文注释：djb2 简化哈希，将字符串映射为 32 位无符号整数，避免非确定性
function hashOpenIdToNumber(openid) {
  try {
    let hash = 5381
    for (let i = 0; i < String(openid).length; i++) {
      hash = ((hash << 5) + hash) + String(openid).charCodeAt(i)
      hash = hash >>> 0 // 转为无符号 32 位
    }
    // 限制到较小范围，避免后端整型溢出问题
    return hash % 1000000000 // 9 位以内
  } catch (e) {
    return Date.now() % 1000000000
  }
}

// 辅助方法：获取本地 user_id（论坛用，返回字符串类型）
export function getLocalUserId() {
  try {
    const info = uni.getStorageSync('userInfo') || {}
    console.log('getLocalUserId 读取到的 userInfo:', info)
    
    // 中文注释：优先使用 openid 字符串，符合后端要求
    const openid = info.user_id || info.openid
    console.log('getLocalUserId 提取的 openid:', openid, '类型:', typeof openid)
    
    if (openid) {
      const result = String(openid)
      console.log('getLocalUserId 返回结果:', result, '类型:', typeof result)
      return result
    }
    
    // 中文注释：没有有效用户信息时返回 null，让调用方处理
    console.log('getLocalUserId 没有找到有效 openid，返回 null')
    return null
  } catch (e) {
    console.error('getLocalUserId 异常:', e)
    return null
  }
}

// 辅助方法：获取本地 user_id 的数值版本（仅用于需要数值ID的场景）
export function getLocalUserIdNumber() {
  try {
    const info = uni.getStorageSync('userInfo') || {}
    // 中文注释：优先使用缓存好的论坛数值ID
    if (typeof info.forum_user_id_num === 'number') return info.forum_user_id_num
    // 若本地有 openid（字符串），通过哈希获得稳定数值ID
    const openid = info.user_id || info.openid
    if (openid) return hashOpenIdToNumber(openid)
    // 中文注释：没有有效用户信息时返回 null，让调用方处理
    return null
  } catch (e) {
    return null
  }
}


