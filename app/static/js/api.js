// app/static/js/api.js

const api = axios.create({
    baseURL: '/api',
    timeout: 10000,
});

api.put = function(url, data, config) {
    return api({ method: 'put', url, data, ...config });
};

api.delete = function(url, config) {
    return api({ method: 'delete', url, ...config });
};

// 请求拦截器 - 添加 CSRF Token
api.interceptors.request.use(config => {
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content;
    if (csrfToken) {
        config.headers['X-CSRFToken'] = csrfToken;
    }
    return config;
});

// 响应拦截器
api.interceptors.response.use(
    response => response.data,
    error => {
        const msg = error.response?.data?.msg || '网络错误，请稍后重试';
        return Promise.reject({ error: true, msg });
    }
);

// 工具函数
function objectToFormData(obj) {
    const formData = new FormData();
    for (const key in obj) {
        if (obj[key] !== null && obj[key] !== undefined) {
            formData.append(key, obj[key]);
        }
    }
    return formData;
}

// Toast 通知
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container') || createToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
    return container;
}
