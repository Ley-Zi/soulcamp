/**
 * SoulCamp - 认证相关JavaScript
 * 登录、注册功能
 */

// API基础URL
const API_BASE = 'php/';

// 页面加载时检查是否已登录
document.addEventListener('DOMContentLoaded', function() {
    checkLoginStatus();
});

// 检查登录状态
function checkLoginStatus() {
    fetch(API_BASE + 'user.php?action=getProfile')
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                // 已登录，跳转到主页
                window.location.href = 'html/home.html';
            }
        })
        .catch(err => console.log('未登录'));
}

// 显示注册表单
function showRegister() {
    document.getElementById('loginBox').classList.add('hidden');
    document.getElementById('registerBox').classList.remove('hidden');
}

// 显示登录表单
function showLogin() {
    document.getElementById('registerBox').classList.add('hidden');
    document.getElementById('loginBox').classList.remove('hidden');
}

// 登录表单提交
document.getElementById('loginForm')?.addEventListener('submit', function(e) {
    e.preventDefault();
    
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    
    if (!username || !password) {
        showToast('请填写用户名和密码', 'error');
        return;
    }
    
    fetch(API_BASE + 'user.php?action=login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            showToast('登录成功！', 'success');
            setTimeout(() => {
                window.location.href = 'html/home.html';
            }, 500);
        } else {
            showToast(data.message, 'error');
        }
    })
    .catch(err => {
        showToast('登录失败，请检查网络', 'error');
        console.error(err);
    });
});

// 注册表单提交
document.getElementById('registerForm')?.addEventListener('submit', function(e) {
    e.preventDefault();
    
    const username = document.getElementById('regUsername').value.trim();
    const password = document.getElementById('regPassword').value;
    const nickname = document.getElementById('regNickname').value.trim();
    const school = document.getElementById('regSchool').value.trim();
    const college = document.getElementById('regCollege').value.trim();
    
    if (!username || !password) {
        showToast('请填写用户名和密码', 'error');
        return;
    }
    
    if (password.length < 6) {
        showToast('密码长度至少6位', 'error');
        return;
    }
    
    fetch(API_BASE + 'user.php?action=register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, nickname, school, college })
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            showToast('注册成功！正在跳转...', 'success');
            setTimeout(() => {
                window.location.href = 'html/home.html';
            }, 500);
        } else {
            showToast(data.message, 'error');
        }
    })
    .catch(err => {
        showToast('注册失败，请检查网络', 'error');
        console.error(err);
    });
});

// 显示提示消息
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = 'toast ' + type + ' show';
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// 退出登录
function logout() {
    fetch(API_BASE + 'user.php?action=logout')
        .then(res => res.json())
        .then(data => {
            window.location.href = '../index.html';
        })
        .catch(() => {
            window.location.href = '../index.html';
        });
}
