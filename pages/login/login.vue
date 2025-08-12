<template>
	<view class="login-container">
		<!-- 顶部背景装饰 -->
		<view class="top-bg"></view>
		
		<!-- 主要内容区域 -->
		<view class="content">
			<!-- Logo区域 -->
			<view class="logo-section">
				<image class="logo" src="/static/logo.png" mode="aspectFit"></image>
				<text class="app-name">微信登录小程序</text>
				<text class="app-desc">简单、安全的微信登录体验</text>
			</view>
			
			<!-- 登录按钮区域 -->
			<view class="login-section">
				<!-- 微信登录按钮 -->
				<button 
					class="wechat-login-btn" 
					@click="handleWechatLogin"
					:loading="isLoading"
					:disabled="isLoading"
				>
					<image class="wechat-icon" src="/static/wechat-icon.png" mode="aspectFit"></image>
					<text class="btn-text">{{ isLoading ? '登录中...' : '微信登录' }}</text>
				</button>
				
				<!-- 其他登录方式 -->
				<view class="other-login">
					<text class="divider-text">其他登录方式</text>
					<view class="other-btns">
						<button class="other-btn" @click="handleGuestLogin">
							<text class="other-btn-text">游客登录</text>
						</button>
					</view>
				</view>
			</view>
			
			<!-- 底部协议 -->
			<view class="agreement-section">
				<view class="agreement-item" @click="toggleServiceAgreement">
					<checkbox :checked="agreeService" color="#007AFF"></checkbox>
					<text class="agreement-text">我已阅读并同意</text>
					<text class="agreement-link" @click.stop="showServiceAgreement">《用户服务协议》</text>
				</view>
				<view class="agreement-item" @click="togglePrivacyAgreement">
					<checkbox :checked="agreePrivacy" color="#007AFF"></checkbox>
					<text class="agreement-text">我已阅读并同意</text>
					<text class="agreement-link" @click.stop="showPrivacyPolicy">《隐私政策》</text>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
// 尝试导入Auth工具类
import { UserAPI, getLocalUserId } from '@/utils/api.js'
let Auth = null
try {
    Auth = require('@/utils/auth.js').default
} catch (error) {
    console.error('Auth工具类导入失败:', error)
    // 如果导入失败，创建一个简单的Auth对象
    Auth = {
        saveUserInfo(userInfo) {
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
    }
}

export default {
	data() {
		return {
			isLoading: false, // 登录加载状态
			agreeService: false, // 是否同意服务协议
			agreePrivacy: false, // 是否同意隐私政策
		}
	},
	onLoad() {
		// 页面加载时的初始化
		console.log('登录页面加载')
	},
	methods: {
		// 微信登录处理
		async handleWechatLogin() {
			console.log('开始微信登录处理...')
			
			// 检查是否同意协议
			if (!this.agreeService || !this.agreePrivacy) {
				console.log('用户未同意协议')
				uni.showToast({
					title: '请先同意用户协议和隐私政策',
					icon: 'none',
					duration: 2000
				})
				return
			}
			
			console.log('用户已同意协议，开始登录...')
			this.isLoading = true
			
            try {
                // 1) 调用微信登录拿到 code
                console.log('调用wechatLogin方法...')
                const { code } = await this.wechatLogin()
                console.log('微信 code:', code)

                // 2) 通过后端换取 openid（重要：小程序前端无法直接拿 openid，需后端换取）
                const openid = await this.exchangeCodeForOpenId(code)
                console.log('拿到 openid:', openid)

                // 3) 用 openid 作为 user_id 与后端用户系统对接
                const ensured = await this.ensureUserProvisioned(openid)
                console.log('ensureUserProvisioned 返回:', ensured)

                // 4) 本地保存（含论坛用的数值ID）
                const userInfo = {
                    user_id: openid, // 中文注释：严格使用 openid 字符串
                    user_name: ensured && ensured.user_name ? ensured.user_name : '微信用户',
                    gender: ensured && ensured.gender ? ensured.gender : 3, // 1女/2男/3其他
                    avatar: '/static/default-avatar.png',
                    loginTime: new Date().toISOString()
                }
                // 计算论坛数值ID（直接计算，避免循环依赖）
                const forumId = this.hashOpenIdToNumber(openid)
                // 合并所有信息并存储
                const merged = { ...userInfo, forum_user_id_num: forumId }
                this.saveUserInfo(merged)

                uni.showToast({ title: '登录成功', icon: 'success', duration: 1500 })

                // 5) 跳转首页
                setTimeout(() => {
                    uni.redirectTo({
                        url: '/pages/index/index',
                        fail: () => {
                            uni.navigateBack({
                                delta: 1,
                                fail: () => { uni.reLaunch({ url: '/pages/index/index' }) }
                            })
                        }
                    })
                }, 800)
            } catch (error) {
				console.error('微信登录失败:', error)
				uni.showToast({
					title: '登录失败，请重试',
					icon: 'none',
					duration: 2000
				})
			} finally {
				this.isLoading = false
			}
		},
		
		// 微信登录方法
		wechatLogin() {
			return new Promise((resolve, reject) => {
				console.log('开始微信登录...')
				
				// 获取微信登录code
				uni.login({
					provider: 'weixin',
					success: (loginRes) => {
                        console.log('微信登录成功，code:', loginRes.code)
                        resolve({ code: loginRes.code })
					},
					fail: (error) => {
						console.error('微信登录失败:', error)
						reject({
							success: false,
							message: '微信登录失败: ' + (error.errMsg || error.message || '未知错误')
						})
					}
				})
			})
		        },

        // 将 openid 稳定映射为论坛需要的数值 ID（避免循环依赖）
        hashOpenIdToNumber(openid) {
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
        },

        // 通过后端换 openid（开发期提供降级：使用 mock openid）
        async exchangeCodeForOpenId(code) {
            // 中文注释：请在后端提供“code -> openid”的接口，这里暂用本地降级，避免阻塞联调
            // 建议路径示例：POST /Auth/weapp_code2session -> { openid }
            try {
                // TODO: 若已提供接口，替换为真实请求
                // const resp = await uni.request({ url: 'http://127.0.0.1:8000/api/v1/Auth/weapp_code2session', method: 'POST', data: { code } })
                // return resp[1].data.openid
                console.warn('未配置后端换取 openid 接口，使用 mock openid，仅供开发环境测试')
                return 'mock_openid_' + Date.now()
            } catch (e) {
                console.error('exchangeCodeForOpenId 失败，使用 mock 降级', e)
                return 'mock_openid_' + Date.now()
            }
        },

        // 确保用户在后端已存在：存在则返回资料，不存在则创建
        async ensureUserProvisioned(openid) {
            try {
                // 先尝试获取
                const info = await UserAPI.getUserInfo({ user_id: String(openid) })
                // 中文注释：若成功，直接返回
                return info || null
            } catch (e) {
                // 获取失败则尝试创建（幂等化思路：也可以直接尝试创建，后端做去重）
                try {
                    await UserAPI.createUser({ user_id: String(openid), user_name: '微信用户', gender: 3 })
                    // 可选：保存到数据库（按需）
                    await UserAPI.saveUserToDB({ user_id: String(openid) })
                    // 回读一次信息
                    const info2 = await UserAPI.getUserInfo({ user_id: String(openid) })
                    return info2 || null
                } catch (e2) {
                    console.error('创建用户失败:', e2)
                    throw e2
                }
            }
        },
		
		// 保存用户信息到本地存储
		saveUserInfo(userInfo) {
			try {
				console.log('开始保存用户信息:', userInfo)
				
				// 直接使用uni.setStorageSync保存用户信息
				uni.setStorageSync('userInfo', userInfo)
				uni.setStorageSync('isLogin', true)
				uni.setStorageSync('loginTime', new Date().toISOString())
				
				console.log('用户信息已保存到本地存储')
				return true
			} catch (error) {
				console.error('保存用户信息失败:', error)
				return false
			}
		},
		
		// 游客登录
		handleGuestLogin() {
			uni.showModal({
				title: '游客登录',
				content: '确定以游客身份登录吗？部分功能可能受限。',
				success: (res) => {
					if (res.confirm) {
						const guestUserInfo = {
							openid: 'guest_' + Date.now(),
							nickname: '游客用户',
							avatar: '/static/default-avatar.png',
							gender: 0,
							city: '',
							province: '',
							country: '',
							loginTime: new Date().toISOString(),
							isGuest: true
						}
						
						this.saveUserInfo(guestUserInfo)
						
						uni.showToast({
							title: '游客登录成功',
							icon: 'success',
							duration: 1500
						})
						
						setTimeout(() => {
							// 使用redirectTo跳转到首页
							uni.redirectTo({
								url: '/pages/index/index',
								fail: (error) => {
									console.error('跳转失败:', error)
									// 如果redirectTo失败，尝试navigateBack
									uni.navigateBack({
										delta: 1,
										fail: (error2) => {
											console.error('navigateBack也失败:', error2)
											// 最后尝试reLaunch
											uni.reLaunch({
												url: '/pages/index/index'
											})
										}
									})
								}
							})
						}, 1500)
					}
				}
			})
		},
		
		// 服务协议变更
		toggleServiceAgreement() {
			this.agreeService = !this.agreeService
			console.log('agreeService更新为:', this.agreeService)
		},
		
		// 隐私政策变更
		togglePrivacyAgreement() {
			this.agreePrivacy = !this.agreePrivacy
			console.log('agreePrivacy更新为:', this.agreePrivacy)
		},
		
		// 显示服务协议
		showServiceAgreement() {
			uni.showModal({
				title: '用户服务协议',
				content: '这里是用户服务协议的内容...',
				showCancel: false,
				confirmText: '我知道了'
			})
		},
		
		// 显示隐私政策
		showPrivacyPolicy() {
			uni.showModal({
				title: '隐私政策',
				content: '这里是隐私政策的内容...',
				showCancel: false,
				confirmText: '我知道了'
			})
		}
	}
}
</script>

<style lang="scss" scoped>
.login-container {
	min-height: 100vh;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	position: relative;
}

.top-bg {
	position: absolute;
	top: 0;
	left: 0;
	right: 0;
	height: 300rpx;
	background: linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%);
	border-radius: 0 0 50% 50%;
}

.content {
	position: relative;
	z-index: 1;
	padding: 0 60rpx;
	display: flex;
	flex-direction: column;
	align-items: center;
	min-height: 100vh;
}

.logo-section {
	margin-top: 120rpx;
	text-align: center;
	
	.logo {
		width: 160rpx;
		height: 160rpx;
		border-radius: 50%;
		background: rgba(255,255,255,0.2);
		padding: 20rpx;
		box-shadow: 0 8rpx 32rpx rgba(0,0,0,0.1);
	}
	
	.app-name {
		display: block;
		font-size: 48rpx;
		font-weight: bold;
		color: #fff;
		margin-top: 30rpx;
		text-shadow: 0 2rpx 4rpx rgba(0,0,0,0.3);
	}
	
	.app-desc {
		display: block;
		font-size: 28rpx;
		color: rgba(255,255,255,0.8);
		margin-top: 10rpx;
	}
}

.login-section {
	margin-top: 120rpx;
	width: 100%;
	
	.wechat-login-btn {
		width: 100%;
		height: 100rpx;
		background: linear-gradient(135deg, #07c160 0%, #00a854 100%);
		border-radius: 50rpx;
		border: none;
		display: flex;
		align-items: center;
		justify-content: center;
		box-shadow: 0 8rpx 32rpx rgba(7,193,96,0.3);
		transition: all 0.3s ease;
		
		&:active {
			transform: translateY(2rpx);
			box-shadow: 0 4rpx 16rpx rgba(7,193,96,0.3);
		}
		
		.wechat-icon {
			width: 48rpx;
			height: 48rpx;
			margin-right: 20rpx;
		}
		
		.btn-text {
			color: #fff;
			font-size: 32rpx;
			font-weight: 500;
		}
	}
	
	.other-login {
		margin-top: 60rpx;
		text-align: center;
		
		.divider-text {
			font-size: 24rpx;
			color: rgba(255,255,255,0.6);
			position: relative;
			
			&::before,
			&::after {
				content: '';
				position: absolute;
				top: 50%;
				width: 100rpx;
				height: 1rpx;
				background: rgba(255,255,255,0.3);
			}
			
			&::before {
				left: -120rpx;
			}
			
			&::after {
				right: -120rpx;
			}
		}
		
		.other-btns {
			margin-top: 40rpx;
			display: flex;
			justify-content: center;
			
			.other-btn {
				width: 200rpx;
				height: 80rpx;
				background: rgba(255,255,255,0.2);
				border-radius: 40rpx;
				border: 1rpx solid rgba(255,255,255,0.3);
				display: flex;
				align-items: center;
				justify-content: center;
				
				.other-btn-text {
					color: #fff;
					font-size: 28rpx;
				}
			}
		}
	}
}

.agreement-section {
	margin-top: 80rpx;
	width: 100%;
	
	.agreement-item {
		display: flex;
		align-items: center;
		margin-bottom: 20rpx;
		
		.agreement-text {
			font-size: 24rpx;
			color: rgba(255,255,255,0.8);
			margin-left: 10rpx;
		}
		
		.agreement-link {
			font-size: 24rpx;
			color: #fff;
			text-decoration: underline;
			margin-left: 5rpx;
		}
	}
}
</style>
