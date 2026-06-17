# Phase 3: 前端重构升级美化 - 详细计划

## 目标
现代化前端架构，提升用户体验，修复所有前端 bug。

---

## 任务 3.1: 紧急修复 (P0)

### 任务 3.1.1: 修复 index.html 冗余 HTML

**当前状态**:
```html
<!-- app/templates/index.html -->
{% extends 'layout.html' %}
{% block body %}
<h1>Weclcome</h1>
{% endblock %}

<!-- 以下 6-85 行是冗余的独立 HTML，应删除 -->
<!DOCTYPE html>
<html>
...
</html>
```

**修复方案**: 删除第 6-85 行的冗余 HTML。

**涉及文件**: `app/templates/index.html`

---

### 任务 3.1.2: 修复密码字段 type

**当前状态**:
```html
<!-- app/templates/changepw.html:14 -->
<input type="text" class="form-control" name="old_password" placeholder="请输入原始密码">
```

**修复方案**:
```html
<input type="password" class="form-control" name="old_password" placeholder="请输入原始密码">
```

**涉及文件**: `app/templates/changepw.html`

---

### 任务 3.1.3: 修复 checkgroup 密码字段

**当前状态**:
```html
<!-- app/templates/checkgroup.html:43-44 -->
<input type="text" class="form-control" id="password" name="password" placeholder="请输入密码">
<input type="text" class="form-control" id="password1" name="confirm_password" placeholder="请再次输入密码">
```

**修复方案**:
```html
<input type="password" class="form-control" id="password" name="password" placeholder="请输入密码">
<input type="password" class="form-control" id="password1" name="confirm_password" placeholder="请再次输入密码">
```

**涉及文件**: `app/templates/checkgroup.html`

---

### 任务 3.1.4: 修复 JS 选择器 bug

**当前状态**:
```javascript
// app/templates/changepw.html:22
if ( $('password').val() != $('password2').val() ) {
```

**修复方案**:
```javascript
if ( $('#password').val() != $('#password2').val() ) {
```

**涉及文件**: `app/templates/changepw.html`

---

### 任务 3.1.5: 修复表单 action 逗号

**当前状态**:
```html
<!-- app/templates/signin.html:22 -->
<form class="form-signin" role="form", action="/api/login", method="post">
```

**修复方案**:
```html
<form class="form-signin" role="form" action="/api/login" method="post">
```

**涉及文件**: `app/templates/signin.html`

---

## 任务 3.2: 前端架构重构

### 任务 3.2.1: 创建统一的基础模板

**修复方案**:

```html
<!-- app/templates/base.html -->
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="酒店管理系统">
    <title>{% block title %}酒店管理系统{% endblock %}</title>
    
    <!-- Bootstrap 5 CSS -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <!-- Bootstrap Icons -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.0/font/bootstrap-icons.css" rel="stylesheet">
    <!-- 自定义 CSS -->
    <link href="{{ url_for('static', filename='css/custom.css') }}" rel="stylesheet">
    
    {% block extra_css %}{% endblock %}
</head>
<body>
    {% block body %}{% endblock %}
    
    <!-- Bootstrap 5 JS -->
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <!-- jQuery 3.x -->
    <script src="https://cdn.jsdelivr.net/npm/jquery@3.7.0/dist/jquery.min.js"></script>
    <!-- 自定义 JS -->
    <script src="{{ url_for('static', filename='js/app.js') }}"></script>
    
    {% block extra_js %}{% endblock %}
</body>
</html>
```

**涉及文件**: 新建 `app/templates/base.html`

---

### 任务 3.2.2: 重构布局模板

**修复方案**:

```html
<!-- app/templates/layout.html -->
{% extends 'base.html' %}

{% block body %}
<div class="d-flex" id="wrapper">
    <!-- 侧边栏 -->
    <div class="bg-dark text-white" id="sidebar-wrapper" style="width: 250px; min-height: 100vh;">
        <div class="sidebar-heading text-center py-4 fs-5 fw-bold border-bottom">
            <i class="bi bi-building"></i> 酒店管理系统
        </div>
        <div class="list-group list-group-flush">
            <a href="/" class="list-group-item list-group-item-action bg-dark text-white">
                <i class="bi bi-house-door"></i> 首页
            </a>
            <a href="/user/checkin" class="list-group-item list-group-item-action bg-dark text-white">
                <i class="bi bi-box-arrow-in-right"></i> 入住/退房
            </a>
            <a href="/user/service" class="list-group-item list-group-item-action bg-dark text-white">
                <i class="bi bi-tools"></i> 服务请求
            </a>
            <a href="/user/notice" class="list-group-item list-group-item-action bg-dark text-white">
                <i class="bi bi-megaphone"></i> 公告
            </a>
            <a href="/user/changepw" class="list-group-item list-group-item-action bg-dark text-white">
                <i class="bi bi-key"></i> 修改密码
            </a>
            <a href="/user/logout" class="list-group-item list-group-item-action bg-dark text-white">
                <i class="bi bi-box-arrow-left"></i> 退出
            </a>
        </div>
    </div>
    
    <!-- 页面内容 -->
    <div class="flex-grow-1">
        <!-- 顶部导航 -->
        <nav class="navbar navbar-expand-lg navbar-light bg-light border-bottom">
            <div class="container-fluid">
                <button class="btn btn-sm btn-outline-secondary" id="menu-toggle">
                    <i class="bi bi-list"></i>
                </button>
                <div class="ms-auto">
                    <span class="navbar-text">
                        欢迎，{{ current_user.name }}
                    </span>
                </div>
            </div>
        </nav>
        
        <!-- 内容区 -->
        <div class="container-fluid p-4">
            {% block content %}{% endblock %}
        </div>
    </div>
</div>

<script>
$('#menu-toggle').click(function() {
    $('#sidebar-wrapper').toggleClass('d-none');
});
</script>
{% endblock %}
```

**涉及文件**: `app/templates/layout.html`

---

### 任务 3.2.3: 创建独立 JS 文件

**修复方案**:

```javascript
// app/static/js/app.js

// CSRF Token 处理
function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

// AJAX 全局设置
$.ajaxSetup({
    beforeSend: function(xhr, settings) {
        if (!/^(GET|HEAD|OPTIONS|TRACE)$/i.test(settings.type) && !this.crossDomain) {
            xhr.setRequestHeader("X-CSRFToken", getCookie('csrf_token'));
        }
    }
});

// Toast 通知
function showToast(message, type = 'success') {
    const toastContainer = document.getElementById('toast-container') || createToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast align-items-center text-white bg-${type} border-0`;
    toast.setAttribute('role', 'alert');
    toast.innerHTML = `
        <div class="d-flex">
            <div class="toast-body">${message}</div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
        </div>
    `;
    toastContainer.appendChild(toast);
    const bsToast = new bootstrap.Toast(toast);
    bsToast.show();
    toast.addEventListener('hidden.bs.toast', () => toast.remove());
}

function createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container position-fixed top-0 end-0 p-3';
    container.style.zIndex = '1100';
    document.body.appendChild(container);
    return container;
}

// Loading 状态
function showLoading(element) {
    const originalText = element.innerHTML;
    element.innerHTML = '<span class="spinner-border spinner-border-sm" role="status"></span> 加载中...';
    element.disabled = true;
    return originalText;
}

function hideLoading(element, originalText) {
    element.innerHTML = originalText;
    element.disabled = false;
}

// 表单验证
function validateForm(form) {
    let isValid = true;
    form.querySelectorAll('[required]').forEach(input => {
        if (!input.value.trim()) {
            input.classList.add('is-invalid');
            isValid = false;
        } else {
            input.classList.remove('is-invalid');
        }
    });
    return isValid;
}

// AJAX 请求封装
function apiRequest(url, method, data, successCallback, errorCallback) {
    $.ajax({
        url: url,
        type: method,
        data: data,
        success: function(response) {
            if (response.error) {
                showToast(response.msg || '操作失败', 'danger');
                if (errorCallback) errorCallback(response);
            } else {
                showToast(response.msg || '操作成功', 'success');
                if (successCallback) successCallback(response);
            }
        },
        error: function(xhr, status, error) {
            showToast('网络错误，请稍后重试', 'danger');
            if (errorCallback) errorCallback({error: true, msg: error});
        }
    });
}
```

**涉及文件**: 新建 `app/static/js/app.js`

---

### 任务 3.2.4: 创建独立 CSS 文件

**修复方案**:

```css
/* app/static/css/custom.css */

/* 全局样式 */
:root {
    --primary-color: #0d6efd;
    --secondary-color: #6c757d;
    --success-color: #198754;
    --danger-color: #dc3545;
    --warning-color: #ffc107;
    --info-color: #0dcaf0;
}

body {
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    background-color: #f8f9fa;
}

/* 侧边栏样式 */
#sidebar-wrapper {
    transition: width 0.25s;
}

#sidebar-wrapper .list-group-item {
    border: none;
    padding: 12px 20px;
}

#sidebar-wrapper .list-group-item:hover {
    background-color: #495057 !important;
}

#sidebar-wrapper .list-group-item.active {
    background-color: var(--primary-color) !important;
}

/* 卡片样式 */
.card {
    border: none;
    box-shadow: 0 0.125rem 0.25rem rgba(0, 0, 0, 0.075);
    transition: transform 0.2s;
}

.card:hover {
    transform: translateY(-2px);
}

/* 表单样式 */
.form-control:focus {
    border-color: var(--primary-color);
    box-shadow: 0 0 0 0.25rem rgba(13, 110, 253, 0.25);
}

/* 按钮样式 */
.btn {
    border-radius: 0.375rem;
    font-weight: 500;
}

/* 表格样式 */
.table {
    border-color: #dee2e6;
}

.table thead th {
    background-color: #f8f9fa;
    border-bottom-width: 2px;
}

/* 响应式调整 */
@media (max-width: 768px) {
    #sidebar-wrapper {
        position: fixed;
        z-index: 1000;
        transform: translateX(-100%);
    }
    
    #sidebar-wrapper.show {
        transform: translateX(0);
    }
}

/* 动画效果 */
.fade-in {
    animation: fadeIn 0.3s ease-in;
}

@keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
}

/* 状态标签 */
.badge-available {
    background-color: var(--success-color);
}

.badge-occupied {
    background-color: var(--danger-color);
}

.badge-pending {
    background-color: var(--warning-color);
}
```

**涉及文件**: 新建 `app/static/css/custom.css`

---

## 任务 3.3: 技术栈升级

### 任务 3.3.1: 升级 Bootstrap 到 5.x

已在 base.html 中通过 CDN 引入 Bootstrap 5.3.0。

### 任务 3.3.2: 升级 jQuery 到 3.x

已在 base.html 中通过 CDN 引入 jQuery 3.7.0。

### 任务 3.3.3: 添加 Bootstrap Icons

已在 base.html 中通过 CDN 引入 Bootstrap Icons。

### 任务 3.3.4: 添加 CSRF token 到 AJAX

已在 app.js 中实现。

---

## 任务 3.4: 页面重构

### 任务 3.4.1: 重构登录页

**修复方案**:

```html
<!-- app/templates/signin.html -->
{% extends 'base.html' %}

{% block title %}登录 - 酒店管理系统{% endblock %}

{% block body %}
<div class="min-vh-100 d-flex align-items-center justify-content-center bg-light">
    <div class="card shadow-lg" style="width: 400px;">
        <div class="card-body p-5">
            <div class="text-center mb-4">
                <i class="bi bi-building display-4 text-primary"></i>
                <h2 class="mt-3">酒店管理系统</h2>
                <p class="text-muted">请登录您的账户</p>
            </div>
            
            <form id="loginForm">
                <div class="mb-3">
                    <label class="form-label">身份证号</label>
                    <div class="input-group">
                        <span class="input-group-text"><i class="bi bi-person"></i></span>
                        <input type="text" class="form-control" name="id_card" placeholder="请输入身份证号" required>
                    </div>
                </div>
                
                <div class="mb-3">
                    <label class="form-label">密码</label>
                    <div class="input-group">
                        <span class="input-group-text"><i class="bi bi-lock"></i></span>
                        <input type="password" class="form-control" name="password" placeholder="请输入密码" required>
                    </div>
                </div>
                
                <button type="submit" class="btn btn-primary w-100 py-2">
                    <i class="bi bi-box-arrow-in-right"></i> 登录
                </button>
            </form>
            
            <div class="text-center mt-4">
                <span class="text-muted">还没有账户？</span>
                <a href="/user/regist" class="text-decoration-none">立即注册</a>
            </div>
        </div>
    </div>
</div>

<script>
$('#loginForm').submit(function(e) {
    e.preventDefault();
    apiRequest('/api/login', 'POST', $(this).serialize(), function(response) {
        window.location.href = '/';
    });
});
</script>
{% endblock %}
```

**涉及文件**: `app/templates/signin.html`

---

### 任务 3.4.2: 重构注册页

**修复方案**:

```html
<!-- app/templates/register.html -->
{% extends 'base.html' %}

{% block title %}注册 - 酒店管理系统{% endblock %}

{% block body %}
<div class="min-vh-100 d-flex align-items-center justify-content-center bg-light">
    <div class="card shadow-lg" style="width: 500px;">
        <div class="card-body p-5">
            <div class="text-center mb-4">
                <i class="bi bi-person-plus display-4 text-primary"></i>
                <h2 class="mt-3">用户注册</h2>
                <p class="text-muted">创建您的账户</p>
            </div>
            
            <form id="registerForm">
                <div class="row">
                    <div class="col-md-6 mb-3">
                        <label class="form-label">姓名</label>
                        <input type="text" class="form-control" name="name" placeholder="请输入姓名" required>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label">手机号</label>
                        <input type="tel" class="form-control" name="phone" placeholder="请输入手机号" required>
                    </div>
                </div>
                
                <div class="mb-3">
                    <label class="form-label">身份证号</label>
                    <input type="text" class="form-control" name="id_card" placeholder="请输入18位身份证号" required>
                </div>
                
                <div class="mb-3">
                    <label class="form-label">团号</label>
                    <input type="text" class="form-control" name="group_number" placeholder="请输入团号" required>
                </div>
                
                <div class="row">
                    <div class="col-md-6 mb-3">
                        <label class="form-label">密码</label>
                        <input type="password" class="form-control" id="password" name="password" placeholder="至少6位" required>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label">确认密码</label>
                        <input type="password" class="form-control" id="confirm_password" name="confirm_password" placeholder="再次输入密码" required>
                    </div>
                </div>
                
                <button type="submit" class="btn btn-primary w-100 py-2">
                    <i class="bi bi-check2-circle"></i> 注册
                </button>
            </form>
            
            <div class="text-center mt-4">
                <span class="text-muted">已有账户？</span>
                <a href="/user/login" class="text-decoration-none">立即登录</a>
            </div>
        </div>
    </div>
</div>

<script>
$('#registerForm').submit(function(e) {
    e.preventDefault();
    
    if ($('#password').val() !== $('#confirm_password').val()) {
        showToast('两次输入的密码不一致', 'danger');
        return;
    }
    
    apiRequest('/api/regist', 'POST', $(this).serialize(), function(response) {
        window.location.href = '/';
    });
});
</script>
{% endblock %}
```

**涉及文件**: `app/templates/register.html`

---

### 任务 3.4.3: 重构首页

**修复方案**:

```html
<!-- app/templates/index.html -->
{% extends 'layout.html' %}

{% block title %}首页 - 酒店管理系统{% endblock %}

{% block content %}
<div class="fade-in">
    <h2 class="mb-4">
        <i class="bi bi-house-door"></i> 欢迎回来，{{ current_user.name }}
    </h2>
    
    <!-- 统计卡片 -->
    <div class="row mb-4">
        <div class="col-md-4">
            <div class="card bg-primary text-white">
                <div class="card-body">
                    <div class="d-flex justify-content-between">
                        <div>
                            <h6 class="card-subtitle mb-2">我的房间</h6>
                            <h3 class="card-title mb-0">
                                {% if current_user.hotel %}
                                    {{ current_user.hotel.block }}栋 {{ current_user.hotel.room }}号
                                {% else %}
                                    未入住
                                {% endif %}
                            </h3>
                        </div>
                        <i class="bi bi-door-open display-4 opacity-50"></i>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="col-md-4">
            <div class="card bg-success text-white">
                <div class="card-body">
                    <div class="d-flex justify-content-between">
                        <div>
                            <h6 class="card-subtitle mb-2">入住房间数</h6>
                            <h3 class="card-title mb-0">{{ stats.occupied_rooms }}</h3>
                        </div>
                        <i class="bi bi-people display-4 opacity-50"></i>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="col-md-4">
            <div class="card bg-warning text-white">
                <div class="card-body">
                    <div class="d-flex justify-content-between">
                        <div>
                            <h6 class="card-subtitle mb-2">待处理服务</h6>
                            <h3 class="card-title mb-0">{{ stats.pending_services }}</h3>
                        </div>
                        <i class="bi bi-tools display-4 opacity-50"></i>
                    </div>
                </div>
            </div>
        </div>
    </div>
    
    <!-- 快捷操作 -->
    <div class="row">
        <div class="col-md-6">
            <div class="card">
                <div class="card-header">
                    <i class="bi bi-lightning"></i> 快捷操作
                </div>
                <div class="card-body">
                    <div class="d-grid gap-2">
                        <a href="/user/checkin" class="btn btn-outline-primary">
                            <i class="bi bi-box-arrow-in-right"></i> 入住/退房
                        </a>
                        <a href="/user/service" class="btn btn-outline-success">
                            <i class="bi bi-tools"></i> 请求服务
                        </a>
                        <a href="/user/notice" class="btn btn-outline-info">
                            <i class="bi bi-megaphone"></i> 查看公告
                        </a>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="col-md-6">
            <div class="card">
                <div class="card-header">
                    <i class="bi bi-bell"></i> 最新公告
                </div>
                <div class="card-body">
                    {% if notices %}
                        {% for notice in notices[:3] %}
                            <div class="d-flex justify-content-between align-items-center mb-2">
                                <span>{{ notice.title }}</span>
                                <small class="text-muted">{{ notice.time.strftime('%m-%d') }}</small>
                            </div>
                        {% endfor %}
                    {% else %}
                        <p class="text-muted text-center">暂无公告</p>
                    {% endif %}
                </div>
            </div>
        </div>
    </div>
</div>
{% endblock %}
```

**涉及文件**: `app/templates/index.html`

---

### 任务 3.4.4: 重构入住/退房页

**修复方案**:

```html
<!-- app/templates/checkin.html -->
{% extends 'layout.html' %}

{% block title %}入住/退房 - 酒店管理系统{% endblock %}

{% block content %}
<div class="fade-in">
    <h2 class="mb-4">
        <i class="bi bi-box-arrow-in-right"></i> 入住/退房
    </h2>
    
    {% if current_user.hotel %}
    <!-- 已入住状态 -->
    <div class="card mb-4">
        <div class="card-header bg-success text-white">
            <i class="bi bi-check-circle"></i> 已入住
        </div>
        <div class="card-body">
            <div class="row">
                <div class="col-md-6">
                    <h5>{{ current_user.hotel.block }}栋 {{ current_user.hotel.room }}号房</h5>
                    <p class="text-muted">入住时间：{{ current_user.checkin_time.strftime('%Y-%m-%d %H:%M') if current_user.checkin_time else '未知' }}</p>
                </div>
                <div class="col-md-6 text-end">
                    <button id="checkoutBtn" class="btn btn-danger btn-lg">
                        <i class="bi bi-box-arrow-left"></i> 退房
                    </button>
                </div>
            </div>
        </div>
    </div>
    {% else %}
    <!-- 未入住状态 -->
    <div class="card mb-4">
        <div class="card-header">
            <i class="bi bi-info-circle"></i> 房间状态
        </div>
        <div class="card-body text-center">
            <i class="bi bi-door-open display-1 text-muted"></i>
            <h4 class="mt-3">您还没有入住</h4>
            <p class="text-muted">点击下方按钮申请入住</p>
            <button id="checkinBtn" class="btn btn-primary btn-lg">
                <i class="bi bi-box-arrow-in-right"></i> 申请入住
            </button>
        </div>
    </div>
    {% endif %}
    
    <!-- 结果提示 -->
    <div id="result" class="alert d-none" role="alert"></div>
</div>

<script>
$('#checkinBtn').click(function() {
    const btn = $(this);
    const originalText = showLoading(this);
    
    apiRequest('/api/check_in', 'POST', {}, function(response) {
        showToast('入住成功！', 'success');
        setTimeout(() => location.reload(), 1000);
    }, function(error) {
        hideLoading(btn[0], originalText);
    });
});

$('#checkoutBtn').click(function() {
    if (!confirm('确定要退房吗？')) return;
    
    const btn = $(this);
    const originalText = showLoading(this);
    
    apiRequest('/api/check_out', 'POST', {}, function(response) {
        showToast('退房成功！', 'success');
        setTimeout(() => location.reload(), 1000);
    }, function(error) {
        hideLoading(btn[0], originalText);
    });
});
</script>
{% endblock %}
```

**涉及文件**: `app/templates/checkin.html`

---

### 任务 3.4.5: 重构服务页

**修复方案**:

```html
<!-- app/templates/service.html -->
{% extends 'layout.html' %}

{% block title %}服务请求 - 酒店管理系统{% endblock %}

{% block content %}
<div class="fade-in">
    <h2 class="mb-4">
        <i class="bi bi-tools"></i> 服务请求
    </h2>
    
    {% if current_user.hotel %}
    <div class="row">
        <div class="col-md-8">
            <div class="card">
                <div class="card-header">
                    <i class="bi bi-plus-circle"></i> 提交新请求
                </div>
                <div class="card-body">
                    <form id="serviceForm">
                        <div class="mb-3">
                            <label class="form-label">服务类型</label>
                            <select class="form-select" name="type" required>
                                <option value="">请选择服务类型</option>
                                <option value="1">清洁服务</option>
                                <option value="2">医疗服务</option>
                            </select>
                        </div>
                        
                        <div class="mb-3">
                            <label class="form-label">服务内容</label>
                            <textarea class="form-control" name="content" rows="4" placeholder="请描述您的需求..." required></textarea>
                        </div>
                        
                        <button type="submit" class="btn btn-primary">
                            <i class="bi bi-send"></i> 提交请求
                        </button>
                    </form>
                </div>
            </div>
        </div>
        
        <div class="col-md-4">
            <div class="card">
                <div class="card-header">
                    <i class="bi bi-info-circle"></i> 房间信息
                </div>
                <div class="card-body">
                    <p><strong>房间：</strong>{{ current_user.hotel.block }}栋 {{ current_user.hotel.room }}号</p>
                    <p><strong>状态：</strong>
                        {% if current_user.hotel.clean %}
                            <span class="badge bg-success">已清洁</span>
                        {% else %}
                            <span class="badge bg-warning">待清洁</span>
                        {% endif %}
                    </p>
                </div>
            </div>
        </div>
    </div>
    {% else %}
    <div class="alert alert-warning">
        <i class="bi bi-exclamation-triangle"></i> 您还没有入住，无法提交服务请求。
        <a href="/user/checkin" class="alert-link">点击入住</a>
    </div>
    {% endif %}
</div>

<script>
$('#serviceForm').submit(function(e) {
    e.preventDefault();
    
    const btn = $(this).find('button[type="submit"]');
    const originalText = showLoading(btn[0]);
    
    apiRequest('/api/service', 'POST', $(this).serialize(), function(response) {
        showToast('服务请求已提交！', 'success');
        $(this)[0].reset();
    }.bind(this), function(error) {
        hideLoading(btn[0], originalText);
    });
});
</script>
{% endblock %}
```

**涉及文件**: `app/templates/service.html`

---

### 任务 3.4.6-3.4.8: 重构其他页面

类似地重构 notice.html、changepw.html、error.html，遵循相同的设计模式。

---

## 任务 3.5: 交互体验优化

### 任务 3.5.1: 添加 Loading 状态

已在 app.js 中实现 `showLoading` 和 `hideLoading` 函数。

### 任务 3.5.2: 添加成功/失败提示

已在 app.js 中实现 `showToast` 函数，替代 alert。

### 任务 3.5.3: 添加表单验证反馈

已在 app.js 中实现 `validateForm` 函数。

### 任务 3.5.4: 添加响应式侧边栏

已在 layout.html 中实现响应式侧边栏。

### 任务 3.5.5: 添加页面过渡动画

已在 custom.css 中实现 `.fade-in` 动画类。

---

## 任务 3.6: 清理和优化

### 任务 3.6.1: 清理注释代码

删除 signin.html 和 register.html 中注释掉的旧代码。

### 任务 3.6.2: 修复拼写错误

`Weclcome` → `Welcome`

### 任务 3.6.3: 清理不必要的静态文件

删除 npm.js、完整版 CSS 等不必要的文件。

### 任务 3.6.4: 添加 404/500 页面

创建友好的错误页面。

---

## 验证清单

- [ ] 所有页面在 Chrome/Firefox/Safari 正常显示
- [ ] 移动端响应式布局正常
- [ ] 表单验证正常工作
- [ ] AJAX 请求有 Loading 和反馈
- [ ] 无控制台错误
- [ ] 所有图标正常显示
- [ ] 侧边栏可折叠
- [ ] Toast 通知正常显示

---

## 执行顺序

1. **任务 3.1**: 紧急修复
2. **任务 3.2**: 前端架构重构
3. **任务 3.3**: 技术栈升级
4. **任务 3.4**: 页面重构
5. **任务 3.5**: 交互体验优化
6. **任务 3.6**: 清理和优化

---

*完成时间预估: 5-7天*
