<template>
  <view class="page">
    <view class="form">
      <textarea class="textarea" v-model="content" maxlength="500" placeholder="分享点什么..." />
      <view class="row">
        <picker :range="categories" @change="onCategoryChange">
          <view class="picker">分类：{{ categories[catIndex] }}</view>
        </picker>
      </view>
      <view class="row">
        <input class="input" v-model="tagsText" placeholder="标签 以逗号分隔，例如：新生,指南" />
      </view>
      <button class="submit" :disabled="submitting" @click="submit">{{ submitting ? '发布中...' : '发布' }}</button>
    </view>
  </view>
</template>

<script>
import { ForumAPI, getLocalUserId } from '@/utils/api.js'

export default {
  data() {
    return {
      content: '', // 中文注释：帖子内容
      categories: ['综合', '指南', '二手', '活动'],
      catIndex: 0,
      tagsText: '',
      submitting: false
    }
  },
  methods: {
    // 分类选择变更
    onCategoryChange(e) {
      this.catIndex = e.detail.value
    },
    
    async submit() {
      const text = (this.content || '').trim()
      if (!text) {
        uni.showToast({ title: '请输入内容', icon: 'none' })
        return
      }
      this.submitting = true
      try {
        const userId = getLocalUserId()
        if (!userId) {
          uni.showToast({ title: '请先登录', icon: 'none' })
          return
        }
        
        const payload = {
          creator_user_id: userId, // 中文注释：getLocalUserId() 现在直接返回字符串类型
          post_content: text,
          post_type: 'text',
          post_category: this.categories[this.catIndex],
          tags: this.tagsText ? this.tagsText.split(',').map(s => s.trim()).filter(Boolean) : [],
          media_files: []
        }
        const resp = await ForumAPI.createPost(payload)
        if (resp && resp.success) {
          uni.showToast({ title: '发布成功', icon: 'success' })
          setTimeout(() => {
            // 返回并刷新列表
            uni.navigateBack()
          }, 800)
        } else {
          uni.showToast({ title: resp && resp.message ? resp.message : '发布失败', icon: 'none' })
        }
      } catch (e) {
        uni.showToast({ title: '网络错误', icon: 'none' })
      } finally {
        this.submitting = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; background: #fff; }
.form { padding: 24rpx; }
.textarea { width: 100%; height: 300rpx; border: 2rpx solid #eee; border-radius: 16rpx; padding: 16rpx; font-size: 28rpx; }
.row { margin-top: 20rpx; }
.picker { height: 80rpx; display: flex; align-items: center; padding: 0 20rpx; border: 2rpx solid #eee; border-radius: 12rpx; color: #333; }
.input { height: 80rpx; border: 2rpx solid #eee; border-radius: 12rpx; padding: 0 20rpx; }
.submit { margin-top: 40rpx; height: 88rpx; background: #8a5ec2; color: #fff; border-radius: 44rpx; }
</style>


