// 认证相关工具类
class Auth {
	// 检查是否已登录
	static isLogin() {
		try {
			const isLogin = uni.getStorageSync('isLogin')
			const userInfo = uni.getStorageSync('userInfo')
			return isLogin && userInfo
		} catch (error) {
			console.error('检查登录状态失败:', error)
			return false
		}
	}
	
	// 获取用户信息
	static getUserInfo() {
		try {
			return uni.getStorageSync('userInfo')
		} catch (error) {
			console.error('获取用户信息失败:', error)
			return null
		}
	}
	
	// 保存用户信息
	static saveUserInfo(userInfo) {
		try {
			uni.setStorageSync('userInfo', userInfo)
			uni.setStorageSync('isLogin', true)
			uni.setStorageSync('loginTime', new Date().toISOString())
			return true
		} catch (error) {
			console.error('保存用户信息失败:', error)
			return false
		}
	}
	
	// 清除用户信息（登出）
	static logout() {
		try {
			uni.removeStorageSync('userInfo')
			uni.removeStorageSync('isLogin')
			uni.removeStorageSync('loginTime')
			return true
		} catch (error) {
			console.error('清除用户信息失败:', error)
			return false
		}
	}
	
	// 获取登录时间
	static getLoginTime() {
		try {
			return uni.getStorageSync('loginTime')
		} catch (error) {
			console.error('获取登录时间失败:', error)
			return null
		}
	}
	
	// 检查登录是否过期（默认7天）
	static isLoginExpired(expireDays = 7) {
		try {
			const loginTime = this.getLoginTime()
			if (!loginTime) return true
			
			const loginDate = new Date(loginTime)
			const now = new Date()
			const diffTime = now.getTime() - loginDate.getTime()
			const diffDays = diffTime / (1000 * 60 * 60 * 24)
			
			return diffDays > expireDays
		} catch (error) {
			console.error('检查登录过期失败:', error)
			return true
		}
	}
}

export default Auth
