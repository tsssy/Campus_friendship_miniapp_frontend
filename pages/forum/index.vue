<template>
  <view class="page">
    <!-- 顶部标题与搜索栏 -->
    <view class="header">
      <text class="title">T 大树洞</text>
      <view class="search-box">
        <input class="search-input" v-model="searchQuery" placeholder="搜索" confirm-type="search" @confirm="onSearch" />
      </view>
    </view>

    <!-- 顶部公告 -->
    <view class="notice" @click="onNoticeTap">
      <text>关注公众号，及时获取生活圈消息通知</text>
    </view>

    <!-- 列表标题 -->
    <view class="section-title">生活圈动态</view>

    <!-- 帖子列表 -->
    <scroll-view class="list" scroll-y @scrolltolower="loadMore">
      <block v-for="item in posts" :key="item.post_id">
        <view class="post" @click="goDetail(item.post_id)">
          <view class="post-header">
            <image class="avatar" :src="defaultAvatar" mode="aspectFill" />
            <view class="meta">
              <text class="name">{{ item.creator && item.creator.user_name || '清清小助手' }}</text>
              <text class="time">{{ item.time_display }}</text>
            </view>
          </view>
          <view class="content">{{ item.post_content }}</view>
          <view class="actions" @click.stop>
            <view class="action" :class="{ liked: item.is_liked }" @click="toggleLike(item)">
              <text>👍</text>
              <text class="num">{{ item.stats.like_count }}</text>
            </view>
            <view class="action" @click="goDetail(item.post_id)">
              <text>💬</text>
              <text class="num">{{ item.stats.comment_count }}</text>
            </view>
          </view>
        </view>
      </block>

      <view class="load-more" v-if="loading">加载中...</view>
      <view class="load-more" v-else-if="!hasMore">没有更多了</view>
    </scroll-view>

    <!-- 悬浮发布按钮 -->
    <button class="fab" @click="goCreate">＋</button>
  </view>
  
</template>

<script>
import { ForumAPI, getLocalUserId } from '@/utils/api.js'

export default {
  data() {
    return {
      defaultAvatar: '/static/default-avatar.png', // 中文注释：默认头像
      posts: [], // 帖子列表
      page: 1,
      pageSize: 10,
      hasMore: true,
      loading: false,
      searchQuery: ''
    }
  },
  onShow() {
    // 中文注释：回到页面时检查登录状态并刷新首屏
    this.checkLoginAndFetch()
  },
  methods: {
    // 检查登录状态并获取列表
    async checkLoginAndFetch() {
      const userInfo = uni.getStorageSync('userInfo')
      console.log('论坛页面检查登录状态，userInfo:', userInfo)
      
      if (!userInfo || !userInfo.user_id) {
        console.log('用户未登录，跳转登录页')
        // 中文注释：未登录，显示提示并跳转登录页
        uni.showModal({
          title: '需要登录',
          content: '请先登录后再查看论坛内容',
          showCancel: false,
          confirmText: '去登录',
          success: () => {
            uni.navigateTo({ url: '/pages/login/login' })
          }
        })
        return
      }
      
      console.log('用户已登录，user_id:', userInfo.user_id, 'forum_user_id_num:', userInfo.forum_user_id_num)
      // 已登录，重置并获取列表
      await this.resetAndFetch()
    },
    
    // 重置并获取列表
    async resetAndFetch() {
      this.page = 1
      this.hasMore = true
      this.posts = []
      await this.fetchList()
    },
    // 拉取帖子列表
    async fetchList() {
      if (!this.hasMore || this.loading) return
      
      // 中文注释：检查用户ID是否有效
      const userId = getLocalUserId()
      console.log('fetchList 获取到的 userId:', userId, '类型:', typeof userId)
      
      if (!userId) {
        console.error('用户未登录或用户ID无效')
        return
      }
      
      this.loading = true
      try {
        // 中文注释：根据解决方案文档，确保参数类型完全正确
        const payload = {
          user_id: String(userId), // 强制转换为字符串
          sort_type: 'latest',
          page: 1, // 固定为数值 1
          page_size: 10 // 固定为数值 10
        }
        
        // 中文注释：额外验证参数类型
        console.log('🔍 最终 payload 验证:', {
          user_id: { value: payload.user_id, type: typeof payload.user_id, length: String(payload.user_id).length },
          sort_type: { value: payload.sort_type, type: typeof payload.sort_type },
          page: { value: payload.page, type: typeof payload.page, isInteger: Number.isInteger(payload.page) },
          page_size: { value: payload.page_size, type: typeof payload.page_size, isInteger: Number.isInteger(payload.page_size) }
        })
        console.log('发送给后端的 payload:', payload)
        
        const data = this.searchQuery
          ? await ForumAPI.searchPosts({ user_id: payload.user_id, search_query: this.searchQuery, page: payload.page, page_size: payload.page_size })
          : await ForumAPI.getPostsList(payload)
        if (data && data.success) {
          const list = data.posts || []
          this.posts = this.posts.concat(list)
          this.hasMore = !!data.has_more
          this.page += 1
        }
      } catch (e) {
        console.error('fetchList error', e)
        // 中文注释：网络错误时显示提示
        uni.showToast({ title: '加载失败，请重试', icon: 'none' })
      } finally {
        this.loading = false
      }
    },
    // 触底加载更多
    loadMore() {
      this.fetchList()
    },
    // 搜索
    onSearch() {
      this.resetAndFetch()
    },
    // 进入详情
    goDetail(postId) {
      uni.navigateTo({ url: `/pages/forum/detail?post_id=${postId}` })
    },
    // 点赞/取消点赞（乐观更新）
    async toggleLike(item) {
      // 中文注释：检查用户ID是否有效
      const userId = getLocalUserId()
      if (!userId) {
        uni.showToast({ title: '请先登录', icon: 'none' })
        return
      }
      
      // 中文注释：根据当前状态决定动作
      const action = item.is_liked ? 'unlike' : 'like'
      // 乐观更新
      const oldLiked = item.is_liked
      const oldCount = item.stats.like_count
      item.is_liked = !oldLiked
      item.stats.like_count = oldLiked ? Math.max(0, oldCount - 1) : oldCount + 1
      try {
        const resp = await ForumAPI.togglePostLike({ user_id: userId, post_id: Number(item.post_id), action })
        if (!resp || !resp.success) {
          // 回滚
          item.is_liked = oldLiked
          item.stats.like_count = oldCount
          uni.showToast({ title: '操作失败', icon: 'none' })
        } else {
          // 以服务端返回为准
          item.is_liked = !!resp.is_liked
          if (typeof resp.new_like_count === 'number') item.stats.like_count = resp.new_like_count
        }
      } catch (e) {
        // 回滚
        item.is_liked = oldLiked
        item.stats.like_count = oldCount
        uni.showToast({ title: '网络错误', icon: 'none' })
      }
    },
    // 发布页
    goCreate() {
      uni.navigateTo({ url: '/pages/forum/create' })
    },
    // 顶部公告点击
    onNoticeTap() {
      uni.showToast({ title: '请关注公众号以接收通知', icon: 'none' })
    }
  }
}
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; background: #fff; position: relative; }
.header { padding: 24rpx 28rpx 8rpx; }
.title { font-size: 36rpx; font-weight: 700; color: #333; }
.search-box { margin-top: 16rpx; }
.search-input { height: 64rpx; background: #fff; border: 2rpx solid #ddd; border-radius: 32rpx; padding: 0 24rpx; }
.notice { margin: 8rpx 28rpx; padding: 16rpx; background: #f7f1ff; color: #7f4dbf; border-radius: 12rpx; font-size: 24rpx; }
.section-title { margin: 16rpx 28rpx; font-size: 28rpx; color: #333; font-weight: 600; }
.list { height: calc(100vh - 300rpx); padding: 0 20rpx; }
.post { background: #fff; border-bottom: 1rpx solid #f0f0f0; padding: 20rpx 8rpx; }
.post-header { display: flex; align-items: center; }
.avatar { width: 64rpx; height: 64rpx; border-radius: 50%; margin-right: 16rpx; }
.meta { display: flex; flex-direction: column; }
.name { font-size: 28rpx; color: #333; }
.time { font-size: 22rpx; color: #999; margin-top: 6rpx; }
.content { font-size: 28rpx; color: #222; margin: 16rpx 0; }
.actions { display: flex; gap: 28rpx; }
.action { display: flex; align-items: center; color: #8a5ec2; }
.action .num { margin-left: 8rpx; color: #8a5ec2; }
.action.liked { color: #d971c2; }
.load-more { text-align: center; color: #999; padding: 20rpx 0; }
.fab { position: fixed; right: 32rpx; bottom: 120rpx; width: 120rpx; height: 120rpx; border-radius: 50%; background: #f1dcff; color: #7f4dbf; font-size: 60rpx; line-height: 120rpx; text-align: center; box-shadow: 0 8rpx 24rpx rgba(0,0,0,0.1); }
</style>


