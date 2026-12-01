// app/static/js/api.js

const api = axios.create({
    baseURL: '/api',
    timeout: 10000,
});

const csrfMeta = document.querySelector('meta[name="csrf-token"]');
let csrfRefresh;

function refreshCsrfToken(previousToken) {
    if (csrfRefresh) return csrfRefresh;
    if (csrfMeta.content !== previousToken) return Promise.resolve();
    csrfRefresh = api.get('/csrf').then(({ csrf_token }) => {
        csrfMeta.content = csrf_token;
    }).finally(() => { csrfRefresh = null; });
    return csrfRefresh;
}

api.interceptors.request.use(config => {
    if (!['get', 'head', 'options'].includes(config.method)) {
        config.headers.set('X-CSRFToken', csrfMeta.content);
    }
    return config;
});

let onUnauthorized;
function handleUnauthorized(callback) {
    onUnauthorized = callback;
}
// 响应拦截器
api.interceptors.response.use(
    ({ data }) => {
        if (data?.error === true) return Promise.reject(data);
        return data;
    },
    async error => {
        const { response, config } = error;
        const status = response?.status;
        const payload = response?.data;
        if (status === 400 && payload?.code === 'csrf_failed' && !config.csrfRetried) {
            config.csrfRetried = true;
            await refreshCsrfToken(config.headers.get('X-CSRFToken'));
            return api(config);
        }
        if (status === 401) onUnauthorized?.();
        throw { error: true, status, code: payload?.code, msg: payload?.msg || '暂时无法连接，请稍后重试' };
    }
);

// Toast 通知
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container') || createToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
    container.appendChild(toast);
    toast.textContent = message;
    setTimeout(() => toast.remove(), type === 'error' ? 6500 : 3500);
}

function createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
    return container;
}
