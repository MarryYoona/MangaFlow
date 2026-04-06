<template>
  <div class="account-container">
    <div class="account-body">
      <template v-if="!store.isLoggedIn">
        <div class="auth-shell">
          <section class="surface hero-surface">
            <div class="hero-inner">
              <div class="hero-kicker">PROJECT</div>
              <div class="hero-title">MangaFlow</div>
              <div class="hero-divider"></div>
              <div class="hero-subtitle">Make Manga Great Again</div>
            </div>
          </section>

          <section class="surface auth-surface">
            <div class="tab-header">
              <button
                class="tab-btn"
                :class="{ active: activeTab === 'login' }"
                @click="activeTab = 'login'"
              >
                Sign in
              </button>

              <button
                class="tab-btn"
                :class="{ active: activeTab === 'register' }"
                @click="activeTab = 'register'"
              >
                Create account
              </button>

              <div class="tab-slider" :class="activeTab"></div>
            </div>

            <div class="auth-content">
              <transition name="fade-up" mode="out-in">
                <div :key="activeTab" class="form-shell">
                  <n-form v-if="activeTab === 'login'" class="auth-form" @submit.prevent="handleLogin">
                    <n-form-item label="Email" :show-feedback="false">
                      <n-input
                        v-model:value="loginForm.email"
                        class="custom-input"
                        placeholder="Enter your email address"
                      />
                    </n-form-item>

                    <n-form-item label="Password" :show-feedback="false" style="margin-top: 16px;">
                      <n-input
                        v-model:value="loginForm.password"
                        class="custom-input"
                        type="password"
                        show-password-on="click"
                        placeholder="Enter your password"
                      />
                    </n-form-item>

                    <div class="action-row">
                      <n-button
                        type="primary"
                        class="submit-btn"
                        :focusable="false"
                        :loading="loginSubmitting"
                        @click="handleLogin"
                      >
                        <span v-if="!loginSubmitting">Sign in</span>
                      </n-button>
                    </div>
                  </n-form>

                  <n-form v-else class="auth-form" @submit.prevent="handleRegister">
                    <n-form-item label="Email" :show-feedback="false">
                      <n-input
                        v-model:value="registerForm.email"
                        class="custom-input"
                        placeholder="Enter your email address"
                      />
                    </n-form-item>

                    <n-form-item label="Password" :show-feedback="false" style="margin-top: 16px;">
                      <n-input
                        v-model:value="registerForm.password"
                        class="custom-input"
                        type="password"
                        show-password-on="click"
                        placeholder="Create a password"
                      />
                    </n-form-item>

                    <n-form-item label="Confirm password" :show-feedback="false" style="margin-top: 16px;">
                      <n-input
                        v-model:value="registerForm.confirmPassword"
                        class="custom-input"
                        type="password"
                        show-password-on="click"
                        placeholder="Enter it again"
                      />
                    </n-form-item>

                    <div class="action-row">
                      <n-button
                        type="primary"
                        class="submit-btn"
                        :focusable="false"
                        :loading="registerSubmitting"
                        @click="handleRegister"
                      >
                        <span v-if="!registerSubmitting">Create account</span>
                      </n-button>
                    </div>
                  </n-form>
                </div>
              </transition>
            </div>
          </section>
        </div>
      </template>

      <template v-else>
        <div class="profile-shell">
          <section class="section-surface">
            <div class="group-header">
              <div class="title-wrapper">
                <div class="icon-box icon-account">
                  <n-icon size="18"><PulseOutline /></n-icon>
                </div>
                <h3 class="group-title">账号信息</h3>
              </div>
              <n-button
                secondary
                class="header-action-btn"
                :focusable="false"
                :loading="signOutSubmitting"
                @click="handleSignOut"
              >
                <span v-if="!signOutSubmitting">退出登录</span>
              </n-button>
            </div>

            <div class="group-center">
              <div class="group-content">
                <div class="profile-row">
                  <span class="label">邮箱</span>
                  <span class="value">{{ store.user?.email || '-' }}</span>
                </div>

                <div class="profile-row">
                  <span class="label">角色</span>
                  <span v-if="!store.profileLoaded" class="value">loading</span>
                  <span v-else class="value role-text">
                    {{ store.isAdmin ? '管理员' : '普通用户' }}
                  </span>
                </div>

                <div class="profile-row">
                  <span class="label">用户ID</span>
                  <span class="value mono">{{ store.user?.id || '-' }}</span>
                </div>

                <div class="profile-row">
                  <span class="label">头像</span>
                  <span class="value avatar-value">
                    <img
                      v-if="avatarUrl"
                      :src="avatarUrl"
                      alt="avatar"
                      class="avatar-inline-image"
                    />
                    <span v-else class="avatar-empty">-</span>
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section class="section-surface">
            <div class="group-header">
              <div class="title-wrapper">
                <div class="icon-box icon-security">
                  <n-icon size="18"><LockClosedOutline /></n-icon>
                </div>
                <h3 class="group-title">安全设置</h3>
              </div>
              <n-button
                secondary
                class="header-action-btn"
                :focusable="false"
                :loading="changePasswordSubmitting"
                @click="handleChangePassword"
              >
                <span v-if="!changePasswordSubmitting">保存修改</span>
              </n-button>
            </div>

            <div class="group-center">
              <div class="group-content">
                <n-form class="auth-form auth-form-logged">
                  <n-form-item label="新密码" :show-feedback="false">
                    <n-input
                      v-model:value="passwordForm.password"
                      class="custom-input"
                      type="password"
                      show-password-on="click"
                      placeholder="请输入新密码"
                      @keyup.enter="handleChangePassword"
                    />
                  </n-form-item>

                  <n-form-item label="确认新密码" :show-feedback="false" style="margin-top: 16px;">
                    <n-input
                      v-model:value="passwordForm.confirmPassword"
                      class="custom-input"
                      type="password"
                      show-password-on="click"
                      placeholder="请再次输入新密码"
                      @keyup.enter="handleChangePassword"
                    />
                  </n-form-item>
                </n-form>
              </div>
            </div>
          </section>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { PulseOutline, LockClosedOutline } from '@vicons/ionicons5'
import { useAccountStore } from '../store/store'
import { useContentToast } from '../../../shared/feedback/contentToast'
import { supabase } from '../../../shared/supabase/client'

const store = useAccountStore()
const toast = useContentToast()

const activeTab = ref<'login' | 'register'>('login')

const loginSubmitting = ref(false)
const registerSubmitting = ref(false)
const changePasswordSubmitting = ref(false)
const signOutSubmitting = ref(false)

const loginForm = reactive({
  email: '',
  password: ''
})

const registerForm = reactive({
  email: '',
  password: '',
  confirmPassword: ''
})

const passwordForm = reactive({
  password: '',
  confirmPassword: ''
})

const avatarUrl = computed(() => {
  const avatarPath = store.profile?.avatar_path?.trim()
  if (!avatarPath) return ''

  const { data } = supabase.storage.from('avatars').getPublicUrl(avatarPath)
  return data.publicUrl
})

const handleLogin = async () => {
  if (loginSubmitting.value) return

  if (!loginForm.email.trim() || !loginForm.password.trim()) {
    toast.warning('请先输入邮箱和密码')
    return
  }

  loginSubmitting.value = true
  try {
    await store.signIn(loginForm.email.trim(), loginForm.password)
    toast.success('登录成功')
    loginForm.password = ''
  } catch (error: any) {
    toast.error(error?.message || '登录失败')
  } finally {
    loginSubmitting.value = false
  }
}

const handleRegister = async () => {
  if (registerSubmitting.value) return

  if (!registerForm.email.trim() || !registerForm.password.trim()) {
    toast.warning('请完整填写所有内容')
    return
  }

  if (registerForm.password !== registerForm.confirmPassword) {
    toast.warning('两次输入的密码不一致')
    return
  }

  registerSubmitting.value = true
  try {
    await store.signUp(registerForm.email.trim(), registerForm.password)
    toast.success('账号已创建')
    activeTab.value = 'login'
    registerForm.password = ''
    registerForm.confirmPassword = ''
  } catch (error: any) {
    toast.error(error?.message || '注册失败')
  } finally {
    registerSubmitting.value = false
  }
}

const handleChangePassword = async () => {
  if (changePasswordSubmitting.value) return

  if (!passwordForm.password.trim()) {
    toast.warning('请输入新密码')
    return
  }

  if (passwordForm.password !== passwordForm.confirmPassword) {
    toast.warning('两次输入的新密码不一致')
    return
  }

  changePasswordSubmitting.value = true
  try {
    await store.changePassword(passwordForm.password)
    passwordForm.password = ''
    passwordForm.confirmPassword = ''
    toast.success('密码修改成功')
  } catch (error: any) {
    toast.error(error?.message || '密码修改失败')
  } finally {
    changePasswordSubmitting.value = false
  }
}

const handleSignOut = async () => {
  if (signOutSubmitting.value) return

  signOutSubmitting.value = true
  try {
    await store.signOut()
    toast.success('已登出')
  } catch (error: any) {
    toast.error(error?.message || '登出失败')
  } finally {
    signOutSubmitting.value = false
  }
}
</script>

<style scoped>
.account-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #101014;
  color: #e0e0e0;
  overflow: hidden;
  font-family:
    'Segoe UI',
    'Microsoft YaHei UI',
    'Microsoft YaHei',
    'PingFang SC',
    'Noto Sans SC',
    sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.account-body {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 40px;
  box-sizing: border-box;
  overflow: hidden;
}

.auth-shell {
  width: 960px;
  min-width: 960px;
  max-width: 960px;
  height: 600px;
  min-height: 600px;
  display: grid;
  grid-template-columns: 500px 420px;
  gap: 40px;
  justify-content: center;
  align-items: stretch;
  flex: none;
}

.profile-shell {
  width: 480px;
  min-width: 480px;
  max-width: 480px;
  display: flex;
  flex-direction: column;
  gap: 24px;
  margin: 0 auto;
  flex: none;
}

.surface {
  background-color: #18181c;
  border: 1px solid #1e1e24;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 12px 24px -12px rgba(0, 0, 0, 0.3);
}

.hero-surface {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
}

.hero-inner {
  width: 100%;
  max-width: 380px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.hero-kicker {
  font-size: 11px;
  color: #70737c;
  letter-spacing: 0.32em;
  text-transform: uppercase;
}

.hero-title {
  margin-top: 14px;
  font-size: 64px;
  line-height: 1;
  font-weight: 800;
  letter-spacing: -0.04em;
  color: #f4f4f6;
}

.hero-divider {
  width: 140px;
  height: 2px;
  margin: 32px 0 24px;
  background: linear-gradient(
    90deg,
    rgba(99, 226, 183, 0.95) 0%,
    rgba(99, 226, 183, 0.2) 70%,
    transparent 100%
  );
}

.hero-subtitle {
  font-size: 13px;
  color: #8b8e97;
  letter-spacing: 0.24em;
  text-transform: uppercase;
}

.auth-surface {
  display: flex;
  flex-direction: column;
  padding: 24px 36px 36px;
}

.tab-header {
  position: relative;
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: end;
  border-bottom: 1px solid #1e1e24;
}

.tab-btn {
  height: 56px;
  border: none;
  outline: none;
  background: transparent;
  color: #8b8e97;
  font-size: 18px;
  font-weight: 500;
  letter-spacing: 0;
  cursor: pointer;
  z-index: 1;
  transition: color 0.3s ease;
  font-family:
    'Segoe UI',
    'Inter',
    'Helvetica Neue',
    Arial,
    sans-serif;
}

.tab-btn:hover {
  color: #d9dbe1;
}

.tab-btn.active {
  color: #f3f3f5;
}

.tab-slider {
  position: absolute;
  bottom: -1px;
  left: 0;
  width: 50%;
  height: 2px;
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  pointer-events: none;
}

.tab-slider::before {
  content: '';
  display: block;
  margin: 0 auto;
  width: 48px;
  height: 100%;
  background-color: #63e2b7;
  border-radius: 4px;
}

.tab-slider.login {
  transform: translateX(0);
}

.tab-slider.register {
  transform: translateX(100%);
}

.auth-content {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.form-shell {
  width: 100%;
  max-width: 340px;
  margin-top: 10px;
}

.auth-form,
.auth-form-logged {
  width: 100%;
}

.section-surface {
  display: flex;
  flex-direction: column;
  min-height: 248px;
  background-color: #18181c;
  border: 1px solid #1e1e24;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 12px 24px -12px rgba(0, 0, 0, 0.3);
}

.group-header {
  flex-shrink: 0;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px 28px 16px;
}

.title-wrapper {
  display: flex;
  align-items: center;
  gap: 12px;
}

.icon-box {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-account {
  background-color: #63e2b720;
  color: #63e2b7;
}

.icon-security {
  background-color: #c678dd20;
  color: #c678dd;
}

.group-title {
  margin: 0;
  font-size: 16px;
  font-weight: 500;
  color: #f0f0f0;
}

.header-action-btn {
  height: 32px;
  min-width: 88px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  padding: 0;
  justify-content: center;
}

.group-center {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 28px 24px;
  box-sizing: border-box;
}

.group-content {
  width: 100%;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.profile-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 48px;
  border-bottom: 1px solid #1e1e24;
  gap: 16px;
}

.profile-row:last-child {
  border-bottom: none;
}

.label {
  color: #8d909a;
  font-size: 13px;
  flex-shrink: 0;
}

.value {
  color: #f2f2f4;
  text-align: right;
}

.role-text {
  color: #f2f2f4;
}

.avatar-value {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  min-height: 40px;
}

.avatar-inline-image {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  object-fit: cover;
  display: block;
  background-color: #202028;
  border: 1px solid #2a2a34;
}

.avatar-empty {
  color: #8d909a;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  color: #b8bbc5;
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.action-row {
  display: flex;
  gap: 12px;
  margin-top: 32px;
  width: 100%;
}

.submit-btn {
  width: 100%;
  height: 44px;
  border-radius: 6px;
  font-size: 15px;
  font-weight: 500;
  letter-spacing: 0;
  font-family:
    'Segoe UI',
    'Inter',
    'Helvetica Neue',
    Arial,
    sans-serif;
}

:deep(.submit-btn.n-button .n-button__content) {
  justify-content: center;
  padding-left: 0;
  color: #ffffff !important;
  font-family:
    'Segoe UI',
    'Inter',
    'Helvetica Neue',
    Arial,
    sans-serif;
  font-weight: 500;
  letter-spacing: 0;
}

.fade-up-enter-active,
.fade-up-leave-active {
  transition:
    opacity 0.25s ease,
    transform 0.25s ease;
}

.fade-up-enter-from,
.fade-up-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

:deep(.n-form-item-label) {
  color: #8d909a !important;
  font-size: 13px !important;
  padding-bottom: 6px !important;
  font-family:
    'Segoe UI',
    'Inter',
    'Helvetica Neue',
    Arial,
    sans-serif;
}

:deep(.custom-input.n-input) {
  --n-border: 1px solid transparent !important;
  --n-border-hover: 1px solid transparent !important;
  --n-border-focus: 1px solid transparent !important;
  --n-box-shadow-focus: none !important;
  background-color: #1a1a20 !important;
  transition: background-color 0.2s;
  border-radius: 6px;
  padding: 4px 0;
}

:deep(.custom-input.n-input:hover),
:deep(.custom-input.n-input.n-input--focus),
:deep(.custom-input.n-input.n-input--stateful) {
  background-color: #26262d !important;
}

:deep(.custom-input .n-input__border),
:deep(.custom-input .n-input__state-border) {
  display: none !important;
  box-shadow: none !important;
}

:deep(.custom-input input) {
  caret-color: #ddd !important;
  color: #e0e0e0 !important;
  font-size: 14px;
  font-family:
    'Segoe UI',
    'Inter',
    'Helvetica Neue',
    Arial,
    sans-serif;
}

:deep(.n-button .n-base-loading) {
  color: #ffffff !important;
}

:deep(.n-button .n-base-loading svg) {
  color: #ffffff !important;
  fill: #ffffff !important;
}

:deep(.submit-btn.n-button),
:deep(.header-action-btn.n-button) {
  transition:
    background-color 0.3s ease,
    filter 0.3s ease !important;
}

:deep(.submit-btn.n-button:hover) {
  filter: brightness(1.1);
}

:deep(.header-action-btn.n-button .n-button__content) {
  justify-content: center;
}

@media (max-width: 1100px) {
  .account-body {
    overflow: auto;
  }
}
</style>