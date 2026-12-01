// app/static/js/app.js

const { createApp, ref, computed, onMounted, onUnmounted, watch, nextTick } = Vue;
const { createRouter, createWebHistory, useRouter, useRoute } = VueRouter;

const roleNames = { 0: '住客', 1: '清洁人员', 2: '医务人员', 10: '管理员' };
const phonePattern = '1[3-9][0-9]{9}';
const idPattern = '[1-9][0-9]{5}(18|19|20)[0-9]{2}(0[1-9]|1[0-2])(0[1-9]|[12][0-9]|3[01])[0-9]{3}[0-9Xx]';
const passwordPattern = '(?=.*[A-Za-z])(?=.*[0-9]).{8,}';
const passwordHint = '至少 8 位，包含字母和数字';
const roomLabel = room => room ? `${room.block} 栋 ${room.room} 号` : '未分配';
const roleHome = role => ({ 1: '/cleaner', 2: '/manage/medical', 10: '/admin/dashboard' }[role] || '/');

const hotelMark = `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M6 26h20M9 26V12l7-6 7 6v14M13 26v-7h6v7M13 13h.01m6 0h.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const Modal = {
    props: { title: String, busy: Boolean },
    emits: ['close'],
    template: `
        <Teleport to="body">
            <dialog ref="dialog" class="modal-content" aria-labelledby="dialog-title" @cancel.prevent="close">
                <div class="dialog-heading"><h2 id="dialog-title">{{ title }}</h2><button type="button" aria-label="关闭弹窗" class="icon-button" :disabled="busy" @click="close">×</button></div>
                <slot></slot>
            </dialog>
        </Teleport>
    `,
    setup(props, { emit }) {
        const dialog = ref(null);
        let opener;
        onMounted(() => {
            opener = document.activeElement;
            dialog.value.showModal();
        });
        onUnmounted(() => { if (opener?.isConnected) opener.focus(); });
        const close = () => { if (!props.busy) emit('close'); };
        return { dialog, close };
    }
};

const LoadState = {
    props: { loading: Boolean, error: String, empty: String, retry: Function },
    template: `
        <div v-if="loading" class="state-panel" role="status"><span class="spinner" aria-hidden="true"></span>正在加载…</div>
        <div v-else-if="error" class="state-panel"><p class="form-error" role="alert">{{ error }}</p><button v-if="retry" type="button" class="btn btn-outline" @click="retry()">重试</button></div>
        <div v-else-if="empty" class="state-panel card">{{ empty }}</div>
        <slot v-else></slot>
    `
};

const Paging = {
    props: { pagination: Object },
    emits: ['page'],
    template: `
        <nav v-if="pagination.total" class="paging" aria-label="列表分页">
            <p aria-live="polite">共 {{ pagination.total }} 条 · 第 {{ pagination.page }} / {{ pagination.pages }} 页</p>
            <div class="toolbar">
                <button type="button" class="btn btn-outline" :disabled="pagination.page <= 1" @click="$emit('page', pagination.page - 1)">上一页</button>
                <button type="button" class="btn btn-outline" :disabled="pagination.page >= pagination.pages" @click="$emit('page', pagination.page + 1)">下一页</button>
            </div>
        </nav>
    `
};

function usePagedList(endpoint, key, filters) {
    const items = ref([]);
    const loading = ref(true);
    const error = ref('');
    const pagination = ref({ page: 1, pages: 0, total: 0, per_page: 50 });
    let request = 0;
    const load = async (page = pagination.value.page) => {
        const id = ++request;
        loading.value = true;
        error.value = '';
        try {
            const data = await api.get(endpoint, { params: { ...filters(), page, per_page: pagination.value.per_page } });
            if (id !== request) return;
            if (!data[key].length && page > Math.max(data.pagination.pages, 1)) {
                return await load(Math.max(data.pagination.pages, 1));
            }
            items.value = data[key];
            pagination.value = data.pagination;
        } catch (e) {
            if (id === request) error.value = e.msg;
        } finally {
            if (id === request) loading.value = false;
        }
    };
    return { items, loading, error, pagination, load };
}

const Layout = {
    template: `
        <div class="shell" @keydown.esc="closeNav(true)">
            <a href="#main-content" class="skip-link" @click.prevent="main.focus()">跳至主要内容</a>
            <header class="topbar">
                <div class="topbar-start">
                    <button ref="navToggle" type="button" class="icon-button nav-toggle" @click="toggleNav" aria-controls="workspace-nav" :aria-expanded="navOpen" :aria-label="navOpen ? '关闭导航' : '打开导航'">
                        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
                    </button>
                    <router-link class="brand" :to="landing"><span class="brand-mark">${hotelMark}</span><span>酒店管理系统<small>HOTEL WORKSPACE</small></span></router-link>
                </div>
                <div class="topbar-end">
                    <router-link to="/profile" class="user-link" aria-label="个人资料"><span class="avatar" aria-hidden="true">{{ store.user?.name?.charAt(0) }}</span><span class="user-copy">{{ store.user?.name }}<small>{{ role }}</small></span></router-link>
                    <button type="button" class="icon-button" @click="logout" :disabled="signingOut" aria-label="退出登录" title="退出登录">
                        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M10 4H5v16h5m5-12 4 4-4 4m4-4H9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
                    </button>
                </div>
            </header>
            <div class="workspace">
                <button v-if="navOpen" class="nav-scrim" type="button" tabindex="-1" aria-label="关闭导航" @click="closeNav(true)"></button>
                <aside id="workspace-nav" class="sidebar" :class="{ 'sidebar-open': navOpen }">
                    <div class="sidebar-caption">工作台 / {{ role }}</div>
                    <nav ref="nav" aria-label="工作台导航">
                        <div v-for="[label, items] in menus" :key="label" class="nav-group">
                            <p>{{ label }}</p>
                            <router-link v-for="[path, name, mark] in items" :key="path" :to="path" class="sidebar-item" exact-active-class="active" @click="closeNav()">
                                <span class="nav-symbol" aria-hidden="true">{{ mark }}</span>{{ name }}
                            </router-link>
                        </div>
                    </nav>
                </aside>
                <main ref="main" id="main-content" class="workspace-main" tabindex="-1"><slot></slot></main>
            </div>
        </div>
    `,
    setup() {
        const router = useRouter();
        const route = useRoute();
        const navOpen = ref(false), nav = ref(null), navToggle = ref(null), main = ref(null), signingOut = ref(false);
        const role = computed(() => roleNames[store.user?.role]);
        const landing = computed(() => roleHome(store.user?.role));
        const menus = computed(() => {
            const guest = [['/', '住宿首页', '首'], ['/checkin', '入住 / 退房', '房'], ['/service', '服务请求', '服'], ['/service-history', '服务记录', '记'], ['/group', '团员管理', '团']];
            const clean = ['/manage/clean', '清洁管理', '清'];
            const medical = ['/manage/medical', '医疗管理', '医'];
            const history = ['/service-history', '服务记录', '记'];
            const byRole = {
                0: ['住宿服务', guest],
                1: ['清洁任务', [['/cleaner', '清洁工作台', '台'], clean, history]],
                2: ['医疗任务', [medical, history]],
                10: ['运营管理', [['/admin/dashboard', '数据总览', '总'], ['/admin/users', '用户管理', '人'], ['/admin/rooms', '房间管理', '房'],
                    ['/admin/notices', '公告管理', '发'], ['/admin/services', '服务记录', '记'], clean, medical]]
            };
            return [byRole[store.user?.role], ['信息与账户', [['/notice', '酒店公告', '告'], ['/profile', '个人资料', '我'], ['/change-password', '修改密码', '密']]]].filter(Boolean);
        });
        const closeNav = (restoreFocus = false) => {
            if (!navOpen.value) return;
            navOpen.value = false;
            if (restoreFocus) navToggle.value?.focus();
        };
        const toggleNav = async () => {
            if (navOpen.value) return closeNav(true);
            navOpen.value = true;
            await nextTick();
            nav.value?.querySelector('a.active, a')?.focus();
        };
        watch(() => route.path, async () => {
            closeNav();
            await nextTick();
            main.value?.focus();
        });
        const logout = async () => {
            signingOut.value = true;
            try { await store.logout(); await router.replace('/login'); }
            catch (e) { if (e.status !== 401) showToast(e.msg, 'error'); }
            finally { signingOut.value = false; }
        };
        return { store, role, landing, menus, nav, navToggle, main, navOpen, closeNav, toggleNav, logout, signingOut };
    }
};

// ==================== 登录 ====================
const AuthShell = {
    props: { title: String, subtitle: String },
    template: `
        <main class="auth-shell">
            <section class="auth-cover" aria-label="酒店工作台">
                <div class="brand"><span class="brand-mark">${hotelMark}</span><span>酒店管理系统<small>HOTEL WORKSPACE</small></span></div>
                <div class="auth-cover-copy"><p class="eyebrow">住宿 · 服务 · 运营</p><p>让每一次入住，<br>井然有序。</p><span>住客服务与酒店运营，一个入口。</span></div>
                <span class="auth-cover-caption">酒店服务中心</span>
            </section>
            <section class="auth-form">
                <div class="auth-panel"><p class="eyebrow">酒店工作台</p><h1>{{ title }}</h1><p class="auth-subtitle">{{ subtitle }}</p><slot></slot></div>
            </section>
        </main>
    `
};

const Login = {
    template: `
        <AuthShell title="登录账户" subtitle="使用身份证号或已有账号进入工作台。">
            <p v-if="error" class="form-error" role="alert">{{ error }}</p>
            <form @submit.prevent="submit" class="form-stack">
                <label>身份证号 / 账号<input v-model.trim="form.id_card" autocomplete="username" required class="input"></label>
                <label>密码<input v-model="form.password" :type="show ? 'text' : 'password'" autocomplete="current-password" required class="input"></label>
                <label class="check-label"><input v-model="show" type="checkbox">显示密码</label>
                <button type="submit" :disabled="busy" class="btn btn-primary">{{ busy ? '登录中…' : '登录' }}</button>
            </form>
            <p class="auth-switch">没有住客账户？ <router-link to="/register">注册住客账户</router-link></p>
        </AuthShell>
    `,
    setup() {
        const router = useRouter(), route = useRoute();
        const form = reactive({ id_card: '', password: '' });
        const busy = ref(false), error = ref(''), show = ref(false);
        const submit = async () => {
            busy.value = true;
            error.value = '';
            try {
                const { user } = await api.post('/login', form);
                store.setUser(user);
                const target = route.query.redirect;
                await router.replace(typeof target === 'string' && /^\/(?![\/\\])/.test(target) ? target : roleHome(user.role));
            } catch (e) { error.value = e.msg; }
            finally { busy.value = false; }
        };
        return { form, busy, error, show, submit };
    }
};

// ==================== 注册 ====================
const Register = {
    template: `
        <AuthShell title="注册住客账户" subtitle="请填写入住人信息；团号由酒店管理员分配。">
            <p v-if="error" class="form-error" role="alert">{{ error }}</p>
            <form @submit.prevent="submit" class="form-stack">
                <label>姓名<input v-model.trim="form.name" autocomplete="name" required class="input"></label>
                <label>身份证号<input v-model.trim="form.id_card" :pattern="idPattern" maxlength="18" title="请输入中国大陆 18 位身份证号" required class="input"></label>
                <label>手机号<input v-model.trim="form.phone" type="tel" autocomplete="tel-national" :pattern="phonePattern" maxlength="11" title="请输入有效的 11 位手机号" required class="input"></label>
                <label>密码<input v-model="form.password" type="password" autocomplete="new-password" :pattern="passwordPattern" :title="passwordHint" required class="input"><small>{{ passwordHint }}</small></label>
                <label>确认密码<input v-model="form.confirm_password" type="password" autocomplete="new-password" required class="input"></label>
                <button type="submit" :disabled="busy" class="btn btn-primary">{{ busy ? '注册中…' : '注册' }}</button>
            </form>
            <p class="auth-switch">已有账户？ <router-link to="/login">返回登录</router-link></p>
        </AuthShell>
    `,
    setup() {
        const router = useRouter();
        const form = reactive({ name: '', phone: '', id_card: '', password: '', confirm_password: '' });
        const busy = ref(false), error = ref('');
        const submit = async () => {
            error.value = '';
            if (form.password !== form.confirm_password) {
                error.value = '两次输入的密码不一致';
                return;
            }
            busy.value = true;
            try {
                const { user } = await api.post('/regist', form);
                store.setUser(user);
                await router.replace('/');
            } catch (e) { error.value = e.msg; }
            finally { busy.value = false; }
        };
        return { form, busy, error, submit, idPattern, phonePattern, passwordPattern, passwordHint };
    }
};

// ==================== 首页 ====================
const Home = {
    template: `
        <Layout>
            <section class="guest-hero">
                <div>
                    <p class="eyebrow">住客服务 · 住宿首页</p>
                    <h1>欢迎回来，{{ store.user?.name }}</h1>
                    <p>{{ store.hasRoom ? '查看房间信息，或随时提交清洁和医疗服务请求。' : '办理入住后，即可在这里查看房间并申请服务。' }}</p>
                    <router-link :to="store.hasRoom ? '/service' : '/checkin'" class="btn hero-action">{{ store.hasRoom ? '请求服务' : '申请入住' }} <span aria-hidden="true">↗</span></router-link>
                </div>
                <div class="stay-card">
                    <div class="stay-heading"><span>我的住宿</span><span class="badge" :class="store.hasRoom ? 'badge-success' : 'badge-warning'">{{ store.hasRoom ? '已入住' : '未入住' }}</span></div>
                    <p>{{ store.hasRoom ? roomLabel(store.user.hotel) : '暂无房间' }}</p>
                    <dl class="stay-details"><div><dt>团号</dt><dd>{{ store.user?.group_number ?? '未分配' }}</dd></div><div><dt>入住时间</dt><dd>{{ store.user?.checkin_time || (store.hasRoom ? '未记录' : '—') }}</dd></div></dl>
                </div>
            </section>
            <section class="guest-shortcuts">
                <div class="page-heading"><p class="eyebrow">快捷入口</p><h2>住宿服务</h2></div>
                <div class="shortcut-grid">
                    <router-link v-for="[path, mark, title, description] in links" :key="path" :to="path" class="card shortcut">
                        <span class="shortcut-mark" aria-hidden="true">{{ mark }}</span><div><h3>{{ title }}</h3><p>{{ description }}</p></div><span class="shortcut-arrow" aria-hidden="true">›</span>
                    </router-link>
                </div>
            </section>
        </Layout>
    `,
    setup() {
        const links = [
            ['/checkin', '房', '入住 / 退房', '管理当前住宿'],
            ['/service-history', '记', '服务记录', '查看申请进度和处理结果'],
            ['/notice', '告', '酒店公告', '查看最新通知与安排'],
            ['/group', '团', '团员管理', '查看同团住客和房间']
        ];
        return { store, links, roomLabel };
    }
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
                        <p class="text-gray-500 mb-6">入住时间：{{ store.user.checkin_time || '未记录' }}</p>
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
            <div class="page-heading split-heading">
                <div><p class="eyebrow">住宿服务</p><h1>团员管理</h1><p>{{ inGroup ? '当前团号：' + store.user.group_number : '您的账户尚未分团。' }}</p></div>
                <button v-if="inGroup" class="btn btn-primary" @click="openAdd">添加团员</button>
            </div>
            <LoadState :loading="loading" :error="error" :retry="load" :empty="!inGroup ? '请联系酒店管理员分配团号。' : !members.length ? '暂无团员。' : ''">
                <div class="card table-scroll" tabindex="0" role="region" aria-label="同团住客列表">
                    <table class="table"><thead><tr><th scope="col">姓名</th><th scope="col">房间</th></tr></thead>
                        <tbody><tr v-for="(member, index) in members" :key="member.id ?? index"><td>{{ member.name }}</td><td>{{ roomLabel(member.hotel) }}</td></tr></tbody>
                    </table>
                </div>
            </LoadState>
            <Modal v-if="adding" title="添加团员" :busy="busy" @close="adding = false">
                <p class="muted mb-4">新住客将加入团 {{ store.user.group_number }}，您将保持当前登录账户。</p>
                <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
                <form class="form-stack" @submit.prevent="submit">
                    <label>姓名<input v-model.trim="form.name" required class="input" autofocus></label>
                    <label>身份证号<input v-model.trim="form.id_card" :pattern="idPattern" maxlength="18" title="请输入中国大陆 18 位身份证号" required class="input"></label>
                    <label>手机号<input v-model.trim="form.phone" type="tel" :pattern="phonePattern" maxlength="11" title="请输入有效的 11 位手机号" required class="input"></label>
                    <label>初始密码<input v-model="form.password" type="password" autocomplete="new-password" :pattern="passwordPattern" :title="passwordHint" required class="input"><small>{{ passwordHint }}</small></label>
                    <div class="toolbar dialog-actions"><button type="button" :disabled="busy" class="btn btn-outline" @click="adding = false">取消</button><button type="submit" :disabled="busy" class="btn btn-primary">{{ busy ? '添加中…' : '添加' }}</button></div>
                </form>
            </Modal>
        </Layout>
    `,
    setup() {
        const members = ref([]), loading = ref(true), error = ref('');
        const inGroup = computed(() => store.user?.group_number != null);
        const adding = ref(false), busy = ref(false), formError = ref('');
        const form = reactive({ name: '', id_card: '', phone: '', password: '' });
        const load = async () => {
            loading.value = true;
            error.value = '';
            try { members.value = (await api.get('/group/members')).members; }
            catch (e) { error.value = e.msg; }
            finally { loading.value = false; }
        };
        const openAdd = () => {
            Object.assign(form, { name: '', id_card: '', phone: '', password: '' });
            formError.value = '';
            adding.value = true;
        };
        const submit = async () => {
            busy.value = true;
            formError.value = '';
            try {
                const { msg } = await api.post('/group/members', form);
                adding.value = false;
                showToast(msg || '团员已添加');
                await load();
            } catch (e) { formError.value = e.msg; }
            finally { busy.value = false; }
        };
        onMounted(load);
        return { store, members, loading, error, load, inGroup, adding, busy, formError, form, openAdd, submit, roomLabel, idPattern, phonePattern, passwordPattern, passwordHint };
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
            await loadStats();
            loading.value = false;
            // canvas 在 loading 结束才挂载，必须等 DOM 更新后再建图
            await nextTick();
            await loadTrend();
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
            <div class="page-heading split-heading">
                <div><p class="eyebrow">运营管理</p><h1>用户管理</h1><p>管理住客、工作人员和团号分配。</p></div>
                <div class="toolbar"><button class="btn btn-outline" @click="openImport">导入 CSV</button><button class="btn btn-primary" @click="openUser()">添加用户</button></div>
            </div>
            <section class="card settings-strip" aria-label="公共注册设置">
                <div><strong>开放住客自助注册</strong><p class="muted">关闭后，住客仍可由管理员添加或导入。</p></div>
                <label v-if="registration !== null" class="check-label"><input type="checkbox" aria-label="开放住客自助注册" :checked="registration" :disabled="settingsBusy" @change="toggleRegistration">{{ registration ? '已开放' : '已关闭' }}</label>
                <span v-else-if="settingsBusy" role="status">正在读取…</span>
                <button v-else class="btn btn-outline" @click="loadSettings">重试</button>
                <p v-if="settingsError" class="form-error" role="alert">{{ settingsError }}</p>
            </section>
            <form class="list-filters" @submit.prevent="load(1)">
                <label>搜索用户<input v-model.trim="search" type="search" class="input" placeholder="姓名、身份证号或手机号"></label>
                <label>角色<select v-model="roleFilter" class="input" @change="load(1)"><option value="">全部角色</option><option v-for="role in roleOptions" :key="role" :value="role">{{ roleNames[role] }}</option></select></label>
                <button type="submit" class="btn btn-outline">搜索</button>
            </form>
            <LoadState :loading="loading" :error="error" :retry="load" :empty="!items.length ? '未找到符合条件的用户。' : ''">
                <div class="card table-scroll" tabindex="0" role="region" aria-label="用户列表">
                    <table class="table admin-table">
                        <thead><tr><th scope="col">姓名</th><th scope="col">身份证号 / 账号</th><th scope="col">手机号</th><th scope="col">角色</th><th scope="col">团号</th><th scope="col">房间</th><th scope="col">操作</th></tr></thead>
                        <tbody><tr v-for="user in items" :key="user.id">
                            <th scope="row">{{ user.name }}</th><td>{{ user.id_card }}</td><td>{{ user.phone || '—' }}</td><td><span class="badge badge-info">{{ roleNames[user.role] }}</span></td>
                            <td>{{ user.group_number ?? '—' }}</td><td>{{ roomLabel(user.hotel) }}</td>
                            <td><div class="row-actions"><button class="action-link" :aria-label="'编辑 ' + user.name" @click="openUser(user)">编辑</button><button v-if="user.id !== store.user?.id" class="action-link danger-text" :aria-label="'删除 ' + user.name" @click="openDelete(user)">删除</button></div></td>
                        </tr></tbody>
                    </table>
                </div>
                <Paging :pagination="pagination" @page="load"></Paging>
            </LoadState>
            <Modal v-if="modal === 'user'" :title="recordId ? '编辑用户' : '添加用户'" :busy="busy" @close="modal = ''">
                <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
                <form class="form-stack" @submit.prevent="saveUser">
                    <label>姓名<input v-model.trim="form.name" required class="input" autofocus></label>
                    <label v-if="!recordId">身份证号 / 账号<input v-model.trim="form.id_card" required class="input"></label>
                    <label>手机号（选填）<input v-model.trim="form.phone" type="tel" :pattern="phonePattern" maxlength="11" title="请输入有效的 11 位手机号" class="input"></label>
                    <label v-if="!recordId">初始密码<input v-model="form.password" type="password" autocomplete="new-password" :pattern="passwordPattern" :title="passwordHint" required class="input"><small>{{ passwordHint }}</small></label>
                    <label>角色<select v-model.number="form.role" class="input" :disabled="recordId === store.user?.id"><option v-for="role in roleOptions" :key="role" :value="role">{{ roleNames[role] }}</option></select></label>
                    <label>团号（选填）<input v-model.number="form.group_number" type="number" class="input"></label>
                    <div class="toolbar dialog-actions"><button type="button" :disabled="busy" class="btn btn-outline" @click="modal = ''">取消</button><button type="submit" :disabled="busy" class="btn btn-primary">{{ busy ? '保存中…' : '保存' }}</button></div>
                </form>
            </Modal>
            <Modal v-if="modal === 'import'" title="批量导入住客" :busy="busy" @close="modal = ''">
                <p class="muted mb-4">请上传 UTF-8 编码的 CSV，保留表头及其顺序。初始密码须至少 8 位并包含字母和数字。</p>
                <a href="/static/template.csv" download class="action-link">下载 CSV 模板</a>
                <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
                <form class="form-stack mt-4" @submit.prevent="importUsers">
                    <label>CSV 文件<input type="file" name="fileName" accept=".csv,text/csv" required class="input" @change="file = $event.target.files[0]"></label>
                    <div class="toolbar dialog-actions"><button type="button" :disabled="busy" class="btn btn-outline" @click="modal = ''">取消</button><button type="submit" :disabled="busy" class="btn btn-primary">{{ busy ? '导入中…' : '开始导入' }}</button></div>
                </form>
            </Modal>
            <Modal v-if="modal === 'delete'" title="删除用户" :busy="busy" @close="modal = ''">
                <p>确定删除「{{ form.name }}」？此操作不可恢复。</p>
                <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
                <div class="toolbar dialog-actions"><button :disabled="busy" class="btn btn-outline" autofocus @click="modal = ''">取消</button><button :disabled="busy" class="btn btn-danger" @click="deleteUser">{{ busy ? '删除中…' : '删除用户' }}</button></div>
            </Modal>
        </Layout>
    `,
    setup() {
        const search = ref(''), roleFilter = ref('');
        const list = usePagedList('/admin/users', 'users', () => ({ search: search.value, role: roleFilter.value }));
        const roleOptions = [0, 1, 2, 10];
        const modal = ref(''), recordId = ref(null), busy = ref(false), formError = ref(''), file = ref(null);
        const form = reactive({ name: '', id_card: '', phone: '', password: '', role: 0, group_number: '' });
        const registration = ref(null), settingsBusy = ref(true), settingsError = ref('');
        const updateSettings = async request => {
            settingsBusy.value = true;
            settingsError.value = '';
            try {
                const data = await request();
                registration.value = data.registration_enabled;
                if (data.msg) showToast(data.msg);
            } catch (e) { settingsError.value = e.msg; }
            finally { settingsBusy.value = false; }
        };
        const loadSettings = () => updateSettings(() => api.get('/admin/settings'));
        const toggleRegistration = event => {
            const enabled = event.target.checked;
            event.target.checked = registration.value;
            return updateSettings(() => api.put('/admin/settings', { registration_enabled: enabled }));
        };
        const openUser = user => {
            recordId.value = user?.id ?? null;
            Object.assign(form, { name: user?.name ?? '', id_card: '', phone: user?.phone ?? '', password: '', role: user?.role ?? 0, group_number: user?.group_number ?? '' });
            formError.value = '';
            modal.value = 'user';
        };
        const openImport = () => { file.value = null; formError.value = ''; modal.value = 'import'; };
        const openDelete = user => { recordId.value = user.id; form.name = user.name; formError.value = ''; modal.value = 'delete'; };
        const mutate = async (request, page) => {
            busy.value = true;
            formError.value = '';
            try {
                const { msg } = await request();
                modal.value = '';
                showToast(msg);
                await list.load(page);
            } catch (e) { formError.value = e.msg; }
            finally { busy.value = false; }
        };
        const saveUser = () => {
            const { name, phone, role, group_number } = form;
            const payload = { name, phone, role, group_number: group_number === '' ? null : group_number };
            if (recordId.value) return mutate(async () => {
                const data = await api.put('/admin/users/' + recordId.value, payload);
                if (recordId.value === store.user?.id) store.setUser({ ...store.user, ...payload });
                return data;
            });
            return mutate(() => api.post('/admin/users', { ...payload, id_card: form.id_card, password: form.password }), 1);
        };
        const deleteUser = () => mutate(() => api.delete('/admin/users/' + recordId.value));
        const importUsers = () => {
            const payload = new FormData();
            payload.append('fileName', file.value);
            return mutate(() => api.post('/enter', payload, { timeout: 120000 }), 1);
        };
        onMounted(() => { list.load(1); loadSettings(); });
        return { ...list, store, search, roleFilter, roleNames, roleOptions, roomLabel, modal, busy, recordId, formError, form, file, registration,
            settingsBusy, settingsError, loadSettings, toggleRegistration, openUser, saveUser, openImport, importUsers, openDelete, deleteUser, phonePattern, passwordPattern, passwordHint };
    }
};

// ==================== 管理员-房间管理 ====================
const AdminRooms = {
    template: `
        <Layout>
            <div class="page-heading split-heading">
                <div><p class="eyebrow">运营管理</p><h1>房间管理</h1><p>查看房态，办理入住、退房和清洁交接。</p></div>
                <button class="btn btn-primary" @click="openCheckin()">办理入住</button>
            </div>
            <form class="list-filters" @submit.prevent="load(1)">
                <label>楼栋<input type="search" v-model.trim="block" class="input" placeholder="全部楼栋，如 A"></label>
                <label>房态<select v-model="status" class="input" @change="load(1)"><option value="">全部状态</option><option value="occupied">已入住</option><option value="available">空闲</option><option value="dirty">待清洁</option></select></label>
                <button type="submit" class="btn btn-outline">筛选</button>
            </form>
            <LoadState :loading="loading" :error="error" :retry="load" :empty="!items.length ? '未找到符合条件的房间。' : ''">
                <div class="room-grid">
                    <button v-for="room in items" :key="room.id" class="card room-card" @click="openRoom(room)">
                        <strong>{{ roomLabel(room) }}</strong><span class="badge" :class="roomBadge(room)">{{ room.status }}</span><span class="muted">{{ room.occupant?.name || '查看详情' }}</span>
                    </button>
                </div>
                <Paging :pagination="pagination" @page="load"></Paging>
            </LoadState>
            <Modal v-if="modal === 'room'" :title="'房间 · ' + roomLabel(selected)" :busy="busy" @close="modal = ''">
                <dl class="room-details">
                    <div><dt>房态</dt><dd><span class="badge" :class="roomBadge(selected)">{{ selected.status }}</span></dd></div>
                    <div v-if="selected.occupant"><dt>住客</dt><dd>{{ selected.occupant.name }}</dd></div>
                </dl>
                <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
                <div class="toolbar dialog-actions">
                    <button class="btn btn-outline" :disabled="busy" @click="modal = ''">关闭</button>
                    <button v-if="!selected.check && selected.clean" class="btn btn-primary" @click="openCheckin(selected)">为此房间办理入住</button>
                    <button v-else-if="!selected.check" class="btn btn-success" :disabled="busy" @click="markClean">标记为已清洁</button>
                    <button v-else-if="selected.occupant" class="btn btn-danger" @click="modal = 'checkout'">办理退房</button>
                </div>
            </Modal>
            <Modal v-if="modal === 'checkin'" title="办理入住" :busy="busy" @close="modal = ''">
                <p class="muted mb-4">{{ selected ? '指定房间：' + roomLabel(selected) : '系统将自动分配空闲且已清洁的房间。' }}</p>
                <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
                <form class="form-stack" @submit.prevent="checkin">
                    <fieldset class="choice-group"><legend>入住人</legend>
                        <label class="check-label"><input v-model="newGuest" type="radio" name="guest-type" :value="false"> 已有账号</label>
                        <label class="check-label"><input v-model="newGuest" type="radio" name="guest-type" :value="true"> 新建住客</label>
                    </fieldset>
                    <label>{{ newGuest ? '身份证号' : '身份证号 / 账号' }}<input v-model.trim="form.id_card" autocomplete="off" :pattern="newGuest ? idPattern : null" :title="newGuest ? '请输入中国大陆 18 位身份证号' : null" required class="input" autofocus></label>
                    <template v-if="newGuest">
                        <label>姓名<input v-model.trim="form.name" required class="input"></label>
                        <label>初始密码<input v-model="form.password" type="password" autocomplete="new-password" :pattern="passwordPattern" :title="passwordHint" required class="input"><small>{{ passwordHint }}</small></label>
                        <label>手机号（选填）<input v-model.trim="form.phone" type="tel" :pattern="phonePattern" maxlength="11" title="请输入有效的 11 位手机号" class="input"></label>
                        <label>团号（选填）<input v-model.number="form.group_number" type="number" class="input"></label>
                    </template>
                    <div class="toolbar dialog-actions"><button type="button" class="btn btn-outline" :disabled="busy" @click="modal = ''">取消</button><button type="submit" class="btn btn-primary" :disabled="busy">{{ busy ? '办理中…' : '确认入住' }}</button></div>
                </form>
            </Modal>
            <Modal v-if="modal === 'checkout'" title="确认退房" :busy="busy" @close="modal = ''">
                <p>确定为「{{ selected.occupant.name }}」办理退房？房间随后将进入待清洁状态。</p>
                <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
                <div class="toolbar dialog-actions"><button class="btn btn-outline" :disabled="busy" autofocus @click="modal = 'room'">取消</button><button class="btn btn-danger" :disabled="busy" @click="checkout">{{ busy ? '办理中…' : '确认退房' }}</button></div>
            </Modal>
        </Layout>
    `,
    setup() {
        const block = ref(''), status = ref('');
        const list = usePagedList('/admin/rooms', 'rooms', () => ({ block: block.value, status: status.value }));
        const selected = ref(null), modal = ref(''), busy = ref(false), newGuest = ref(false), formError = ref('');
        const form = reactive({ id_card: '', name: '', password: '', phone: '', group_number: '' });
        const roomBadge = room => room.check ? 'badge-danger' : room.clean ? 'badge-success' : 'badge-warning';
        const openRoom = room => { selected.value = room; formError.value = ''; modal.value = 'room'; };
        const openCheckin = (room = null) => {
            selected.value = room;
            newGuest.value = false;
            Object.assign(form, { id_card: '', name: '', password: '', phone: '', group_number: '' });
            formError.value = '';
            modal.value = 'checkin';
        };
        const mutate = async request => {
            busy.value = true;
            formError.value = '';
            try {
                const { msg } = await request();
                modal.value = '';
                showToast(msg);
                await list.load();
            } catch (e) { formError.value = e.msg; }
            finally { busy.value = false; }
        };
        const checkin = () => {
            const payload = newGuest.value ? { ...form, group_number: form.group_number === '' ? null : form.group_number } : { id_card: form.id_card };
            if (selected.value) payload.room_id = selected.value.id;
            return mutate(() => api.post('/admin/checkin', payload));
        };
        const markClean = () => mutate(() => api.put('/admin/rooms/' + selected.value.id, { clean: true }));
        const checkout = () => mutate(() => api.post('/admin/checkout', { user_id: selected.value.occupant.id }));
        onMounted(() => list.load(1));
        return { ...list, block, status, selected, modal, busy, newGuest, formError, form, roomLabel, roomBadge, openRoom, openCheckin,
            checkin, markClean, checkout, idPattern, phonePattern, passwordPattern, passwordHint };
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
const protectedRoute = (path, component, title, roles) => ({ path, component, meta: { title, roles, requiresAuth: true } });
const routes = [
    protectedRoute('/', Home, '住宿首页', [0]),
    { path: '/login', component: Login, meta: { title: '登录账户', guest: true } },
    { path: '/register', alias: '/regist', component: Register, meta: { title: '注册住客账户', guest: true } },
    protectedRoute('/checkin', Checkin, '入住 / 退房', [0]),
    protectedRoute('/service', Service, '服务请求', [0]),
    protectedRoute('/change-password', ChangePassword, '修改密码'),
    protectedRoute('/notice', Notice, '酒店公告'),
    protectedRoute('/manage/clean', ServiceManage, '清洁管理', [1, 10]),
    protectedRoute('/manage/medical', ServiceManage, '医疗管理', [2, 10]),
    protectedRoute('/group', Group, '团员管理', [0]),
    protectedRoute('/service-history', ServiceHistory, '服务记录', [0, 1, 2]),
    protectedRoute('/profile', Profile, '个人资料'),
    { path: '/admin', redirect: '/admin/dashboard' },
    protectedRoute('/admin/dashboard', AdminDashboard, '数据总览', [10]),
    protectedRoute('/admin/users', AdminUsers, '用户管理', [10]),
    protectedRoute('/admin/rooms', AdminRooms, '房间管理', [10]),
    protectedRoute('/admin/notices', AdminNotices, '公告管理', [10]),
    protectedRoute('/admin/services', AdminServices, '服务记录', [10]),
    protectedRoute('/cleaner', CleanerDashboard, '清洁工作台', [1]),
];
const legacyAliases = {
    '/user': '/', '/user/regist': '/register', '/user/changepw': '/change-password', '/user/checkout': '/checkin',
    '/user/checkgroup': '/group', '/user/checkclean': '/manage/clean', '/user/checkmedical': '/manage/medical', '/user/logout': '/'
};
for (const { path } of routes.slice()) {
    if (path !== '/') legacyAliases['/user' + path] = path;
}
for (const [path, redirect] of Object.entries(legacyAliases)) routes.push({ path, redirect });
routes.push({ path: '/:pathMatch(.*)*', component: ErrorPage, meta: { title: '页面不存在' } });

const router = createRouter({
    history: createWebHistory(), routes,
    scrollBehavior: (_to, _from, saved) => saved || { top: 0 }
});
let sessionChecked = false;
router.beforeEach(async to => {
    if (!sessionChecked && (to.meta.requiresAuth || to.meta.guest)) {
        store.loading = true;
        try { await store.fetchUser(); sessionChecked = true; }
        catch (e) { showToast(e.msg, 'error'); }
        finally { store.loading = false; }
    }
    if (to.meta.requiresAuth && !store.user) return { path: '/login', query: { redirect: to.fullPath } };
    if (store.user && to.meta.guest) return roleHome(store.user.role);
    if (to.meta.roles && !to.meta.roles.includes(store.user?.role)) {
        if (to.path !== '/') showToast('当前账户无权访问该页面', 'error');
        return roleHome(store.user.role);
    }
});
router.afterEach((to, _from, failure) => {
    if (failure) return;
    document.title = to.meta.title + ' · 酒店管理系统';
    nextTick(() => document.getElementById('main-content')?.focus({ preventScroll: true }));
});
handleUnauthorized(() => {
    if (!store.user) return;
    const current = router.currentRoute.value;
    store.setUser(null);
    showToast('登录已过期，请重新登录', 'error');
    router.replace({ path: '/login', query: { redirect: current.fullPath } });
});

// ==================== 创建应用 ====================
const app = createApp({ setup() { return { store }; } });
app.component('Layout', Layout);
app.component('AuthShell', AuthShell);
app.component('Modal', Modal);
app.component('LoadState', LoadState);
app.component('Paging', Paging);
app.use(router);
app.mount('#app');
