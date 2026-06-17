// app/static/js/app.js

const { createApp, ref, onMounted, watch, nextTick } = Vue;
const { createRouter, createWebHistory, useRouter, useRoute } = VueRouter;

// ==================== 组件定义 ====================

const Layout = {
    template: `
        <div class="min-h-screen flex flex-col">
            <nav class="bg-white shadow-sm border-b border-gray-100 sticky top-0 z-50">
                <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div class="flex justify-between h-16">
                        <div class="flex items-center">
                            <button @click="toggleSidebar" class="md:hidden p-2 rounded-lg hover:bg-gray-100">
                                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/></svg>
                            </button>
                            <router-link to="/" class="flex items-center space-x-3 ml-2">
                                <div class="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center shadow-lg">
                                    <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
                                </div>
                                <span class="text-xl font-bold bg-gradient-to-r from-primary-600 to-primary-800 bg-clip-text text-transparent">酒店管理系统</span>
                            </router-link>
                        </div>
                        <div class="flex items-center space-x-4">
                            <template v-if="store.isLoggedIn">
                                <div class="flex items-center space-x-3">
                                    <router-link to="/profile" class="flex items-center space-x-2 hover:bg-gray-50 rounded-lg px-2 py-1 transition-colors">
                                        <div class="w-9 h-9 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center shadow">
                                            <span class="text-white font-medium text-sm">{{ store.user?.name?.charAt(0) }}</span>
                                        </div>
                                        <span class="text-gray-700 font-medium hidden sm:block">{{ store.user?.name }}</span>
                                    </router-link>
                                    <span class="text-xs px-2 py-1 rounded-full" :class="roleBadgeClass">{{ roleName }}</span>
                                    <button @click="handleLogout" class="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all" title="退出登录">
                                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
                                    </button>
                                </div>
                            </template>
                            <template v-else>
                                <router-link to="/login" class="btn btn-primary">登录</router-link>
                            </template>
                        </div>
                    </div>
                </div>
            </nav>
            <div class="flex-1 flex">
                <aside v-if="store.isLoggedIn" :class="{'translate-x-0': sidebarOpen, '-translate-x-full md:translate-x-0': !sidebarOpen}"
                    class="sidebar fixed md:sticky top-16 h-[calc(100vh-64px)] z-40 transition-transform duration-300">
                    <nav class="p-4 space-y-1">
                        <div v-for="group in menuGroups" :key="group.label" class="mb-4">
                            <p class="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">{{ group.label }}</p>
                            <router-link v-for="item in group.items" :key="item.path" :to="item.path"
                                class="sidebar-item" :class="{'active': isActive(item.path)}"
                                @click="sidebarOpen = false">
                                <span v-html="item.icon"></span>
                                <span>{{ item.name }}</span>
                            </router-link>
                        </div>
                    </nav>
                </aside>
                <div v-if="sidebarOpen" class="fixed inset-0 bg-black bg-opacity-50 z-30 md:hidden" @click="sidebarOpen = false"></div>
                <main class="flex-1 p-4 md:p-6 overflow-auto">
                    <slot></slot>
                </main>
            </div>
        </div>
    `,
    setup() {
        const router = useRouter();
        const route = useRoute();
        const sidebarOpen = ref(false);

        const allMenuItems = [
            { path: '/', name: '首页', icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>', roles: [0, 1, 2, 10], group: '通用' },
            { path: '/checkin', name: '入住/退房', icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z"/></svg>', roles: [0], group: '住客' },
            { path: '/service', name: '服务请求', icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>', roles: [0], requireRoom: true, group: '住客' },
            { path: '/service-history', name: '服务记录', icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>', roles: [0, 1, 2], group: '住客' },
            { path: '/notice', name: '公告', icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>', roles: [0, 1, 2, 10], group: '通用' },
            { path: '/change-password', name: '修改密码', icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"/></svg>', roles: [0, 1, 2, 10], group: '通用' },
            { path: '/manage/clean', name: '清洁管理', icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>', roles: [1, 10], group: '工作' },
            { path: '/cleaner', name: '清洁工作台', icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>', roles: [1], group: '工作' },
            { path: '/manage/medical', name: '医疗管理', icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>', roles: [2, 10], group: '工作' },
            { path: '/group', name: '团员管理', icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg>', roles: [0], group: '住客' },
            { path: '/admin/dashboard', name: '数据总览', icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>', roles: [10], group: '管理' },
            { path: '/admin/users', name: '用户管理', icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg>', roles: [10], group: '管理' },
            { path: '/admin/rooms', name: '房间管理', icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>', roles: [10], group: '管理' },
            { path: '/admin/notices', name: '公告管理', icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z"/></svg>', roles: [10], group: '管理' },
            { path: '/admin/services', name: '服务记录', icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/></svg>', roles: [10], group: '管理' },
        ];

        const menuGroups = computed(() => {
            const role = store.user?.role;
            const groups = {};
            allMenuItems.forEach(item => {
                if (!item.roles.includes(role)) return;
                if (item.requireRoom && !store.hasRoom) return;
                if (!groups[item.group]) groups[item.group] = { label: item.group, items: [] };
                groups[item.group].items.push(item);
            });
            return Object.values(groups);
        });

        const isActive = (path) => {
            if (path === '/') return route.path === '/';
            return route.path.startsWith(path);
        };

        const toggleSidebar = () => { sidebarOpen.value = !sidebarOpen.value; };
        const handleLogout = async () => { await store.logout(); router.push('/login'); };

        const roleMap = { 0: '住客', 1: '清洁工', 2: '医务人员', 10: '管理员' };
        const roleName = computed(() => roleMap[store.user?.role] || '未知');
        const roleBadgeClass = computed(() => {
            const cls = { 0: 'bg-blue-100 text-blue-700', 1: 'bg-green-100 text-green-700', 2: 'bg-red-100 text-red-700', 10: 'bg-purple-100 text-purple-700' };
            return cls[store.user?.role] || 'bg-gray-100 text-gray-700';
        });

        return { store, menuGroups, sidebarOpen, isActive, toggleSidebar, handleLogout, roleName, roleBadgeClass };
    }
};

// ==================== 登录 ====================
const Login = {
    template: `
        <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 via-white to-blue-50 py-12 px-4">
            <div class="max-w-md w-full">
                <div class="text-center mb-8">
                    <div class="inline-flex w-20 h-20 bg-gradient-to-br from-primary-500 to-primary-700 rounded-2xl items-center justify-center shadow-xl mb-4">
                        <svg class="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
                    </div>
                    <h1 class="text-3xl font-bold text-gray-900">欢迎回来</h1>
                    <p class="text-gray-500 mt-2">请登录您的账户</p>
                </div>
                <div class="card p-8">
                    <div v-if="error" class="mb-4 p-4 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">{{ error }}</div>
                    <form @submit.prevent="handleLogin" class="space-y-5">
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-2">身份证号</label>
                            <input v-model="form.id_card" type="text" required class="input" placeholder="请输入身份证号">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-2">密码</label>
                            <input v-model="form.password" type="password" required class="input" placeholder="请输入密码">
                        </div>
                        <button type="submit" :disabled="loading" class="btn btn-primary w-full py-3">
                            <span v-if="loading" class="spinner w-5 h-5 border-2 mr-2"></span>
                            {{ loading ? '登录中...' : '登录' }}
                        </button>
                    </form>
                    <div class="mt-6 text-center text-sm">
                        <span class="text-gray-500">还没有账户？</span>
                        <router-link to="/register" class="text-primary-600 hover:text-primary-700 font-medium ml-1">立即注册</router-link>
                    </div>
                </div>
            </div>
        </div>
    `,
    setup() {
        const router = useRouter();
        const form = reactive({ id_card: '', password: '' });
        const loading = ref(false);
        const error = ref('');
        const handleLogin = async () => {
            loading.value = true; error.value = '';
            try {
                const data = await api.post('/login', JSON.stringify(form), { headers: { 'Content-Type': 'application/json' } });
                if (data.error) { error.value = data.msg; }
                else { store.setUser(data.user); showToast('登录成功'); router.push('/'); }
            } catch (e) { error.value = e.msg || '登录失败'; }
            finally { loading.value = false; }
        };
        return { form, loading, error, handleLogin };
    }
};

// ==================== 注册 ====================
const Register = {
    template: `
        <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 via-white to-blue-50 py-12 px-4">
            <div class="max-w-md w-full">
                <div class="text-center mb-8">
                    <div class="inline-flex w-20 h-20 bg-gradient-to-br from-green-500 to-green-700 rounded-2xl items-center justify-center shadow-xl mb-4">
                        <svg class="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/></svg>
                    </div>
                    <h1 class="text-3xl font-bold text-gray-900">用户注册</h1>
                    <p class="text-gray-500 mt-2">创建您的账户</p>
                </div>
                <div class="card p-8">
                    <div v-if="error" class="mb-4 p-4 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">{{ error }}</div>
                    <form @submit.prevent="handleRegister" class="space-y-4">
                        <div class="grid grid-cols-2 gap-4">
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">姓名 <span class="text-red-500">*</span></label><input v-model="form.name" type="text" required class="input" placeholder="请输入姓名"></div>
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">手机号 <span class="text-red-500">*</span></label><input v-model="form.phone" type="tel" required class="input" placeholder="请输入手机号"></div>
                        </div>
                        <div><label class="block text-sm font-medium text-gray-700 mb-1">身份证号 <span class="text-red-500">*</span></label><input v-model="form.id_card" type="text" required class="input" placeholder="请输入18位身份证号"></div>
                        <div><label class="block text-sm font-medium text-gray-700 mb-1">团号</label><input v-model="form.group_number" type="text" class="input" placeholder="选填"></div>
                        <div class="grid grid-cols-2 gap-4">
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">密码 <span class="text-red-500">*</span></label><input v-model="form.password" type="password" required class="input" placeholder="至少6位"></div>
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">确认密码 <span class="text-red-500">*</span></label><input v-model="form.confirm_password" type="password" required class="input" placeholder="再次输入密码"></div>
                        </div>
                        <button type="submit" :disabled="loading" class="btn btn-primary w-full py-3 mt-2">
                            <span v-if="loading" class="spinner w-5 h-5 border-2 mr-2"></span>
                            {{ loading ? '注册中...' : '注册' }}
                        </button>
                    </form>
                    <div class="mt-6 text-center text-sm">
                        <span class="text-gray-500">已有账户？</span>
                        <router-link to="/login" class="text-primary-600 hover:text-primary-700 font-medium ml-1">立即登录</router-link>
                    </div>
                </div>
            </div>
        </div>
    `,
    setup() {
        const router = useRouter();
        const form = reactive({ name: '', phone: '', id_card: '', group_number: '', password: '', confirm_password: '' });
        const loading = ref(false);
        const error = ref('');
        const handleRegister = async () => {
            error.value = '';
            if (form.password !== form.confirm_password) { error.value = '两次输入的密码不一致'; return; }
            loading.value = true;
            try {
                const data = await api.post('/regist', JSON.stringify(form), { headers: { 'Content-Type': 'application/json' } });
                if (data.error) { error.value = data.msg; }
                else { store.setUser(data.user); showToast('注册成功'); router.push('/'); }
            } catch (e) { error.value = e.msg || '注册失败'; }
            finally { loading.value = false; }
        };
        return { form, loading, error, handleRegister };
    }
};

// ==================== 首页 ====================
const Home = {
    template: `
        <Layout>
            <div class="fade-in">
                <h1 class="text-2xl font-bold text-gray-900 mb-6">欢迎回来，{{ store.user?.name }}</h1>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                    <div class="card bg-gradient-to-br from-primary-500 to-primary-600 text-white p-6">
                        <div class="flex items-center justify-between">
                            <div>
                                <p class="text-primary-100 text-sm">我的房间</p>
                                <p class="text-2xl font-bold mt-1">{{ store.hasRoom ? store.user.hotel.block + '栋 ' + store.user.hotel.room + '号' : '未入住' }}</p>
                            </div>
                            <div class="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
                                <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
                            </div>
                        </div>
                    </div>
                    <div class="card bg-gradient-to-br from-green-500 to-green-600 text-white p-6">
                        <div class="flex items-center justify-between">
                            <div>
                                <p class="text-green-100 text-sm">团号</p>
                                <p class="text-2xl font-bold mt-1">{{ store.user?.group_number || '无' }}</p>
                            </div>
                            <div class="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
                                <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                            </div>
                        </div>
                    </div>
                    <div class="card bg-gradient-to-br from-amber-500 to-amber-600 text-white p-6">
                        <div class="flex items-center justify-between">
                            <div>
                                <p class="text-amber-100 text-sm">账户状态</p>
                                <p class="text-2xl font-bold mt-1">{{ store.hasRoom ? '已入住' : '未入住' }}</p>
                            </div>
                            <div class="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
                                <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div class="card p-6">
                        <h3 class="text-lg font-semibold text-gray-900 mb-4">快捷操作</h3>
                        <div class="space-y-3">
                            <router-link v-if="!store.hasRoom" to="/checkin" class="block p-4 bg-primary-50 hover:bg-primary-100 rounded-xl transition-colors">
                                <div class="flex items-center space-x-3">
                                    <div class="w-10 h-10 bg-primary-500 rounded-lg flex items-center justify-center"><svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"/></svg></div>
                                    <div><p class="font-medium text-gray-900">申请入住</p><p class="text-sm text-gray-500">点击申请房间入住</p></div>
                                </div>
                            </router-link>
                            <router-link v-if="store.hasRoom" to="/service" class="block p-4 bg-green-50 hover:bg-green-100 rounded-xl transition-colors">
                                <div class="flex items-center space-x-3">
                                    <div class="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center"><svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg></div>
                                    <div><p class="font-medium text-gray-900">请求服务</p><p class="text-sm text-gray-500">提交清洁或医疗请求</p></div>
                                </div>
                            </router-link>
                            <router-link v-if="store.hasRoom" to="/service-history" class="block p-4 bg-amber-50 hover:bg-amber-100 rounded-xl transition-colors">
                                <div class="flex items-center space-x-3">
                                    <div class="w-10 h-10 bg-amber-500 rounded-lg flex items-center justify-center"><svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg></div>
                                    <div><p class="font-medium text-gray-900">服务记录</p><p class="text-sm text-gray-500">查看历史服务请求</p></div>
                                </div>
                            </router-link>
                            <router-link to="/notice" class="block p-4 bg-amber-50 hover:bg-amber-100 rounded-xl transition-colors">
                                <div class="flex items-center space-x-3">
                                    <div class="w-10 h-10 bg-amber-500 rounded-lg flex items-center justify-center"><svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg></div>
                                    <div><p class="font-medium text-gray-900">查看公告</p><p class="text-sm text-gray-500">查看最新通知</p></div>
                                </div>
                            </router-link>
                        </div>
                    </div>
                    <div class="card p-6">
                        <h3 class="text-lg font-semibold text-gray-900 mb-4">房间信息</h3>
                        <template v-if="store.hasRoom">
                            <div class="space-y-4">
                                <div class="flex justify-between items-center p-4 bg-gray-50 rounded-xl"><span class="text-gray-600">楼栋</span><span class="font-semibold text-gray-900">{{ store.user.hotel.block }}栋</span></div>
                                <div class="flex justify-between items-center p-4 bg-gray-50 rounded-xl"><span class="text-gray-600">房间号</span><span class="font-semibold text-gray-900">{{ store.user.hotel.room }}号</span></div>
                                <div class="flex justify-between items-center p-4 bg-gray-50 rounded-xl"><span class="text-gray-600">入住时间</span><span class="font-semibold text-gray-900">{{ store.user.checkin_time || '未知' }}</span></div>
                            </div>
                        </template>
                        <template v-else>
                            <div class="text-center py-8">
                                <svg class="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
                                <p class="text-gray-500">尚未入住</p>
                                <router-link to="/checkin" class="btn btn-primary mt-4">立即入住</router-link>
                            </div>
                        </template>
                    </div>
                </div>
            </div>
        </Layout>
    `,
    setup() { return { store }; }
};

// ==================== 入住/退房 ====================
const Checkin = {
    template: `
        <Layout>
            <div class="max-w-2xl mx-auto">
                <h1 class="text-2xl font-bold text-gray-900 mb-6">入住/退房</h1>
                <div v-if="store.hasRoom" class="card overflow-hidden">
                    <div class="bg-gradient-to-r from-green-500 to-green-600 p-6">
                        <div class="flex items-center space-x-4">
                            <div class="w-14 h-14 bg-white bg-opacity-20 rounded-full flex items-center justify-center"><svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg></div>
                            <div><h2 class="text-xl font-bold text-white">已入住</h2><p class="text-green-100">您当前的房间信息</p></div>
                        </div>
                    </div>
                    <div class="p-6 text-center">
                        <div class="inline-flex items-center justify-center w-24 h-24 bg-green-100 rounded-full mb-4"><svg class="w-12 h-12 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg></div>
                        <h3 class="text-3xl font-bold text-gray-900 mb-2">{{ store.user.hotel.block }}栋 {{ store.user.hotel.room }}号房</h3>
                        <p class="text-gray-500 mb-6">入住时间：{{ store.user.checkin_time }}</p>
                        <button @click="handleCheckout" :disabled="loading" class="btn btn-danger px-8 py-3">{{ loading ? '处理中...' : '立即退房' }}</button>
                    </div>
                </div>
                <div v-else class="card p-8 text-center">
                    <div class="inline-flex items-center justify-center w-24 h-24 bg-gray-100 rounded-full mb-4"><svg class="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z"/></svg></div>
                    <h3 class="text-2xl font-bold text-gray-900 mb-2">还没有入住</h3>
                    <p class="text-gray-500 mb-6">点击下方按钮申请入住</p>
                    <button @click="handleCheckin" :disabled="loading" class="btn btn-primary px-8 py-3">{{ loading ? '处理中...' : '申请入住' }}</button>
                </div>
                <div v-if="error" class="mt-4 p-4 bg-red-50 border border-red-200 text-red-600 rounded-lg">{{ error }}</div>
            </div>
        </Layout>
    `,
    setup() {
        const loading = ref(false); const error = ref('');
        const handleCheckin = async () => {
            loading.value = true; error.value = '';
            try { const data = await api.post('/check_in'); if (data.error) error.value = data.msg; else { await store.fetchUser(); showToast('入住成功！'); } }
            catch (e) { error.value = e.msg; } finally { loading.value = false; }
        };
        const handleCheckout = async () => {
            if (!confirm('确定要退房吗？')) return;
            loading.value = true; error.value = '';
            try { const data = await api.post('/check_out'); if (data.error) error.value = data.msg; else { await store.fetchUser(); showToast('退房成功！'); } }
            catch (e) { error.value = e.msg; } finally { loading.value = false; }
        };
        return { store, loading, error, handleCheckin, handleCheckout };
    }
};

// ==================== 服务请求 ====================
const Service = {
    template: `
        <Layout>
            <div class="max-w-2xl mx-auto">
                <h1 class="text-2xl font-bold text-gray-900 mb-6">服务请求</h1>
                <template v-if="store.hasRoom">
                    <div class="card p-6">
                        <h3 class="text-lg font-semibold text-gray-900 mb-4">提交新请求</h3>
                        <div v-if="error" class="mb-4 p-4 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">{{ error }}</div>
                        <form @submit.prevent="handleSubmit" class="space-y-4">
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-2">服务类型</label>
                                <div class="flex space-x-4">
                                    <label class="flex items-center p-4 border-2 rounded-xl cursor-pointer transition-all" :class="{'border-primary-500 bg-primary-50': form.type === '1', 'border-gray-200 hover:border-gray-300': form.type !== '1'}">
                                        <input type="radio" v-model="form.type" value="1" class="sr-only">
                                        <div class="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mr-3"><svg class="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg></div>
                                        <span class="font-medium text-gray-900">清洁服务</span>
                                    </label>
                                    <label class="flex items-center p-4 border-2 rounded-xl cursor-pointer transition-all" :class="{'border-primary-500 bg-primary-50': form.type === '2', 'border-gray-200 hover:border-gray-300': form.type !== '2'}">
                                        <input type="radio" v-model="form.type" value="2" class="sr-only">
                                        <div class="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center mr-3"><svg class="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg></div>
                                        <span class="font-medium text-gray-900">医疗服务</span>
                                    </label>
                                </div>
                            </div>
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-2">服务内容</label>
                                <textarea v-model="form.content" rows="4" required class="input" placeholder="请描述您的需求..."></textarea>
                            </div>
                            <button type="submit" :disabled="loading" class="btn btn-primary w-full py-3">{{ loading ? '提交中...' : '提交请求' }}</button>
                        </form>
                    </div>
                </template>
                <template v-else>
                    <div class="card p-8 text-center">
                        <div class="inline-flex items-center justify-center w-16 h-16 bg-amber-100 rounded-full mb-4"><svg class="w-8 h-8 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg></div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">尚未入住</h3>
                        <p class="text-gray-500 mb-4">您需要先入住才能提交服务请求</p>
                        <router-link to="/checkin" class="btn btn-primary">去入住</router-link>
                    </div>
                </template>
            </div>
        </Layout>
    `,
    setup() {
        const form = reactive({ type: '1', content: '' }); const loading = ref(false); const error = ref('');
        const handleSubmit = async () => {
            loading.value = true; error.value = '';
            try { const data = await api.post('/service', JSON.stringify(form), { headers: { 'Content-Type': 'application/json' } }); if (data.error) error.value = data.msg; else { showToast('服务请求已提交！'); form.content = ''; } }
            catch (e) { error.value = e.msg; } finally { loading.value = false; }
        };
        return { store, form, loading, error, handleSubmit };
    }
};

// ==================== 修改密码 ====================
const ChangePassword = {
    template: `
        <Layout>
            <div class="max-w-md mx-auto">
                <h1 class="text-2xl font-bold text-gray-900 mb-6">修改密码</h1>
                <div class="card p-6">
                    <div v-if="error" class="mb-4 p-4 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">{{ error }}</div>
                    <div v-if="success" class="mb-4 p-4 bg-green-50 border border-green-200 text-green-600 rounded-lg text-sm">{{ success }}</div>
                    <form @submit.prevent="handleSubmit" class="space-y-4">
                        <div><label class="block text-sm font-medium text-gray-700 mb-2">原密码</label><input v-model="form.old_password" type="password" required class="input" placeholder="请输入原密码"></div>
                        <div><label class="block text-sm font-medium text-gray-700 mb-2">新密码</label><input v-model="form.new_password" type="password" required class="input" placeholder="至少6位，包含字母和数字"></div>
                        <div><label class="block text-sm font-medium text-gray-700 mb-2">确认新密码</label><input v-model="confirmPassword" type="password" required class="input" placeholder="请再次输入新密码"></div>
                        <button type="submit" :disabled="loading" class="btn btn-primary w-full py-3">{{ loading ? '修改中...' : '确认修改' }}</button>
                    </form>
                </div>
            </div>
        </Layout>
    `,
    setup() {
        const form = reactive({ old_password: '', new_password: '' }); const confirmPassword = ref('');
        const loading = ref(false); const error = ref(''); const success = ref('');
        const handleSubmit = async () => {
            error.value = ''; success.value = '';
            if (form.new_password !== confirmPassword.value) { error.value = '两次输入的密码不一致'; return; }
            loading.value = true;
            try { const data = await api.post('/changepw', JSON.stringify(form), { headers: { 'Content-Type': 'application/json' } }); if (data.error) error.value = data.msg; else { success.value = '密码修改成功'; form.old_password = ''; form.new_password = ''; confirmPassword.value = ''; } }
            catch (e) { error.value = e.msg; } finally { loading.value = false; }
        };
        return { form, confirmPassword, loading, error, success, handleSubmit };
    }
};

// ==================== 个人资料 ====================
const Profile = {
    template: `
        <Layout>
            <div class="max-w-md mx-auto">
                <h1 class="text-2xl font-bold text-gray-900 mb-6">个人资料</h1>
                <div class="card p-6">
                    <div v-if="error" class="mb-4 p-4 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">{{ error }}</div>
                    <div v-if="success" class="mb-4 p-4 bg-green-50 border border-green-200 text-green-600 rounded-lg text-sm">{{ success }}</div>
                    <div class="space-y-4">
                        <div><label class="block text-sm font-medium text-gray-700 mb-2">身份证号</label><input :value="store.user?.id_card" type="text" class="input bg-gray-50" disabled></div>
                        <div><label class="block text-sm font-medium text-gray-700 mb-2">姓名</label><input v-model="form.name" type="text" required class="input" placeholder="请输入姓名"></div>
                        <div><label class="block text-sm font-medium text-gray-700 mb-2">手机号</label><input v-model="form.phone" type="tel" required class="input" placeholder="请输入手机号"></div>
                        <div><label class="block text-sm font-medium text-gray-700 mb-2">团号</label><input :value="store.user?.group_number || '无'" type="text" class="input bg-gray-50" disabled></div>
                        <div><label class="block text-sm font-medium text-gray-700 mb-2">房间</label><input :value="store.hasRoom ? store.user.hotel.block + '栋 ' + store.user.hotel.room + '号' : '未入住'" type="text" class="input bg-gray-50" disabled></div>
                        <div><label class="block text-sm font-medium text-gray-700 mb-2">角色</label><input :value="roleName" type="text" class="input bg-gray-50" disabled></div>
                    </div>
                    <button @click="handleSave" :disabled="loading" class="btn btn-primary w-full py-3 mt-6">{{ loading ? '保存中...' : '保存修改' }}</button>
                </div>
            </div>
        </Layout>
    `,
    setup() {
        const form = reactive({ name: store.user?.name || '', phone: store.user?.phone || '' });
        const loading = ref(false); const error = ref(''); const success = ref('');
        const roleMap = { 0: '住客', 1: '清洁工', 2: '医务人员', 10: '管理员' };
        const roleName = computed(() => roleMap[store.user?.role] || '未知');

        const handleSave = async () => {
            loading.value = true; error.value = ''; success.value = '';
            try {
                const data = await api.put('/user/profile', JSON.stringify(form), { headers: { 'Content-Type': 'application/json' } });
                if (data.error) error.value = data.msg;
                else { success.value = '资料更新成功'; store.setUser(data.user); }
            } catch (e) { error.value = e.msg || '保存失败'; }
            finally { loading.value = false; }
        };
        return { store, form, loading, error, success, handleSave, roleName };
    }
};

// ==================== 公告 ====================
const Notice = {
    template: `
        <Layout>
            <div class="max-w-4xl mx-auto">
                <h1 class="text-2xl font-bold text-gray-900 mb-6">公告</h1>
                <div v-if="loading" class="text-center py-12"><div class="spinner mx-auto"></div><p class="mt-4 text-gray-500">加载中...</p></div>
                <div v-else-if="notices.length === 0" class="card p-12 text-center">
                    <svg class="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>
                    <p class="text-gray-500">暂无公告</p>
                </div>
                <div v-else class="space-y-4">
                    <div v-for="notice in notices" :key="notice.id" class="card p-6">
                        <div class="flex items-start justify-between">
                            <div class="flex-1">
                                <h3 class="text-lg font-semibold text-gray-900 mb-2">{{ notice.title }}</h3>
                                <p class="text-gray-600">{{ notice.content }}</p>
                            </div>
                            <span class="text-sm text-gray-400 ml-4 whitespace-nowrap">{{ notice.time }}</span>
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    `,
    setup() {
        const notices = ref([]); const loading = ref(true);
        onMounted(async () => {
            try { const data = await api.get('/notices'); notices.value = data.notices || []; }
            catch (e) { console.error('Failed to load notices:', e); }
            finally { loading.value = false; }
        });
        return { notices, loading };
    }
};

// ==================== 服务管理（清洁/医疗）====================
const ServiceManage = {
    template: `
        <Layout>
            <div class="max-w-6xl mx-auto">
                <h1 class="text-2xl font-bold text-gray-900 mb-6">{{ isMedical ? '医疗管理' : '清洁管理' }}</h1>
                <div v-if="loading" class="text-center py-12"><div class="spinner mx-auto"></div><p class="mt-4 text-gray-500">加载中...</p></div>
                <div v-else-if="services.length === 0" class="card p-12 text-center">
                    <svg class="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
                    <p class="text-gray-500">暂无待处理的服务请求</p>
                </div>
                <div v-else class="card overflow-hidden">
                    <div class="overflow-x-auto">
                        <table class="table">
                            <thead><tr><th>房间号</th><th>客人姓名</th><th>服务内容</th><th>状态</th><th>操作</th></tr></thead>
                            <tbody>
                                <tr v-for="service in services" :key="service.id">
                                    <td class="font-medium">{{ service.hotel.block }}栋 {{ service.hotel.room }}号</td>
                                    <td>{{ service.user_name }}</td>
                                    <td>{{ service.content }}</td>
                                    <td><span class="badge badge-warning">待处理</span></td>
                                    <td><button @click="handleComplete(service.id)" class="btn btn-success text-sm px-3 py-1">完成</button></td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </Layout>
    `,
    setup() {
        const route = useRoute();
        const services = ref([]); const loading = ref(true);
        const isMedical = computed(() => route.path.includes('medical'));
        const loadServices = async () => {
            loading.value = true;
            try { const type = isMedical.value ? 'medical' : 'clean'; const data = await api.get('/service/list?type=' + type); services.value = data.services || []; }
            catch (e) { console.error('Failed to load services:', e); }
            finally { loading.value = false; }
        };
        const handleComplete = async (id) => {
            try {
                const endpoint = isMedical.value ? '/finish_service_medical/' + id : '/finish_service/' + id;
                const data = await api.post(endpoint);
                if (data.error) showToast(data.msg, 'error'); else { showToast('服务已完成'); await loadServices(); }
            } catch (e) { showToast(e.msg || '操作失败', 'error'); }
        };
        onMounted(loadServices);
        watch(() => route.path, () => { if (route.path.startsWith('/manage/')) loadServices(); });
        return { services, loading, isMedical, handleComplete };
    }
};

// ==================== 服务记录（住客/工作人员）====================
const ServiceHistory = {
    template: `
        <Layout>
            <div class="max-w-6xl mx-auto">
                <h1 class="text-2xl font-bold text-gray-900 mb-6">服务记录</h1>
                <div v-if="loading" class="text-center py-12"><div class="spinner mx-auto"></div><p class="mt-4 text-gray-500">加载中...</p></div>
                <div v-else-if="services.length === 0" class="card p-12 text-center">
                    <svg class="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
                    <p class="text-gray-500">暂无服务记录</p>
                </div>
                <div v-else class="card overflow-hidden">
                    <div class="overflow-x-auto">
                        <table class="table">
                            <thead><tr><th>房间号</th><th>客人</th><th>类型</th><th>内容</th><th>状态</th><th>创建时间</th><th>操作</th></tr></thead>
                            <tbody>
                                <tr v-for="s in services" :key="s.id">
                                    <td class="font-medium">{{ s.hotel.block }}栋 {{ s.hotel.room }}号</td>
                                    <td>{{ s.user_name }}</td>
                                    <td><span class="badge" :class="s.type === 1 ? 'badge-info' : 'badge-danger'">{{ s.type_name }}</span></td>
                                    <td>{{ s.content }}</td>
                                    <td><span class="badge" :class="statusClass(s.finish)">{{ s.status_name }}</span></td>
                                    <td class="text-sm text-gray-500">{{ s.created_at }}</td>
                                    <td>
                                        <button v-if="s.finish === 0 && store.user?.role === 0" @click="handleCancel(s.id)" class="btn btn-danger text-xs px-2 py-1">取消</button>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </Layout>
    `,
    setup() {
        const services = ref([]); const loading = ref(true);
        const loadServices = async () => {
            loading.value = true;
            try { const data = await api.get('/service/history'); services.value = data.services || []; }
            catch (e) { console.error('Failed to load services:', e); }
            finally { loading.value = false; }
        };
        const statusClass = (finish) => ({ 0: 'badge-warning', 1: 'badge-success', 2: 'badge-danger' }[finish] || 'badge-info');
        const handleCancel = async (id) => {
            if (!confirm('确定取消该服务请求？')) return;
            try { const data = await api.post('/service/cancel/' + id); if (data.error) showToast(data.msg, 'error'); else { showToast('已取消'); await loadServices(); } }
            catch (e) { showToast(e.msg || '操作失败', 'error'); }
        };
        onMounted(loadServices);
        return { services, loading, store, statusClass, handleCancel };
    }
};

// ==================== 团员管理 ====================
const Group = {
    template: `
        <Layout>
            <div class="max-w-6xl mx-auto">
                <div class="flex items-center justify-between mb-6">
                    <h1 class="text-2xl font-bold text-gray-900">团员管理</h1>
                    <div class="flex space-x-3">
                        <button @click="showAddModal = true" class="btn btn-primary"><svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/></svg>添加团员</button>
                        <label class="btn btn-outline cursor-pointer"><svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/></svg>导入CSV<input type="file" accept=".csv" @change="handleImport" class="hidden"></label>
                    </div>
                </div>
                <div v-if="loading" class="text-center py-12"><div class="spinner mx-auto"></div></div>
                <div v-else class="card overflow-hidden">
                    <div class="overflow-x-auto">
                        <table class="table">
                            <thead><tr><th>姓名</th><th>身份证号</th><th>手机号</th><th>房间号</th></tr></thead>
                            <tbody>
                                <tr v-for="member in members" :key="member.id">
                                    <td class="font-medium">{{ member.name }}</td>
                                    <td>{{ member.id_card }}</td>
                                    <td>{{ member.phone }}</td>
                                    <td>{{ member.hotel ? member.hotel.block + '栋 ' + member.hotel.room + '号' : '未分配' }}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
                <div v-if="showAddModal" class="modal-overlay" @click.self="showAddModal = false">
                    <div class="modal-content">
                        <h3 class="text-lg font-semibold text-gray-900 mb-4">添加团员</h3>
                        <form @submit.prevent="handleAdd" class="space-y-4">
                            <input v-model="addForm.name" type="text" required class="input" placeholder="姓名">
                            <input v-model="addForm.id_card" type="text" required class="input" placeholder="身份证号">
                            <input v-model="addForm.phone" type="tel" required class="input" placeholder="手机号">
                            <input v-model="addForm.password" type="password" required class="input" placeholder="密码（至少6位）">
                            <div class="flex space-x-3">
                                <button type="button" @click="showAddModal = false" class="btn btn-outline flex-1">取消</button>
                                <button type="submit" :disabled="adding" class="btn btn-primary flex-1">{{ adding ? '添加中...' : '添加' }}</button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </Layout>
    `,
    setup() {
        const members = ref([]); const loading = ref(true); const showAddModal = ref(false); const adding = ref(false);
        const addForm = reactive({ name: '', id_card: '', phone: '', password: '' });
        const loadMembers = async () => { loading.value = true; try { const data = await api.get('/group/members'); members.value = data.members || []; } catch (e) {} finally { loading.value = false; } };
        const handleAdd = async () => {
            adding.value = true;
            try {
                const data = await api.post('/regist', JSON.stringify({ ...addForm, group_number: store.user?.group_number }), { headers: { 'Content-Type': 'application/json' } });
                if (data.error) showToast(data.msg, 'error');
                else { showToast('团员添加成功'); showAddModal.value = false; Object.assign(addForm, { name: '', id_card: '', phone: '', password: '' }); await loadMembers(); }
            } catch (e) { showToast(e.msg || '添加失败', 'error'); }
            finally { adding.value = false; }
        };
        const handleImport = async (event) => {
            const file = event.target.files[0]; if (!file) return;
            const formData = new FormData(); formData.append('fileName', file);
            try { const data = await api.post('/enter', formData, { headers: { 'Content-Type': 'multipart/form-data' } }); if (data.error) showToast(data.msg, 'error'); else { showToast(data.msg); await loadMembers(); } }
            catch (e) { showToast(e.msg || '导入失败', 'error'); }
            event.target.value = '';
        };
        onMounted(loadMembers);
        return { members, loading, showAddModal, adding, addForm, handleAdd, handleImport };
    }
};

// ==================== 管理员仪表盘 ====================
const AdminDashboard = {
    template: `
        <Layout>
            <div class="max-w-7xl mx-auto">
                <div class="flex items-center justify-between mb-6">
                    <h1 class="text-2xl font-bold text-gray-900">数据总览</h1>
                    <div class="flex items-center space-x-2 text-sm text-gray-500">
                        <span>自动刷新</span>
                        <div class="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                        <span>{{ refreshCountdown }}s</span>
                    </div>
                </div>

                <div v-if="loading" class="text-center py-12"><div class="spinner mx-auto"></div></div>

                <template v-else>
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                        <div class="card p-5 bg-gradient-to-br from-blue-500 to-blue-600 text-white">
                            <div class="flex items-center justify-between">
                                <div><p class="text-blue-100 text-sm">住客总数</p><p class="text-3xl font-bold mt-1">{{ stats.total_users }}</p></div>
                                <div class="w-12 h-12 bg-white bg-opacity-20 rounded-xl flex items-center justify-center"><svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg></div>
                            </div>
                        </div>
                        <div class="card p-5 bg-gradient-to-br from-green-500 to-green-600 text-white">
                            <div class="flex items-center justify-between">
                                <div><p class="text-green-100 text-sm">入住率</p><p class="text-3xl font-bold mt-1">{{ stats.occupancy_rate }}%</p></div>
                                <div class="w-12 h-12 bg-white bg-opacity-20 rounded-xl flex items-center justify-center"><svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg></div>
                            </div>
                        </div>
                        <div class="card p-5 bg-gradient-to-br from-amber-500 to-amber-600 text-white">
                            <div class="flex items-center justify-between">
                                <div><p class="text-amber-100 text-sm">待处理服务</p><p class="text-3xl font-bold mt-1">{{ stats.clean_pending + stats.medical_pending }}</p></div>
                                <div class="w-12 h-12 bg-white bg-opacity-20 rounded-xl flex items-center justify-center"><svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg></div>
                            </div>
                        </div>
                        <div class="card p-5 bg-gradient-to-br from-purple-500 to-purple-600 text-white">
                            <div class="flex items-center justify-between">
                                <div><p class="text-purple-100 text-sm">今日完成</p><p class="text-3xl font-bold mt-1">{{ stats.today_completed }}</p></div>
                                <div class="w-12 h-12 bg-white bg-opacity-20 rounded-xl flex items-center justify-center"><svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg></div>
                            </div>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                        <div class="lg:col-span-2 card p-6">
                            <h3 class="font-semibold text-gray-900 mb-4">房间状态</h3>
                            <div class="flex rounded-full overflow-hidden h-6 mb-4">
                                <div class="bg-red-500 flex items-center justify-center text-white text-xs font-medium" :style="{width: (stats.occupied_rooms / stats.total_rooms * 100) + '%'}" v-if="stats.occupied_rooms > 0">入住 {{ stats.occupied_rooms }}</div>
                                <div class="bg-amber-500 flex items-center justify-center text-white text-xs font-medium" :style="{width: (stats.dirty_rooms / stats.total_rooms * 100) + '%'}" v-if="stats.dirty_rooms > 0">待清洁 {{ stats.dirty_rooms }}</div>
                                <div class="bg-green-500 flex items-center justify-center text-white text-xs font-medium" :style="{width: (stats.available_rooms / stats.total_rooms * 100) + '%'}" v-if="stats.available_rooms > 0">空闲 {{ stats.available_rooms }}</div>
                            </div>
                            <div class="grid grid-cols-3 gap-4 text-center">
                                <div class="p-3 bg-red-50 rounded-lg"><p class="text-2xl font-bold text-red-600">{{ stats.occupied_rooms }}</p><p class="text-xs text-gray-500 mt-1">已入住</p></div>
                                <div class="p-3 bg-amber-50 rounded-lg"><p class="text-2xl font-bold text-amber-600">{{ stats.dirty_rooms }}</p><p class="text-xs text-gray-500 mt-1">待清洁</p></div>
                                <div class="p-3 bg-green-50 rounded-lg"><p class="text-2xl font-bold text-green-600">{{ stats.available_rooms }}</p><p class="text-xs text-gray-500 mt-1">空闲可入住</p></div>
                            </div>
                        </div>

                        <div class="card p-6">
                            <h3 class="font-semibold text-gray-900 mb-4">今日概况</h3>
                            <div class="space-y-4">
                                <div class="flex items-center justify-between p-3 bg-amber-50 rounded-lg">
                                    <span class="text-gray-600">今日服务请求</span>
                                    <span class="text-xl font-bold text-amber-600">{{ stats.today_services }}</span>
                                </div>
                                <div class="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                                    <span class="text-gray-600">今日完成</span>
                                    <span class="text-xl font-bold text-green-600">{{ stats.today_completed }}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                        <div class="card p-6">
                            <h3 class="font-semibold text-gray-900 mb-4">按楼栋分布</h3>
                            <div class="space-y-4">
                                <div v-for="(b, name) in stats.blocks" :key="name">
                                    <div class="flex justify-between text-sm mb-1">
                                        <span class="font-medium text-gray-700">{{ name }}栋</span>
                                        <span class="text-gray-500">{{ b.occupied }}/{{ b.total }}间 · {{ b.occupancy_rate }}%</span>
                                    </div>
                                    <div class="flex rounded-full overflow-hidden h-3 bg-gray-100">
                                        <div class="bg-primary-500 transition-all" :style="{width: b.occupancy_rate + '%'}"></div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="card p-6">
                            <h3 class="font-semibold text-gray-900 mb-4">服务处理统计</h3>
                            <div class="space-y-4">
                                <div>
                                    <div class="flex items-center space-x-2 mb-2">
                                        <div class="w-3 h-3 bg-blue-500 rounded-full"></div>
                                        <span class="text-sm font-medium text-gray-700">清洁服务</span>
                                    </div>
                                    <div class="grid grid-cols-3 gap-2 text-center text-xs">
                                        <div class="p-2 bg-amber-50 rounded"><p class="font-bold text-amber-600">{{ stats.clean_pending }}</p><p class="text-gray-500">待处理</p></div>
                                        <div class="p-2 bg-green-50 rounded"><p class="font-bold text-green-600">{{ stats.clean_done }}</p><p class="text-gray-500">已完成</p></div>
                                        <div class="p-2 bg-gray-50 rounded"><p class="font-bold text-gray-600">{{ stats.clean_cancel }}</p><p class="text-gray-500">已取消</p></div>
                                    </div>
                                </div>
                                <div>
                                    <div class="flex items-center space-x-2 mb-2">
                                        <div class="w-3 h-3 bg-red-500 rounded-full"></div>
                                        <span class="text-sm font-medium text-gray-700">医疗服务</span>
                                    </div>
                                    <div class="grid grid-cols-3 gap-2 text-center text-xs">
                                        <div class="p-2 bg-amber-50 rounded"><p class="font-bold text-amber-600">{{ stats.medical_pending }}</p><p class="text-gray-500">待处理</p></div>
                                        <div class="p-2 bg-green-50 rounded"><p class="font-bold text-green-600">{{ stats.medical_done }}</p><p class="text-gray-500">已完成</p></div>
                                        <div class="p-2 bg-gray-50 rounded"><p class="font-bold text-gray-600">{{ stats.medical_cancel }}</p><p class="text-gray-500">已取消</p></div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="card p-6">
                            <h3 class="font-semibold text-gray-900 mb-4">近7天趋势</h3>
                            <div class="h-48">
                                <canvas ref="trendChart"></canvas>
                            </div>
                        </div>
                    </div>
                </template>
            </div>
        </Layout>
    `,
    setup() {
        const stats = ref({}); const loading = ref(true); const trendChart = ref(null);
        const refreshCountdown = ref(30); let chartInstance = null; let refreshTimer = null; let countdownTimer = null;

        const loadStats = async () => {
            try { const data = await api.get('/admin/stats'); stats.value = data.stats || {}; } catch (e) { console.error(e); }
        };

        const loadTrend = async () => {
            try {
                const data = await api.get('/admin/trend');
                const trend = data.trend || {};
                if (trendChart.value) {
                    if (chartInstance) chartInstance.destroy();
                    const ctx = trendChart.value.getContext('2d');
                    chartInstance = new Chart(ctx, {
                        type: 'line',
                        data: {
                            labels: trend.labels || [],
                            datasets: [
                                { label: '服务请求', data: trend.service_created || [], borderColor: '#f59e0b', backgroundColor: 'rgba(245,158,11,0.1)', fill: true, tension: 0.3, pointRadius: 3 },
                                { label: '服务完成', data: trend.service_completed || [], borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.1)', fill: true, tension: 0.3, pointRadius: 3 }
                            ]
                        },
                        options: {
                            responsive: true, maintainAspectRatio: false,
                            plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, padding: 8, font: { size: 11 } } } },
                            scales: { x: { grid: { display: false }, ticks: { font: { size: 10 } } }, y: { beginAtZero: true, ticks: { stepSize: 1, font: { size: 10 } } } }
                        }
                    });
                }
            } catch (e) { console.error(e); }
        };

        const refreshAll = async () => {
            await Promise.all([loadStats(), loadTrend()]);
            refreshCountdown.value = 30;
        };

        onMounted(async () => {
            loading.value = true;
            await refreshAll();
            loading.value = false;
            refreshTimer = setInterval(refreshAll, 30000);
            countdownTimer = setInterval(() => { if (refreshCountdown.value > 0) refreshCountdown.value--; }, 1000);
        });

        return { stats, loading, trendChart, refreshCountdown };
    }
};

// ==================== 管理员-用户管理 ====================
const AdminUsers = {
    template: `
        <Layout>
            <div class="max-w-6xl mx-auto">
                <div class="flex items-center justify-between mb-6">
                    <h1 class="text-2xl font-bold text-gray-900">用户管理</h1>
                    <div class="flex items-center space-x-3">
                        <input v-model="search" @input="debounceSearch" type="text" class="input w-48" placeholder="搜索姓名/身份证/手机">
                        <select v-model="roleFilter" @change="loadUsers" class="input w-36">
                            <option value="">全部角色</option>
                            <option value="0">住客</option>
                            <option value="1">清洁工</option>
                            <option value="2">医务人员</option>
                            <option value="10">管理员</option>
                        </select>
                        <button @click="openCreate" class="btn btn-primary"><svg class="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/></svg>添加用户</button>
                    </div>
                </div>
                <div v-if="loading" class="text-center py-12"><div class="spinner mx-auto"></div></div>
                <div v-else class="card overflow-hidden">
                    <div class="overflow-x-auto">
                        <table class="table">
                            <thead><tr><th>ID</th><th>姓名</th><th>身份证号</th><th>手机号</th><th>角色</th><th>团号</th><th>房间</th><th>操作</th></tr></thead>
                            <tbody>
                                <tr v-for="u in users" :key="u.id">
                                    <td>{{ u.id }}</td>
                                    <td class="font-medium">{{ u.name }}</td>
                                    <td>{{ u.id_card }}</td>
                                    <td>{{ u.phone }}</td>
                                    <td><span class="badge" :class="roleBadge(u.role)">{{ roleName(u.role) }}</span></td>
                                    <td>{{ u.group_number || '-' }}</td>
                                    <td>{{ u.hotel ? u.hotel.block + '-' + u.hotel.room : '-' }}</td>
                                    <td>
                                        <button @click="editUser(u)" class="text-blue-600 hover:text-blue-800 text-sm mr-2">编辑</button>
                                        <button v-if="u.id !== currentUserId" @click="deleteUser(u)" class="text-red-600 hover:text-red-800 text-sm">删除</button>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                <div v-if="showCreateModal" class="modal-overlay" @click.self="showCreateModal = false">
                    <div class="modal-content">
                        <h3 class="text-lg font-semibold text-gray-900 mb-4">添加用户</h3>
                        <div class="space-y-4">
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">姓名 <span class="text-red-500">*</span></label><input v-model="createForm.name" type="text" class="input" placeholder="请输入姓名"></div>
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">身份证号 <span class="text-red-500">*</span></label><input v-model="createForm.id_card" type="text" class="input" placeholder="请输入身份证号"></div>
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">手机号</label><input v-model="createForm.phone" type="text" class="input" placeholder="请输入手机号"></div>
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">密码 <span class="text-red-500">*</span></label><input v-model="createForm.password" type="password" class="input" placeholder="请输入密码"></div>
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">角色 <span class="text-red-500">*</span></label>
                                <select v-model="createForm.role" class="input">
                                    <option value="0">住客</option><option value="1">清洁工</option><option value="2">医务人员</option><option value="10">管理员</option>
                                </select>
                            </div>
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">团号</label><input v-model="createForm.group_number" type="number" class="input" placeholder="选填"></div>
                            <div class="flex space-x-3">
                                <button @click="showCreateModal = false" class="btn btn-outline flex-1">取消</button>
                                <button @click="createUser" :disabled="creating" class="btn btn-primary flex-1">{{ creating ? '添加中...' : '添加' }}</button>
                            </div>
                        </div>
                    </div>
                </div>

                <div v-if="showEditModal" class="modal-overlay" @click.self="showEditModal = false">
                    <div class="modal-content">
                        <h3 class="text-lg font-semibold text-gray-900 mb-4">编辑用户</h3>
                        <div class="space-y-4">
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">姓名</label><input v-model="editForm.name" type="text" class="input"></div>
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">手机号</label><input v-model="editForm.phone" type="text" class="input"></div>
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">角色</label>
                                <select v-model="editForm.role" class="input">
                                    <option value="0">住客</option><option value="1">清洁工</option><option value="2">医务人员</option><option value="10">管理员</option>
                                </select>
                            </div>
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">团号</label><input v-model="editForm.group_number" type="number" class="input"></div>
                            <div class="flex space-x-3">
                                <button @click="showEditModal = false" class="btn btn-outline flex-1">取消</button>
                                <button @click="saveUser" :disabled="saving" class="btn btn-primary flex-1">{{ saving ? '保存中...' : '保存' }}</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    `,
    setup() {
        const users = ref([]); const loading = ref(true); const search = ref(''); const roleFilter = ref('');
        const showCreateModal = ref(false); const creating = ref(false);
        const createForm = reactive({ name: '', id_card: '', phone: '', password: '', role: '0', group_number: '' });
        const showEditModal = ref(false); const editForm = reactive({ id: 0, name: '', phone: '', role: '0', group_number: '' });
        const saving = ref(false); const currentUserId = ref(0);
        let searchTimer = null;
        const loadUsers = async () => {
            loading.value = true;
            try { const params = new URLSearchParams(); if (search.value) params.set('search', search.value); if (roleFilter.value !== '') params.set('role', roleFilter.value); const data = await api.get('/admin/users?' + params.toString()); users.value = data.users || []; }
            catch (e) { console.error(e); }
            finally { loading.value = false; }
        };
        const debounceSearch = () => { clearTimeout(searchTimer); searchTimer = setTimeout(loadUsers, 300); };
        const roleName = (r) => ({ 0: '住客', 1: '清洁工', 2: '医务人员', 10: '管理员' }[r] || '未知');
        const roleBadge = (r) => ({ 0: 'badge-info', 1: 'badge-success', 2: 'badge-danger', 10: 'bg-purple-100 text-purple-700' }[r] || 'badge-info');
        const openCreate = () => { Object.assign(createForm, { name: '', id_card: '', phone: '', password: '', role: '0', group_number: '' }); showCreateModal.value = true; };
        const createUser = async () => {
            creating.value = true;
            try { const data = await api.post('/admin/users', JSON.stringify(createForm), { headers: { 'Content-Type': 'application/json' } }); if (data.error) showToast(data.msg, 'error'); else { showToast('用户添加成功'); showCreateModal.value = false; await loadUsers(); } }
            catch (e) { showToast(e.msg || '添加失败', 'error'); }
            finally { creating.value = false; }
        };
        const editUser = (u) => { Object.assign(editForm, { id: u.id, name: u.name, phone: u.phone, role: String(u.role), group_number: u.group_number || '' }); showEditModal.value = true; };
        const saveUser = async () => {
            saving.value = true;
            try { const data = await api.put('/admin/users/' + editForm.id, JSON.stringify(editForm), { headers: { 'Content-Type': 'application/json' } }); if (data.error) showToast(data.msg, 'error'); else { showToast('用户已更新'); showEditModal.value = false; await loadUsers(); } }
            catch (e) { showToast(e.msg || '保存失败', 'error'); }
            finally { saving.value = false; }
        };
        const deleteUser = async (u) => {
            if (!confirm('确定删除用户 ' + u.name + '？此操作不可恢复！')) return;
            try { const data = await api.delete('/admin/users/' + u.id); if (data.error) showToast(data.msg, 'error'); else { showToast('用户已删除'); await loadUsers(); } }
            catch (e) { showToast(e.msg || '删除失败', 'error'); }
        };
        onMounted(async () => { try { const d = await api.get('/user/info'); currentUserId.value = d.user?.id; } catch (e) {} await loadUsers(); });
        return { users, loading, search, roleFilter, showCreateModal, creating, createForm, openCreate, createUser, showEditModal, editForm, saving, currentUserId, loadUsers, debounceSearch, roleName, roleBadge, editUser, saveUser, deleteUser };
    }
};

// ==================== 管理员-房间管理 ====================
const AdminRooms = {
    template: `
        <Layout>
            <div class="max-w-6xl mx-auto">
                <div class="flex items-center justify-between mb-6">
                    <h1 class="text-2xl font-bold text-gray-900">房间管理</h1>
                    <div class="flex items-center space-x-3">
                        <button @click="showCheckinModal = true" class="btn btn-primary"><svg class="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"/></svg>办理入住</button>
                        <select v-model="blockFilter" @change="loadRooms" class="input w-32"><option value="">全部楼栋</option><option value="A">A栋</option><option value="B">B栋</option><option value="C">C栋</option></select>
                        <select v-model="statusFilter" @change="loadRooms" class="input w-36"><option value="">全部状态</option><option value="occupied">已入住</option><option value="available">空闲</option><option value="dirty">待清洁</option></select>
                    </div>
                </div>
                <div v-if="loading" class="text-center py-12"><div class="spinner mx-auto"></div></div>
                <div v-else>
                    <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                        <div v-for="room in rooms" :key="room.id" class="card p-4 cursor-pointer hover:shadow-lg transition-all"
                            :class="{'ring-2 ring-red-400': room.check, 'ring-2 ring-amber-400': !room.check && !room.clean, 'ring-2 ring-green-400': !room.check && room.clean}"
                            @click="selectRoom(room)">
                            <div class="text-center">
                                <p class="font-bold text-lg">{{ room.block }}{{ room.room }}</p>
                                <span class="badge mt-2" :class="room.check ? 'badge-danger' : (!room.clean ? 'badge-warning' : 'badge-success')">{{ room.status }}</span>
                                <p v-if="room.occupant" class="text-xs text-gray-500 mt-1">{{ room.occupant.name }}</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div v-if="showCheckinModal" class="modal-overlay" @click.self="showCheckinModal = false">
                    <div class="modal-content">
                        <h3 class="text-lg font-semibold text-gray-900 mb-4">为游客办理入住</h3>
                        <div class="space-y-4">
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">身份证号 <span class="text-red-500">*</span></label><input v-model="checkinForm.id_card" type="text" class="input" placeholder="输入身份证号，已有用户自动关联，无则新增"></div>
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">姓名（新增时）</label><input v-model="checkinForm.name" type="text" class="input" placeholder="选填，默认用身份证号"></div>
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">手机号（新增时）</label><input v-model="checkinForm.phone" type="text" class="input" placeholder="选填"></div>
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">团号（新增时）</label><input v-model="checkinForm.group_number" type="number" class="input" placeholder="选填"></div>
                            <div class="flex space-x-3">
                                <button @click="showCheckinModal = false" class="btn btn-outline flex-1">取消</button>
                                <button @click="doCheckin" :disabled="checking" class="btn btn-primary flex-1">{{ checking ? '办理中...' : '确认入住' }}</button>
                            </div>
                        </div>
                    </div>
                </div>

                <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
                    <div class="modal-content">
                        <h3 class="text-lg font-semibold text-gray-900 mb-4">房间 {{ selectedRoom.block }}{{ selectedRoom.room }}</h3>
                        <div class="space-y-3 mb-6">
                            <div class="flex justify-between"><span class="text-gray-600">状态</span><span class="badge" :class="selectedRoom.check ? 'badge-danger' : (!selectedRoom.clean ? 'badge-warning' : 'badge-success')">{{ selectedRoom.status }}</span></div>
                            <div v-if="selectedRoom.occupant" class="flex justify-between"><span class="text-gray-600">住客</span><span>{{ selectedRoom.occupant.name }} ({{ selectedRoom.occupant.id_card }})</span></div>
                        </div>
                        <div class="space-y-2">
                            <button v-if="!selectedRoom.check && !selectedRoom.clean" @click="markClean" class="btn btn-success w-full">标记为已清洁</button>
                            <button v-if="selectedRoom.check" @click="doCheckout" class="btn btn-danger w-full">办理退房</button>
                            <button @click="showModal = false" class="btn btn-outline w-full">关闭</button>
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    `,
    setup() {
        const rooms = ref([]); const loading = ref(true); const blockFilter = ref(''); const statusFilter = ref('');
        const showModal = ref(false); const selectedRoom = ref({});
        const showCheckinModal = ref(false); const checking = ref(false);
        const checkinForm = reactive({ id_card: '', name: '', phone: '', group_number: '' });
        const loadRooms = async () => {
            loading.value = true;
            try { const params = new URLSearchParams(); if (blockFilter.value) params.set('block', blockFilter.value); if (statusFilter.value) params.set('status', statusFilter.value); const data = await api.get('/admin/rooms?' + params.toString()); rooms.value = data.rooms || []; }
            catch (e) { console.error(e); }
            finally { loading.value = false; }
        };
        const selectRoom = (room) => { selectedRoom.value = room; showModal.value = true; };
        const doCheckin = async () => {
            if (!checkinForm.id_card) { showToast('请输入身份证号', 'error'); return; }
            checking.value = true;
            try {
                const data = await api.post('/admin/checkin', JSON.stringify(checkinForm), { headers: { 'Content-Type': 'application/json' } });
                if (data.error) showToast(data.msg, 'error');
                else { showToast(data.msg); showCheckinModal.value = false; Object.assign(checkinForm, { id_card: '', name: '', phone: '', group_number: '' }); await loadRooms(); }
            } catch (e) { showToast(e.msg || '操作失败', 'error'); }
            finally { checking.value = false; }
        };
        const markClean = async () => {
            try { const data = await api.put('/admin/rooms/' + selectedRoom.value.id, JSON.stringify({ clean: true }), { headers: { 'Content-Type': 'application/json' } }); if (data.error) showToast(data.msg, 'error'); else { showToast('已标记为清洁'); showModal.value = false; await loadRooms(); } }
            catch (e) { showToast(e.msg || '操作失败', 'error'); }
        };
        const doCheckout = async () => {
            if (!selectedRoom.value.occupant) return;
            if (!confirm('确定为 ' + selectedRoom.value.occupant.name + ' 办理退房？')) return;
            try {
                const data = await api.post('/admin/checkout', JSON.stringify({ user_id: selectedRoom.value.occupant.id }), { headers: { 'Content-Type': 'application/json' } });
                if (data.error) showToast(data.msg, 'error'); else { showToast(data.msg); showModal.value = false; await loadRooms(); }
            } catch (e) { showToast(e.msg || '操作失败', 'error'); }
        };
        onMounted(loadRooms);
        return { rooms, loading, blockFilter, statusFilter, showModal, selectedRoom, showCheckinModal, checking, checkinForm, loadRooms, selectRoom, doCheckin, markClean, doCheckout };
    }
};

// ==================== 管理员-公告管理 ====================
const AdminNotices = {
    template: `
        <Layout>
            <div class="max-w-4xl mx-auto">
                <div class="flex items-center justify-between mb-6">
                    <h1 class="text-2xl font-bold text-gray-900">公告管理</h1>
                    <button @click="openCreate" class="btn btn-primary"><svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/></svg>发布公告</button>
                </div>
                <div v-if="loading" class="text-center py-12"><div class="spinner mx-auto"></div></div>
                <div v-else-if="notices.length === 0" class="card p-12 text-center"><p class="text-gray-500">暂无公告</p></div>
                <div v-else class="space-y-4">
                    <div v-for="n in notices" :key="n.id" class="card p-6">
                        <div class="flex items-start justify-between">
                            <div class="flex-1">
                                <div class="flex items-center space-x-2 mb-2">
                                    <h3 class="text-lg font-semibold text-gray-900">{{ n.title }}</h3>
                                    <span class="badge" :class="n.type === 0 ? 'badge-info' : 'badge-warning'">{{ n.type_name }}</span>
                                </div>
                                <p class="text-gray-600">{{ n.content }}</p>
                                <p class="text-sm text-gray-400 mt-2">{{ n.time }}</p>
                            </div>
                            <div class="flex space-x-2 ml-4">
                                <button @click="editNotice(n)" class="text-blue-600 hover:text-blue-800 text-sm">编辑</button>
                                <button @click="deleteNotice(n)" class="text-red-600 hover:text-red-800 text-sm">删除</button>
                            </div>
                        </div>
                    </div>
                </div>
                <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
                    <div class="modal-content">
                        <h3 class="text-lg font-semibold text-gray-900 mb-4">{{ isEdit ? '编辑公告' : '发布公告' }}</h3>
                        <div class="space-y-4">
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">标题</label><input v-model="form.title" type="text" class="input" placeholder="公告标题"></div>
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">内容</label><textarea v-model="form.content" rows="4" class="input" placeholder="公告内容"></textarea></div>
                            <div><label class="block text-sm font-medium text-gray-700 mb-1">可见范围</label>
                                <select v-model="form.type" class="input"><option value="0">客人可见</option><option value="1">工作人员可见</option><option value="2">仅管理员</option></select>
                            </div>
                            <div class="flex space-x-3">
                                <button @click="showModal = false" class="btn btn-outline flex-1">取消</button>
                                <button @click="saveNotice" :disabled="saving" class="btn btn-primary flex-1">{{ saving ? '保存中...' : '保存' }}</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    `,
    setup() {
        const notices = ref([]); const loading = ref(true); const showModal = ref(false); const isEdit = ref(false); const saving = ref(false);
        const form = reactive({ id: 0, title: '', content: '', type: '0' });
        const loadNotices = async () => {
            loading.value = true;
            try { const data = await api.get('/admin/notices'); notices.value = data.notices || []; }
            catch (e) { console.error(e); }
            finally { loading.value = false; }
        };
        const openCreate = () => { isEdit.value = false; Object.assign(form, { id: 0, title: '', content: '', type: '0' }); showModal.value = true; };
        const editNotice = (n) => { isEdit.value = true; Object.assign(form, { id: n.id, title: n.title, content: n.content, type: String(n.type) }); showModal.value = true; };
        const saveNotice = async () => {
            saving.value = true;
            try {
                const payload = JSON.stringify({ title: form.title, content: form.content, type: parseInt(form.type) });
                const headers = { 'Content-Type': 'application/json' };
                const data = isEdit.value ? await api.put('/admin/notices/' + form.id, payload, { headers }) : await api.post('/admin/notices', payload, { headers });
                if (data.error) showToast(data.msg, 'error'); else { showToast(isEdit.value ? '公告已更新' : '公告发布成功'); showModal.value = false; await loadNotices(); }
            } catch (e) { showToast(e.msg || '操作失败', 'error'); }
            finally { saving.value = false; }
        };
        const deleteNotice = async (n) => {
            if (!confirm('确定删除公告「' + n.title + '」？')) return;
            try { const data = await api.delete('/admin/notices/' + n.id); if (data.error) showToast(data.msg, 'error'); else { showToast('公告已删除'); await loadNotices(); } }
            catch (e) { showToast(e.msg || '删除失败', 'error'); }
        };
        onMounted(loadNotices);
        return { notices, loading, showModal, isEdit, saving, form, openCreate, editNotice, saveNotice, deleteNotice };
    }
};

// ==================== 管理员-服务记录 ====================
const AdminServices = {
    template: `
        <Layout>
            <div class="max-w-6xl mx-auto">
                <h1 class="text-2xl font-bold text-gray-900 mb-6">服务记录</h1>
                <div v-if="loading" class="text-center py-12"><div class="spinner mx-auto"></div></div>
                <div v-else-if="services.length === 0" class="card p-12 text-center"><p class="text-gray-500">暂无服务记录</p></div>
                <div v-else class="card overflow-hidden">
                    <div class="overflow-x-auto">
                        <table class="table">
                            <thead><tr><th>房间号</th><th>客人</th><th>类型</th><th>内容</th><th>状态</th><th>创建时间</th><th>完成时间</th></tr></thead>
                            <tbody>
                                <tr v-for="s in services" :key="s.id">
                                    <td class="font-medium">{{ s.hotel.block }}栋 {{ s.hotel.room }}号</td>
                                    <td>{{ s.user_name }}</td>
                                    <td><span class="badge" :class="s.type === 1 ? 'badge-info' : 'badge-danger'">{{ s.type_name }}</span></td>
                                    <td>{{ s.content }}</td>
                                    <td><span class="badge" :class="statusClass(s.finish)">{{ s.status_name }}</span></td>
                                    <td class="text-sm text-gray-500">{{ s.created_at }}</td>
                                    <td class="text-sm text-gray-500">{{ s.completed_at || '-' }}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </Layout>
    `,
    setup() {
        const services = ref([]); const loading = ref(true);
        const statusClass = (f) => ({ 0: 'badge-warning', 1: 'badge-success', 2: 'badge-danger' }[f] || 'badge-info');
        onMounted(async () => {
            try { const data = await api.get('/service/history'); services.value = data.services || []; }
            catch (e) { console.error(e); }
            finally { loading.value = false; }
        });
        return { services, loading, statusClass };
    }
};

// ==================== 清洁工工作台 ====================
const CleanerDashboard = {
    template: `
        <Layout>
            <div class="max-w-6xl mx-auto">
                <h1 class="text-2xl font-bold text-gray-900 mb-6">清洁工作台</h1>
                <div v-if="loading" class="text-center py-12"><div class="spinner mx-auto"></div><p class="mt-4 text-gray-500">加载中...</p></div>
                <template v-else>
                    <div v-if="dirtyRooms.length === 0 && cleanServices.length === 0" class="card p-12 text-center">
                        <svg class="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                        <p class="text-gray-500 text-lg">暂无待清洁任务</p>
                        <p class="text-gray-400 text-sm mt-1">所有房间已清洁完毕</p>
                    </div>
                    <template v-else>
                        <div v-if="dirtyRooms.length > 0" class="mb-8">
                            <h2 class="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                                <svg class="w-5 h-5 mr-2 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
                                退房待清洁房间
                                <span class="ml-2 badge badge-warning">{{ dirtyRooms.length }}</span>
                            </h2>
                            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                <div v-for="room in dirtyRooms" :key="room.id" class="card p-5">
                                    <div class="flex items-center justify-between mb-3">
                                        <div>
                                            <p class="text-xl font-bold text-gray-900">{{ room.block }}栋 {{ room.room }}号</p>
                                            <p v-if="room.occupant" class="text-sm text-gray-500 mt-1">前住客：{{ room.occupant }}</p>
                                        </div>
                                        <span class="badge badge-warning">待清洁</span>
                                    </div>
                                    <button @click="markRoomClean(room)" class="btn btn-success w-full">
                                        <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
                                        清洁完成
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div v-if="cleanServices.length > 0">
                            <h2 class="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                                <svg class="w-5 h-5 mr-2 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                                清洁服务请求
                                <span class="ml-2 badge badge-info">{{ cleanServices.length }}</span>
                            </h2>
                            <div class="space-y-3">
                                <div v-for="s in cleanServices" :key="s.id" class="card p-5">
                                    <div class="flex items-start justify-between">
                                        <div class="flex-1">
                                            <div class="flex items-center space-x-2 mb-2">
                                                <span class="font-semibold text-gray-900">{{ s.block }}栋 {{ s.room }}号</span>
                                                <span class="text-sm text-gray-500">{{ s.user_name }}</span>
                                            </div>
                                            <p class="text-gray-600">{{ s.content }}</p>
                                            <p class="text-xs text-gray-400 mt-1">{{ s.created_at }}</p>
                                        </div>
                                        <button @click="completeService(s)" class="btn btn-success text-sm px-4 py-2 ml-4 whitespace-nowrap">
                                            <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
                                            完成
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </template>
                </template>
            </div>
        </Layout>
    `,
    setup() {
        const dirtyRooms = ref([]); const cleanServices = ref([]); const loading = ref(true);
        const loadData = async () => {
            loading.value = true;
            try {
                const data = await api.get('/cleaner/rooms');
                dirtyRooms.value = data.dirty_rooms || [];
                cleanServices.value = data.clean_services || [];
            } catch (e) { console.error(e); }
            finally { loading.value = false; }
        };
        const markRoomClean = async (room) => {
            try {
                const data = await api.post('/cleaner/complete/' + room.id);
                if (data.error) showToast(data.msg, 'error');
                else { showToast(data.msg); await loadData(); }
            } catch (e) { showToast(e.msg || '操作失败', 'error'); }
        };
        const completeService = async (s) => {
            try {
                const data = await api.post('/cleaner/complete_service/' + s.id);
                if (data.error) showToast(data.msg, 'error');
                else { showToast(data.msg); await loadData(); }
            } catch (e) { showToast(e.msg || '操作失败', 'error'); }
        };
        onMounted(loadData);
        return { dirtyRooms, cleanServices, loading, markRoomClean, completeService };
    }
};

// ==================== 错误页面 ====================
const ErrorPage = {
    template: `
        <div class="min-h-screen flex items-center justify-center bg-gray-50">
            <div class="text-center">
                <div class="inline-flex w-20 h-20 bg-red-100 rounded-full items-center justify-center mb-4"><svg class="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg></div>
                <h1 class="text-4xl font-bold text-gray-900 mb-2">404</h1>
                <p class="text-gray-500 mb-6">页面不存在</p>
                <router-link to="/" class="btn btn-primary">返回首页</router-link>
            </div>
        </div>
    `
};

// ==================== 路由配置 ====================
const routes = [
    { path: '/', component: Home, meta: { requiresAuth: true } },
    { path: '/login', component: Login, meta: { guest: true } },
    { path: '/register', component: Register, meta: { guest: true } },
    { path: '/checkin', component: Checkin, meta: { requiresAuth: true } },
    { path: '/service', component: Service, meta: { requiresAuth: true } },
    { path: '/change-password', component: ChangePassword, meta: { requiresAuth: true } },
    { path: '/notice', component: Notice, meta: { requiresAuth: true } },
    { path: '/manage/clean', component: ServiceManage, meta: { requiresAuth: true } },
    { path: '/manage/medical', component: ServiceManage, meta: { requiresAuth: true } },
    { path: '/group', component: Group, meta: { requiresAuth: true } },
    { path: '/service-history', component: ServiceHistory, meta: { requiresAuth: true } },
    { path: '/profile', component: Profile, meta: { requiresAuth: true } },
    { path: '/admin/dashboard', component: AdminDashboard, meta: { requiresAuth: true } },
    { path: '/admin/users', component: AdminUsers, meta: { requiresAuth: true } },
    { path: '/admin/rooms', component: AdminRooms, meta: { requiresAuth: true } },
    { path: '/admin/notices', component: AdminNotices, meta: { requiresAuth: true } },
    { path: '/admin/services', component: AdminServices, meta: { requiresAuth: true } },
    { path: '/cleaner', component: CleanerDashboard, meta: { requiresAuth: true } },
    { path: '/:pathMatch(.*)*', component: ErrorPage },
];

const router = createRouter({ history: createWebHistory(), routes });

router.beforeEach(async (to, from, next) => {
    if (!store.user && to.meta.requiresAuth) {
        store.setLoading(true);
        const success = await store.fetchUser();
        store.setLoading(false);
        if (!success) return next('/login');
    }
    if (store.user && to.meta.guest) return next('/');
    if (to.meta.requiresAuth && !store.user) return next('/login');
    next();
});

// ==================== 创建应用 ====================
const app = createApp({ setup() { return { store }; } });
app.config.globalProperties.store = store;
app.component('Layout', Layout);
app.use(router);
app.mount('#app');
