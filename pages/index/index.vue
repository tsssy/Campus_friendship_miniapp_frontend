<template>
	<view class="content">
		<!-- 调试信息 -->
		<view class="debug-info">
			<text class="debug-text">调试信息：{{ debugInfo }}</text>
		</view>
		
		<!-- 用户信息展示区域 -->
		<view class="user-info" v-if="isLogin">
			<image class="user-avatar" :src="userInfo.avatar || '/static/default-avatar.png'" mode="aspectFill"></image>
			<text class="user-name">{{ userInfo.nickname || '用户' }}</text>
			<text class="login-time">登录时间：{{ formatLoginTime }}</text>
		</view>
		
		<!-- 未登录状态 -->
		<view class="not-login" v-else>
			<text class="welcome-text">欢迎使用微信登录小程序</text>
			<text class="login-tip">请先登录以使用完整功能</text>
		</view>
		
		<!-- 操作按钮区域 -->
		<view class="action-buttons">
			<button class="action-btn login-btn" @click="toLogin" v-if="!isLogin">
				<text class="btn-text">立即登录</text>
			</button>
			
			<button class="action-btn logout-btn" @click="handleLogout" v-if="isLogin">
				<text class="btn-text">退出登录</text>
			</button>

			<!-- 进入论坛按钮：已登录可见 -->
			<button class="action-btn forum-btn" @click="goForum" v-if="isLogin">
				<text class="btn-text">进入生活圈</text>
			</button>
		</view>
	</view>
</template>

<script>
export default {
	data() {
		return {
			isLogin: false, // 登录状态
			userInfo: null, // 用户信息
			debugInfo: '页面加载中...' // 调试信息
		}
	},
	computed: {
		// 格式化登录时间
		formatLoginTime() {
			if (!this.userInfo || !this.userInfo.loginTime) return ''
			try {
				const date = new Date(this.userInfo.loginTime)
				return date.toLocaleString('zh-CN')
			} catch (error) {
				return '时间格式错误'
			}
		}
	},
	onLoad() {
		console.log('页面加载')
		this.debugInfo = '页面已加载'
		// 页面加载时检查登录状态
		this.checkLoginStatus()
	},
	onShow() {
		console.log('页面显示')
		this.debugInfo = '页面已显示'
		// 页面显示时重新检查登录状态
		this.checkLoginStatus()
	},
	methods: {
		// 检查登录状态
		checkLoginStatus() {
			console.log('检查登录状态')
			try {
				// 直接使用uni.getStorageSync检查登录状态
				const isLogin = uni.getStorageSync('isLogin')
				const userInfo = uni.getStorageSync('userInfo')
				
				this.isLogin = isLogin && userInfo
				console.log('登录状态:', this.isLogin)
				
				if (this.isLogin) {
					this.userInfo = userInfo
					console.log('用户信息:', this.userInfo)
				}
				
				this.debugInfo = `登录状态: ${this.isLogin ? '已登录' : '未登录'}`
			} catch (error) {
				console.error('检查登录状态失败:', error)
				this.debugInfo = '检查登录状态失败: ' + error.message
			}
		},
		
		// 跳转到登录页面
		toLogin() {
			console.log('跳转到登录页面')
			try {
				uni.navigateTo({
					url: '/pages/login/login',
					fail: (error) => {
						console.error('跳转失败:', error)
						uni.showToast({
							title: '跳转失败',
							icon: 'none'
						})
					}
				})
			} catch (error) {
				console.error('跳转失败:', error)
				uni.showToast({
					title: '跳转失败',
					icon: 'none'
				})
			}
		},

		// 进入论坛页
		goForum() {
			// 中文注释：跳转到论坛首页
			uni.navigateTo({ url: '/pages/forum/index' })
		},
		
		// 处理退出登录
		handleLogout() {
			uni.showModal({
				title: '确认退出',
				content: '确定要退出登录吗？',
				success: (res) => {
					if (res.confirm) {
						try {
							uni.removeStorageSync('userInfo')
							uni.removeStorageSync('isLogin')
							uni.removeStorageSync('loginTime')
							this.isLogin = false
							this.userInfo = null
							this.debugInfo = '已退出登录'
							uni.showToast({
								title: '已退出登录',
								icon: 'success',
								duration: 1500
							})
						} catch (error) {
							console.error('退出登录失败:', error)
							uni.showToast({
								title: '退出失败',
								icon: 'none'
							})
						}
					}
				}
			})
		}
	}
}
</script>

<style lang="scss" scoped>
.content {
	min-height: 100vh;
	background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
	padding: 40rpx;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: flex-start;
}

.debug-info {
	width: 100%;
	background: rgba(0,0,0,0.1);
	padding: 20rpx;
	border-radius: 10rpx;
	margin-bottom: 40rpx;
	
	.debug-text {
		font-size: 24rpx;
		color: #333;
		word-break: break-all;
	}
}

.user-info {
	text-align: center;
	margin-bottom: 60rpx;
	width: 100%;
	
	.user-avatar {
		width: 120rpx;
		height: 120rpx;
		border-radius: 50%;
		border: 4rpx solid #fff;
		box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.1);
	}
	
	.user-name {
		display: block;
		font-size: 36rpx;
		font-weight: bold;
		color: #333;
		margin-top: 20rpx;
	}
	
	.login-time {
		display: block;
		font-size: 24rpx;
		color: #666;
		margin-top: 10rpx;
	}
}

.not-login {
	text-align: center;
	margin-bottom: 60rpx;
	width: 100%;
	
	.welcome-text {
		display: block;
		font-size: 48rpx;
		font-weight: bold;
		color: #333;
		margin-bottom: 20rpx;
	}
	
	.login-tip {
		display: block;
		font-size: 28rpx;
		color: #666;
	}
}

.action-buttons {
	width: 100%;
	margin-bottom: 60rpx;
	
	.action-btn {
		width: 100%;
		height: 100rpx;
		border-radius: 50rpx;
		border: none;
		margin-bottom: 30rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.1);
		
		.btn-text {
			font-size: 32rpx;
			font-weight: 500;
		}
	}
	
	.login-btn {
		background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
		
		.btn-text {
			color: #fff;
		}
	}
	
	.logout-btn {
		background: linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%);
		
		.btn-text {
			color: #333;
		}
	}
}
</style>
