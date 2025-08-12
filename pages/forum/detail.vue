<template>
  <view class="page">
    <scroll-view class="scroll" scroll-y>
      <!-- 帖子头部 -->
      <view v-if="post" class="post">
        <view class="post-header">
          <image class="avatar" :src="defaultAvatar" />
          <view class="meta">
            <text class="name">{{ post.creator && post.creator.user_name || '用户' }}</text>
            <text class="time">{{ post.time_display }}</text>
          </view>
        </view>
        <view class="content">{{ post.post_content }}</view>
        <view class="actions" @click.stop>
          <view class="action" :class="{ liked: post.is_liked }" @click="toggleLikePost">
            <text>👍</text>
            <text class="num">{{ post.stats && post.stats.like_count || 0 }}</text>
          </view>
        </view>
      </view>

      <!-- 评论列表 -->
      <view class="comment-title">全部评论</view>
      <block v-for="c in comments" :key="c.comment_id">
        <view class="comment">
          <image class="avatar small" :src="defaultAvatar" />
          <view class="c-body">
            <view class="c-row">
              <text class="c-name">{{ c.commenter && c.commenter.user_name || '同学' }}</text>
              <view class="c-like" :class="{ liked: c.is_liked }" @click="toggleLikeComment(c)">❤️ {{ c.like_count }}</view>
            </view>
            <text class="c-content">{{ c.comment_content }}</text>
            <text class="c-time">{{ formatTime(c.created_at) }}</text>
          </view>
        </view>
      </block>
      <view class="load-more" v-if="commentsHasMore" @click="loadMoreComments">加载更多评论</view>
    </scroll-view>

    <!-- 发表评论栏 -->
    <view class="comment-input">
      <input class="input" v-model="commentText" placeholder="写评论..." confirm-type="send" @confirm="sendComment" />
      <button class="send" @click="sendComment">发送</button>
    </view>
  </view>
</template>

<script>
import { ForumAPI, getLocalUserId } from '@/utils/api.js'

export default {
  data() {
    return {
      defaultAvatar: '/static/default-avatar.png',
      postId: null,
      post: null,
      comments: [],
      cPage: 1,
      cPageSize: 20,
      commentsHasMore: true,
      commentText: ''
    }
  },
  onLoad(query) {
    // 中文注释：获取路由参数中的 post_id
    this.postId = Number(query.post_id)
  },
  async onShow() {
    await this.fetchDetail()
    await this.resetAndLoadComments()
  },
  methods: {
    // 加载帖子详情
    async fetchDetail() {
      try {
        const userId = getLocalUserId()
        if (!userId) {
          uni.showToast({ title: '请先登录', icon: 'none' })
          return
        }
        
        const data = await ForumAPI.getPostDetail({ user_id: userId, post_id: Number(this.postId) })
        if (data && data.success) this.post = data.post
      } catch (e) {
        console.error('getPostDetail error', e)
      }
    },
    // 重置并拉取评论
    async resetAndLoadComments() {
      this.comments = []
      this.cPage = 1
      this.commentsHasMore = true
      await this.loadMoreComments()
    },
    // 拉取更多评论
    async loadMoreComments() {
      if (!this.commentsHasMore) return
      try {
        const userId = getLocalUserId()
        if (!userId) {
          uni.showToast({ title: '请先登录', icon: 'none' })
          return
        }
        
        const data = await ForumAPI.getPostComments({ post_id: Number(this.postId), user_id: userId, page: Number(this.cPage), page_size: Number(this.cPageSize) })
        if (data && data.success) {
          this.comments = this.comments.concat(data.comments || [])
          this.commentsHasMore = !!data.has_more
          this.cPage += 1
        }
      } catch (e) {
        console.error('getPostComments error', e)
      }
    },
    // 点赞帖子
    async toggleLikePost() {
      const action = this.post && this.post.is_liked ? 'unlike' : 'like'
      const prevLiked = this.post.is_liked
      const prevCount = (this.post.stats && this.post.stats.like_count) || 0
      this.post.is_liked = !prevLiked
      this.post.stats.like_count = prevLiked ? Math.max(0, prevCount - 1) : prevCount + 1
      try {
        const userId = getLocalUserId()
        if (!userId) {
          uni.showToast({ title: '请先登录', icon: 'none' })
          return
        }
        
        const resp = await ForumAPI.togglePostLike({ user_id: userId, post_id: Number(this.postId), action })
        if (!resp || !resp.success) {
          this.post.is_liked = prevLiked
          this.post.stats.like_count = prevCount
        } else {
          this.post.is_liked = !!resp.is_liked
          if (typeof resp.new_like_count === 'number') this.post.stats.like_count = resp.new_like_count
        }
      } catch (e) {
        this.post.is_liked = prevLiked
        this.post.stats.like_count = prevCount
      }
    },
    // 点赞评论
    async toggleLikeComment(c) {
      const action = c.is_liked ? 'unlike' : 'like'
      const prevLiked = c.is_liked
      const prevCount = c.like_count
      c.is_liked = !prevLiked
      c.like_count = prevLiked ? Math.max(0, prevCount - 1) : prevCount + 1
      try {
        const userId = getLocalUserId()
        if (!userId) {
          uni.showToast({ title: '请先登录', icon: 'none' })
          return
        }
        
        const resp = await ForumAPI.toggleCommentLike({ user_id: userId, comment_id: Number(c.comment_id), action })
        if (!resp || !resp.success) {
          c.is_liked = prevLiked
          c.like_count = prevCount
        } else {
          c.is_liked = !!resp.is_liked
          if (typeof resp.new_like_count === 'number') c.like_count = resp.new_like_count
        }
      } catch (e) {
        c.is_liked = prevLiked
        c.like_count = prevCount
      }
    },
    // 发送评论
    async sendComment() {
      const content = (this.commentText || '').trim()
      if (!content) return
      try {
        const userId = getLocalUserId()
        if (!userId) {
          uni.showToast({ title: '请先登录', icon: 'none' })
          return
        }
        
        const resp = await ForumAPI.createComment({ user_id: userId, post_id: Number(this.postId), comment_content: content })
        if (resp && resp.success) {
          this.commentText = ''
          // 中文注释：新评论插入顶部
          this.comments.unshift({
            comment_id: resp.comment_id,
            comment_content: content,
            commenter: { user_id: userId, user_name: '我' },
            like_count: 0,
            is_liked: false,
            created_at: new Date().toISOString()
          })
        } else {
          uni.showToast({ title: '评论失败', icon: 'none' })
        }
      } catch (e) {
        uni.showToast({ title: '网络错误', icon: 'none' })
      }
    },
    // 时间格式化
    formatTime(iso) {
      try {
        if (!iso) return ''
        const d = new Date(iso)
        const m = `${d.getMonth() + 1}`.padStart(2, '0')
        const day = `${d.getDate()}`.padStart(2, '0')
        const hh = `${d.getHours()}`.padStart(2, '0')
        const mm = `${d.getMinutes()}`.padStart(2, '0')
        return `${m}-${day} ${hh}:${mm}`
      } catch (e) {
        return ''
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; background: #fff; padding-bottom: 120rpx; }
.scroll { height: calc(100vh - 120rpx); }
.post { padding: 24rpx; border-bottom: 12rpx solid #f7f7f7; }
.post-header { display: flex; align-items: center; }
.avatar { width: 64rpx; height: 64rpx; border-radius: 50%; margin-right: 16rpx; }
.meta { display: flex; flex-direction: column; }
.name { font-size: 28rpx; color: #333; }
.time { font-size: 22rpx; color: #999; margin-top: 6rpx; }
.content { font-size: 30rpx; color: #222; margin: 20rpx 0; }
.actions { display: flex; gap: 28rpx; }
.action { display: flex; align-items: center; color: #8a5ec2; }
.action .num { margin-left: 8rpx; color: #8a5ec2; }
.action.liked { color: #d971c2; }
.comment-title { padding: 20rpx 24rpx; color: #555; font-size: 26rpx; }
.comment { display: flex; padding: 16rpx 24rpx; border-bottom: 1rpx solid #f0f0f0; }
.avatar.small { width: 48rpx; height: 48rpx; }
.c-body { flex: 1; margin-left: 16rpx; }
.c-row { display: flex; justify-content: space-between; align-items: center; }
.c-name { font-size: 26rpx; color: #333; }
.c-like { font-size: 24rpx; color: #8a5ec2; }
.c-like.liked { color: #d971c2; }
.c-content { display: block; margin: 8rpx 0; font-size: 28rpx; color: #222; }
.c-time { font-size: 22rpx; color: #999; }
.load-more { text-align: center; color: #999; padding: 24rpx 0; }
.comment-input { position: fixed; left: 0; right: 0; bottom: 0; display: flex; gap: 12rpx; padding: 12rpx; background: #fff; border-top: 1rpx solid #eee; }
.input { flex: 1; height: 72rpx; border: 2rpx solid #eee; border-radius: 36rpx; padding: 0 20rpx; }
.send { width: 140rpx; height: 72rpx; border-radius: 36rpx; background: #8a5ec2; color: #fff; }
</style>


