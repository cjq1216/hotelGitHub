# 前端现代化重构方案 — Vue 3 + Tailwind CSS

## 技术架构

```
┌─────────────────────────────────────────────────────────────┐
│                      浏览器                                  │
├─────────────────────────────────────────────────────────────┤
│  Vue 3 (CDN)          │  Tailwind CSS (CDN/Play CDN)       │
│  Vue Router 4 (CDN)   │  Axios (CDN)                       │
├─────────────────────────────────────────────────────────────┤
│  Jinja2 模板 (服务端渲染入口)                                 │
│  └── <div id="app"> Vue 挂载点 </div>                       │
├─────────────────────────────────────────────────────────────┤
│  Flask 后端 API (JSON 响应)                                  │
└─────────────────────────────────────────────────────────────┘
```

## 核心设计决策

1. **CDN 引入而非构建工具** — 保持服务端渲染集成，无需 Node.js 环境
2. **Vue 3 Composition API** — 现代化写法，更好的 TypeScript 支持
3. **Vue Router 处理页面导航** — 前端路由，无页面刷新
4. **Axios 统一 API 调用** — 替代分散的 jQuery AJAX
5. **Tailwind Play CDN** — 开发阶段快速迭代，生产可优化

---

## 目录结构

```
app/
├── templates/
│   ├── base.html              # 基础模板（引入所有 CDN 资源）
│   ├── app.html               # Vue 应用主入口（单页应用壳）
│   └── admin/                 # Flask-Admin 保持不变
├── static/
│   ├── css/
│   │   └── app.css            # 自定义样式（Tailwind 补充）
│   ├── js/
│   │   ├── app.js             # Vue 应用入口 + 路由配置
│   │   ├── api.js             # API 封装层（Axios 实例）
│   │   ├── store.js           # 简单状态管理（reactive）
│   │   └── components/        # Vue 组件
│   │       ├── Layout.vue     # 布局组件（导航栏+侧边栏）
│   │       ├── Home.vue       # 首页
│   │       ├── Login.vue      # 登录
│   │       ├── Register.vue   # 注册
│   │       ├── Checkin.vue    # 入住/退房
│   │       ├── Service.vue    # 服务请求
│   │       ├── ChangePassword.vue  # 修改密码
│   │       ├── Notice.vue     # 公告
│   │       ├── ServiceManage.vue   # 服务管理（清洁/医疗）
│   │       ├── Group.vue      # 团员管理
│   │       └── Error.vue      # 错误页
│   └── images/                # 图片资源
└── ...
```

---

## 详细实现方案

### 1. base.html — 基础模板

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{% block title %}酒店管理系统{% endblock %}</title>
    
    <!-- Tailwind CSS (Play CDN - 开发用) -->
    <script src="https://cdn.tailwindcss.com"></script>
    <script>
        tailwind.config = {
            theme: {
                extend: {
                    colors: {
                        primary: { 50: '#eff6ff', 100: '#dbeafe', 200: '#bfdbfe', 300: '#93c5fd', 400: '#60a5fa', 500: '#3b82f6', 600: '#2563eb', 700: '#1d4ed8', 800: '#1e40af', 900: '#1e3a8a' },
                        accent: { 50: '#f0fdf4', 100: '#dcfce7', 200: '#bbf7d0', 300: '#86efac', 400: '#4ade80', 500: '#22c55e', 600: '#16a34a', 700: '#15803d', 800: '#166534', 900: '#14532d' },
                    }
                }
            }
        }
    </script>
    
    <!-- 自定义样式 -->
    <link rel="stylesheet" href="{{ url_for('static', filename='css/app.css') }}">
    
    {% block extra_css %}{% endblock %}
</head>
<body class="bg-gray-50 min-h-screen">
    {% block body %}{% endblock %}
    
    <!-- Vue 3 -->
    <script src="https://unpkg.com/vue@3/dist/vue.global.prod.js"></script>
    <!-- Vue Router 4 -->
    <script src="https://unpkg.com/vue-router@4/dist/vue-router.global.prod.js"></script>
    <!-- Axios -->
    <script src="https://unpkg.com/axios/dist/axios.min.js"></script>
    
    <!-- 应用脚本 -->
    <script src="{{ url_for('static', filename='js/api.js') }}"></script>
    <script src="{{ url_for('static', filename='js/store.js') }}"></script>
    <script src="{{ url_for('static', filename='js/components/Layout.js') }}"></script>
    <script src="{{ url_for('static', filename='js/components/Home.js') }}"></script>
    <script src="{{ url_for('static', filename='js/components/Login.js') }}"></script>
    <script src="{{ url_for('static', filename='js/components/Register.js') }}"></script>
    <script src="{{ url_for('static', filename='js/components/Checkin.js') }}"></script>
    <script src="{{ url_for('static', filename='js/components/Service.js') }}"></script>
    <script src="{{ url_for('static', filename='js/components/ChangePassword.js') }}"></script>
    <script src="{{ url_for('static', filename='js/components/Notice.js') }}"></script>
    <script src="{{ url_for('static', filename='js/components/ServiceManage.js') }}"></script>
    <script src="{{ url_for('static', filename='js/components/Group.js') }}"></script>
    <script src="{{ url_for('static', filename='js/components/Error.js') }}"></script>
    <script src="{{ url_for('static', filename='js/app.js') }}"></script>
    
    {% block extra_js %}{% endblock %}
</body>
</html>
```

### 2. api.js — API 封装层

```javascript
// app/static/js/api.js

const api = axios.create({
    baseURL: '/api',
    timeout: 10000,
    headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
    }
});

// 请求拦截器 - 添加 CSRF Token
api.interceptors.request.use(config => {
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content;
    if (csrfToken) {
        config.headers['X-CSRFToken'] = csrfToken;
    }
    return config;
});

// 响应拦截器 - 统一错误处理
api.interceptors.response.use(
    response => response.data,
    error => {
        const msg = error.response?.data?.msg || '网络错误，请稍后重试';
        return Promise.reject({ error: true, msg });
    }
);

// API 方法
const authApi = {
    login: (data) => api.post('/login', data),
    register: (data) => api.post('/regist', data),
    logout: () => api.get('/logout'),
    changePassword: (data) => api.post('/changepw', data),
};

const hotelApi = {
    checkIn: () => api.post('/check_in'),
    checkOut: () => api.post('/check_out'),
    getService: () => api.get('/service'),
    submitService: (data) => api.post('/service', data),
    finishService: (id) => api.post(`/finish_service/${id}`),
    finishServiceMedical: (id) => api.post(`/finish_service_medical/${id}`),
};

const noticeApi = {
    getList: () => api.get('/notices'),
};

const groupApi = {
    getMembers: () => api.get('/group/members'),
    addMember: (data) => api.post('/regist', data),
};

const adminApi = {
    importUsers: (formData) => api.post('/enter', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
};
```

### 3. store.js — 状态管理

```javascript
// app/static/js/store.js

const { reactive, computed } = Vue;

const store = reactive({
    user: null,
    notices: [],
    services: [],
    groupMembers: [],
    rooms: [],
    
    // 计算属性
    get isLoggedIn() {
        return this.user !== null;
    },
    
    get isAdmin() {
        return this.user?.role === 10;
    },
    
    get isCleaner() {
        return this.user?.role === 1;
    },
    
    get isMedic() {
        return this.user?.role === 2;
    },
    
    get hasRoom() {
        return this.user?.hotel !== null;
    },
    
    // 方法
    setUser(user) {
        this.user = user;
    },
    
    setNotices(notices) {
        this.notices = notices;
    },
    
    setServices(services) {
        this.services = services;
    },
    
    setGroupMembers(members) {
        this.groupMembers = members;
    },
});
```

### 4. 组件实现示例

#### Layout.vue — 全局布局

```javascript
// app/static/js/components/Layout.js

const Layout = {
    template: `
        <div class="min-h-screen flex flex-col">
            <!-- 顶部导航栏 -->
            <nav class="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
                <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div class="flex justify-between h-16">
                        <!-- 左侧品牌 -->
                        <div class="flex items-center">
                            <router-link to="/" class="flex items-center space-x-3">
                                <div class="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center">
                                    <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
                                    </svg>
                                </div>
                                <span class="text-xl font-bold text-gray-800">酒店管理系统</span>
                            </router-link>
                        </div>
                        
                        <!-- 右侧用户信息 -->
                        <div class="flex items-center space-x-4">
                            <template v-if="store.isLoggedIn">
                                <div class="flex items-center space-x-3">
                                    <div class="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                                        <span class="text-primary-700 font-medium text-sm">{{ store.user?.name?.charAt(0) }}</span>
                                    </div>
                                    <span class="text-gray-700 font-medium">{{ store.user?.name }}</span>
                                    <button @click="handleLogout" class="text-gray-500 hover:text-red-600 transition-colors">
                                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
                                        </svg>
                                    </button>
                                </div>
                            </template>
                            <template v-else>
                                <router-link to="/login" class="text-gray-600 hover:text-primary-600 font-medium">登录</router-link>
                            </template>
                        </div>
                    </div>
                </div>
            </nav>
            
            <!-- 主内容区 -->
            <div class="flex-1 flex">
                <!-- 侧边栏 -->
                <aside v-if="store.isLoggedIn" class="w-64 bg-white border-r border-gray-200 min-h-[calc(100vh-4rem)] sticky top-16">
                    <nav class="p-4 space-y-1">
                        <router-link v-for="item in menuItems" :key="item.path" :to="item.path"
                            class="flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200"
                            :class="isActive(item.path) ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'">
                            <component :is="item.icon" class="w-5 h-5"/>
                            <span class="font-medium">{{ item.name }}</span>
                        </router-link>
                    </nav>
                </aside>
                
                <!-- 页面内容 -->
                <main class="flex-1 p-6">
                    <slot></slot>
                </main>
            </div>
        </div>
    `,
    
    setup() {
        const route = VueRouter.useRoute();
        
        const menuItems = Vue.computed(() => {
            const items = [
                { path: '/', name: '首页', icon: 'HomeIcon', roles: [0, 1, 2, 10] },
                { path: '/checkin', name: '入住/退房', icon: 'CheckInIcon', roles: [0] },
                { path: '/service', name: '服务请求', icon: 'ServiceIcon', roles: [0], requireRoom: true },
                { path: '/notice', name: '公告', icon: 'NoticeIcon', roles: [0, 1, 2, 10] },
                { path: '/change-password', name: '修改密码', icon: 'KeyIcon', roles: [0, 1, 2, 10] },
                { path: '/manage/clean', name: '清洁管理', icon: 'CleanIcon', roles: [1, 10] },
                { path: '/manage/medical', name: '医疗管理', icon: 'MedicalIcon', roles: [2, 10] },
                { path: '/group', name: '团员管理', icon: 'GroupIcon', roles: [0] },
            ];
            
            return items.filter(item => {
                if (!item.roles.includes(store.user?.role)) return false;
                if (item.requireRoom && !store.hasRoom) return false;
                return true;
            });
        });
        
        const isActive = (path) => {
            if (path === '/') return route.path === '/';
            return route.path.startsWith(path);
        };
        
        const handleLogout = async () => {
            try {
                await authApi.logout();
                store.setUser(null);
                router.push('/login');
            } catch (error) {
                console.error('Logout failed:', error);
            }
        };
        
        return { store, menuItems, isActive, handleLogout };
    }
};
```

#### Login.vue — 登录页

```javascript
// app/static/js/components/Login.js

const Login = {
    template: `
        <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-primary-100 py-12 px-4 sm:px-6 lg:px-8">
            <div class="max-w-md w-full space-y-8">
                <!-- Logo 和标题 -->
                <div class="text-center">
                    <div class="mx-auto w-16 h-16 bg-gradient-to-br from-primary-500 to-primary-700 rounded-2xl flex items-center justify-center shadow-lg">
                        <svg class="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
                        </svg>
                    </div>
                    <h2 class="mt-6 text-3xl font-bold text-gray-900">欢迎回来</h2>
                    <p class="mt-2 text-gray-600">请登录您的账户</p>
                </div>
                
                <!-- 登录表单 -->
                <form @submit.prevent="handleLogin" class="mt-8 space-y-6 bg-white p-8 rounded-2xl shadow-xl">
                    <div v-if="error" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                        {{ error }}
                    </div>
                    
                    <div class="space-y-4">
                        <div>
                            <label for="id_card" class="block text-sm font-medium text-gray-700 mb-2">身份证号</label>
                            <div class="relative">
                                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <svg class="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
                                    </svg>
                                </div>
                                <input id="id_card" v-model="form.id_card" type="text" required
                                    class="appearance-none rounded-lg block w-full pl-10 pr-3 py-3 border border-gray-300 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                    placeholder="请输入身份证号">
                            </div>
                        </div>
                        
                        <div>
                            <label for="password" class="block text-sm font-medium text-gray-700 mb-2">密码</label>
                            <div class="relative">
                                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <svg class="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                                    </svg>
                                </div>
                                <input id="password" v-model="form.password" type="password" required
                                    class="appearance-none rounded-lg block w-full pl-10 pr-3 py-3 border border-gray-300 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                    placeholder="请输入密码">
                            </div>
                        </div>
                    </div>
                    
                    <button type="submit" :disabled="loading"
                        class="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                        <svg v-if="loading" class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        {{ loading ? '登录中...' : '登录' }}
                    </button>
                    
                    <div class="text-center">
                        <span class="text-gray-600">还没有账户？</span>
                        <router-link to="/register" class="font-medium text-primary-600 hover:text-primary-500 ml-1">立即注册</router-link>
                    </div>
                </form>
            </div>
        </div>
    `,
    
    setup() {
        const router = VueRouter.useRouter();
        const form = Vue.reactive({ id_card: '', password: '' });
        const loading = Vue.ref(false);
        const error = Vue.ref('');
        
        const handleLogin = async () => {
            loading.value = true;
            error.value = '';
            
            try {
                const data = await authApi.login(form);
                if (data.error) {
                    error.value = data.msg;
                } else {
                    // 获取用户信息并存储
                    await store.fetchUser();
                    router.push('/');
                }
            } catch (err) {
                error.value = err.msg || '登录失败';
            } finally {
                loading.value = false;
            }
        };
        
        return { form, loading, error, handleLogin };
    }
};
```

#### Checkin.vue — 入住/退房

```javascript
// app/static/js/components/Checkin.js

const Checkin = {
    template: `
        <Layout>
            <div class="max-w-2xl mx-auto">
                <h1 class="text-2xl font-bold text-gray-900 mb-6">入住/退房</h1>
                
                <!-- 已入住状态 -->
                <div v-if="store.hasRoom" class="bg-white rounded-2xl shadow-xl overflow-hidden">
                    <div class="bg-gradient-to-r from-green-500 to-green-600 px-6 py-4">
                        <div class="flex items-center justify-between">
                            <div class="flex items-center space-x-3">
                                <div class="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                                    <svg class="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                                    </svg>
                                </div>
                                <div>
                                    <h2 class="text-xl font-bold text-white">已入住</h2>
                                    <p class="text-green-100">您当前的房间信息</p>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="p-6">
                        <div class="text-center py-8">
                            <div class="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-4">
                                <svg class="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
                                </svg>
                            </div>
                            <h3 class="text-3xl font-bold text-gray-900 mb-2">
                                {{ store.user.hotel.block }}栋 {{ store.user.hotel.room }}号房
                            </h3>
                            <p class="text-gray-500">
                                入住时间：{{ formatDate(store.user.checkin_time) }}
                            </p>
                        </div>
                        
                        <button @click="handleCheckout" :disabled="loading"
                            class="w-full py-3 px-4 bg-red-500 hover:bg-red-600 text-white font-medium rounded-lg transition-colors disabled:opacity-50">
                            {{ loading ? '处理中...' : '立即退房' }}
                        </button>
                    </div>
                </div>
                
                <!-- 未入住状态 -->
                <div v-else class="bg-white rounded-2xl shadow-xl overflow-hidden">
                    <div class="p-8 text-center">
                        <div class="inline-flex items-center justify-center w-20 h-20 bg-gray-100 rounded-full mb-4">
                            <svg class="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z"/>
                            </svg>
                        </div>
                        <h3 class="text-2xl font-bold text-gray-900 mb-2">还没有入住</h3>
                        <p class="text-gray-500 mb-6">点击下方按钮申请入住</p>
                        
                        <button @click="handleCheckin" :disabled="loading"
                            class="py-3 px-8 bg-primary-500 hover:bg-primary-600 text-white font-medium rounded-lg transition-colors disabled:opacity-50">
                            {{ loading ? '处理中...' : '申请入住' }}
                        </button>
                    </div>
                </div>
                
                <!-- 错误提示 -->
                <div v-if="error" class="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                    {{ error }}
                </div>
            </div>
        </Layout>
    `,
    
    setup() {
        const loading = Vue.ref(false);
        const error = Vue.ref('');
        
        const formatDate = (dateStr) => {
            if (!dateStr) return '未知';
            return new Date(dateStr).toLocaleString('zh-CN');
        };
        
        const handleCheckin = async () => {
            loading.value = true;
            error.value = '';
            try {
                const data = await hotelApi.checkIn();
                if (data.error) {
                    error.value = data.msg;
                } else {
                    await store.fetchUser();
                    showToast('入住成功！', 'success');
                }
            } catch (err) {
                error.value = err.msg;
            } finally {
                loading.value = false;
            }
        };
        
        const handleCheckout = async () => {
            if (!confirm('确定要退房吗？')) return;
            
            loading.value = true;
            error.value = '';
            try {
                const data = await hotelApi.checkOut();
                if (data.error) {
                    error.value = data.msg;
                } else {
                    await store.fetchUser();
                    showToast('退房成功！', 'success');
                }
            } catch (err) {
                error.value = err.msg;
            } finally {
                loading.value = false;
            }
        };
        
        return { store, loading, error, formatDate, handleCheckin, handleCheckout };
    }
};
```

#### app.js — Vue 应用入口

```javascript
// app/static/js/app.js

const { createApp } = Vue;
const { createRouter, createWebHistory } = VueRouter;

// 路由配置
const routes = [
    { path: '/', component: Home, meta: { requiresAuth: true } },
    { path: '/login', component: Login, meta: { guest: true } },
    { path: '/register', component: Register, meta: { guest: true } },
    { path: '/checkin', component: Checkin, meta: { requiresAuth: true } },
    { path: '/service', component: Service, meta: { requiresAuth: true } },
    { path: '/change-password', component: ChangePassword, meta: { requiresAuth: true } },
    { path: '/notice', component: Notice, meta: { requiresAuth: true } },
    { path: '/manage/clean', component: ServiceManage, meta: { requiresAuth: true, type: 'clean' } },
    { path: '/manage/medical', component: ServiceManage, meta: { requiresAuth: true, type: 'medical' } },
    { path: '/group', component: Group, meta: { requiresAuth: true } },
    { path: '/:pathMatch(.*)*', component: Error },
];

const router = createRouter({
    history: createWebHistory(),
    routes,
});

// 路由守卫
router.beforeEach(async (to, from, next) => {
    // 如果用户信息未加载，尝试获取
    if (!store.user && to.meta.requiresAuth) {
        try {
            await store.fetchUser();
        } catch {
            // 未登录，重定向到登录页
            return next('/login');
        }
    }
    
    // 已登录用户不能访问登录/注册页
    if (store.user && to.meta.guest) {
        return next('/');
    }
    
    // 需要认证的页面
    if (to.meta.requiresAuth && !store.user) {
        return next('/login');
    }
    
    next();
});

// 创建 Vue 应用
const app = createApp({
    template: '<router-view/>'
});

// 全局方法
app.config.globalProperties.$toast = showToast;

// 注册全局组件
app.component('Layout', Layout);

// 使用路由
app.use(router);

// 挂载应用
app.mount('#app');

// Toast 通知函数
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-lg text-white font-medium transform transition-all duration-300 translate-x-full`;
    toast.className += type === 'success' ? ' bg-green-500' : ' bg-red-500';
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    // 动画显示
    setTimeout(() => toast.classList.remove('translate-x-full'), 10);
    
    // 3秒后移除
    setTimeout(() => {
        toast.classList.add('translate-x-full');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
```

---

## 需要的后端 API 修改

| 当前状态 | 需要修改 |
|---------|---------|
| `/api/login` 返回 redirect/flash | 改为返回 JSON `{"error": bool, "msg": str, "user": {...}}` |
| `/api/regist` 返回 redirect/flash | 改为返回 JSON |
| `/api/changepw` 返回 redirect/flash | 改为返回 JSON |
| 无获取用户信息接口 | 新增 `GET /api/user/info` 返回当前用户信息 |
| 无公告列表接口 | 新增 `GET /api/notices` 返回公告列表 JSON |
| 无清洁/医疗列表接口 | 新增 `GET /api/service/list` 返回服务列表 JSON |
| 无团员列表接口 | 新增 `GET /api/group/members` 返回团员列表 JSON |
| `/api/finish_service/{id}` 不存在 | 新增此路由 |
| `/api/finish_service_medical/{id}` 不存在 | 新增此路由 |

---

## 样式设计规范

### 颜色主题
- **主色 (Primary)**: #3b82f6 (蓝色) — 用于按钮、链接、强调
- **成功色**: #22c55e (绿色) — 用于成功状态、已入住
- **警告色**: #f59e0b (橙色) — 用于待处理状态
- **危险色**: #ef4444 (红色) — 用于删除、退房
- **中性色**: gray-50 到 gray-900 — 用于背景、文字

### 组件样式
- **卡片**: 白色背景，圆角 16px，柔和阴影
- **按钮**: 圆角 8px，过渡动画，hover 效果
- **输入框**: 圆角 8px，focus 时蓝色边框
- **表格**: 斑马纹，hover 高亮

### 响应式断点
- **移动端**: < 640px — 单列布局，侧边栏隐藏
- **平板**: 640px - 1024px — 侧边栏可折叠
- **桌面**: > 1024px — 完整侧边栏

---

## 实施步骤

### 第 1 步：创建基础文件
1. 创建 `app/templates/base.html` — 引入 CDN 资源
2. 创建 `app/templates/app.html` — Vue 应用入口
3. 创建 `app/static/js/api.js` — API 封装
4. 创建 `app/static/js/store.js` — 状态管理

### 第 2 步：创建组件文件
1. 创建 Layout 组件
2. 创建 Login/Register 组件
3. 创建 Home/Checkin/Service 组件
4. 创建其他页面组件

### 第 3 步：创建应用入口
1. 创建 `app/static/js/app.js` — 路由和应用初始化
2. 创建 `app/static/css/app.css` — 自定义样式

### 第 4 步：修改后端 API
1. 修改登录/注册/修改密码接口为 JSON 响应
2. 新增用户信息接口
3. 新增列表数据接口

### 第 5 步：修改路由
1. 修改 `app/route/user.py` — 返回 app.html 模板
2. 测试所有功能

---

## 文件清单

| 文件 | 说明 | 新建/修改 |
|------|------|----------|
| `app/templates/base.html` | 基础模板 | 新建 |
| `app/templates/app.html` | Vue 应用入口 | 新建 |
| `app/static/js/api.js` | API 封装 | 新建 |
| `app/static/js/store.js` | 状态管理 | 新建 |
| `app/static/js/app.js` | 应用入口 | 新建 |
| `app/static/css/app.css` | 自定义样式 | 新建 |
| `app/static/js/components/*.js` | Vue 组件 | 新建 |
| `app/route/user.py` | 路由修改 | 修改 |
| `app/api/__init__.py` | API 修改 | 修改 |

---

*完成时间预估: 5-7天*
