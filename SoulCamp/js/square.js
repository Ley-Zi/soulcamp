/**
 * SoulCamp - 交友广场JavaScript
 * 浏览和筛选兴趣卡片，打招呼功能
 */

const API_BASE = '../php/';

let currentPage = 1;
let currentCategory = '';
let isLoading = false;
let currentGreetingUserId = null;

// 页面加载
document.addEventListener('DOMContentLoaded', function() {
    loadInterests();
});

// 加载兴趣列表
function loadInterests(reset = true) {
    if (isLoading) return;
    isLoading = true;
    
    if (reset) {
        currentPage = 1;
        document.getElementById('interestsGrid').innerHTML = '<div class="loading">正在加载...</div>';
    }
    
    const category = document.getElementById('categoryFilter').value;
    const search = document.getElementById('searchInput').value.trim();
    
    let url = API_BASE + 'interest.php?action=getAllInterests&page=' + currentPage;
    if (category) url += '&category=' + encodeURIComponent(category);
    if (search) url += '&search=' + encodeURIComponent(search);
    
    fetch(url)
        .then(res => res.json())
        .then(data => {
            isLoading = false;
            if (data.success) {
                if (reset) {
                    renderInterests(data.data);
                } else {
                    appendInterests(data.data);
                }
            } else {
                showToast(data.message, 'error');
            }
        })
        .catch(err => {
            isLoading = false;
            console.error('加载失败:', err);
            document.getElementById('interestsGrid').innerHTML = 
                '<div class="empty-state"><div class="empty-icon">😢</div><h3>加载失败</h3><p>请检查网络连接</p></div>';
        });
}

// 渲染兴趣卡片
function renderInterests(interests) {
    const container = document.getElementById('interestsGrid');
    
    if (interests.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-icon">🏕️</div><h3>还没有人分享兴趣</h3><p>成为第一个分享的人吧！</p></div>';
        return;
    }
    
    container.innerHTML = interests.map(item => createInterestCard(item)).join('');
}

// 追加兴趣卡片
function appendInterests(interests) {
    const container = document.getElementById('interestsGrid');
    if (interests.length === 0) {
        showToast('没有更多内容了', 'success');
        return;
    }
    container.innerHTML += interests.map(item => createInterestCard(item)).join('');
}

// 创建兴趣卡片HTML
function createInterestCard(item) {
    const categoryNames = {
        'music': '音乐', 'reading': '阅读', 'sport': '运动', 'photo': '摄影',
        'art': '艺术', 'game': '游戏', 'travel': '旅行', 'food': '美食', 'other': '其他'
    };
    
    const categoryColors = {
        'music': '#ff6b9d', 'reading': '#4ecdc4', 'sport': '#45b7d1', 'photo': '#96ceb4',
        'art': '#dda0dd', 'game': '#ffd93d', 'travel': '#6bcf7f', 'food': '#ff8c42', 'other': '#a8a8a8'
    };
    
    // 处理头像路径
    const avatarUrl = item.avatar ? '../' + item.avatar : '../img/default_avatar.png';
    
    return `
        <div class="square-card">
            <div class="card-user" onclick="viewUserDetail(${item.user_id})">
                <img src="${avatarUrl}" class="user-avatar-small" alt="头像">
                <div class="user-info">
                    <p class="user-name">${escapeHtml(item.nickname || item.username)}</p>
                    <p class="user-school">${escapeHtml(item.school || '未知学校')}</p>
                </div>
            </div>
            <div class="card-body">
                <span class="card-category" style="background: ${categoryColors[item.category]}">
                    ${categoryNames[item.category]}
                </span>
                <h4 class="card-title">${escapeHtml(item.title)}</h4>
                <p class="card-desc">${escapeHtml(item.description) || '暂无描述'}</p>
                <div class="card-tags">
                    ${item.tags ? item.tags.split('，').map(tag => `<span class="tag">${escapeHtml(tag.trim())}</span>`).join('') : ''}
                </div>
                <div class="card-actions">
                    <button class="btn-greet" onclick="showGreetingModal(${item.user_id}, '${escapeHtml(item.nickname || item.username)}', '${escapeHtml(item.title)}', '${avatarUrl}')">
                        打招呼
                    </button>
                    <button class="btn-view" onclick="viewUserDetail(${item.user_id})">查看主页</button>
                </div>
            </div>
        </div>
    `;
}

// 搜索处理
function handleSearch(e) {
    if (e.key === 'Enter') {
        loadInterests();
    }
}

// 加载更多
function loadMore() {
    currentPage++;
    loadInterests(false);
}

// 显示打招呼弹窗
function showGreetingModal(userId, nickname, interestTitle, avatar) {
    currentGreetingUserId = userId;
    document.getElementById('targetUserId').value = userId;
    document.getElementById('targetName').textContent = nickname;
    document.getElementById('targetInterest').textContent = '感兴趣：' + interestTitle;
    document.getElementById('greetingMessage').value = '你好！看到你的' + interestTitle + '，想认识一下~';
    
    // 设置头像
    const avatarUrl = avatar ? avatar : '../img/default_avatar.png';
    document.getElementById('targetAvatar').src = avatarUrl;
    
    document.getElementById('greetingModal').classList.remove('hidden');
}

// 关闭打招呼弹窗
function closeGreetingModal() {
    document.getElementById('greetingModal').classList.add('hidden');
    currentGreetingUserId = null;
}

// 打招呼表单提交
document.getElementById('greetingForm')?.addEventListener('submit', function(e) {
    e.preventDefault();
    
    const data = {
        to_user_id: parseInt(document.getElementById('targetUserId').value),
        message: document.getElementById('greetingMessage').value.trim()
    };
    
    fetch(API_BASE + 'interaction.php?action=sendGreeting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    })
    .then(res => res.json())
    .then(result => {
        if (result.success) {
            showToast('打招呼成功！', 'success');
            closeGreetingModal();
        } else {
            showToast(result.message, 'error');
        }
    })
    .catch(err => {
        showToast('发送失败', 'error');
        console.error(err);
    });
});

// 查看用户详情
function viewUserDetail(userId) {
    fetch(API_BASE + 'user.php?action=getUserInfo&user_id=' + userId)
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                showUserDetail(data.data);
            } else {
                showToast('获取用户信息失败', 'error');
            }
        })
        .catch(err => {
            showToast('获取用户信息失败', 'error');
            console.error(err);
        });
}

// 显示用户详情弹窗
function showUserDetail(user) {
    // 处理头像路径
    const avatarUrl = user.avatar ? '../' + user.avatar : '../img/default_avatar.png';
    
    // 获取用户兴趣
    fetch(API_BASE + 'interest.php?action=getUserInterests&user_id=' + user.id)
        .then(res => res.json())
        .then(interestData => {
            const interests = interestData.success ? interestData.data : [];
            
            const detailHtml = `
                <div class="user-detail-header">
                    <img src="${avatarUrl}" class="user-detail-avatar" alt="头像">
                    <div class="user-detail-info">
                        <h4>${escapeHtml(user.nickname || user.username)}</h4>
                        <p>${escapeHtml(user.school || '未知学校')} · ${escapeHtml(user.college || '未知学院')}</p>
                        <p>${escapeHtml(user.grade || '')} ${escapeHtml(user.major || '')}</p>
                    </div>
                </div>
                <div class="user-detail-bio">
                    <h5>个人简介</h5>
                    <p>${escapeHtml(user.bio) || '这个人很懒，什么都没有写~'}</p>
                </div>
                <div class="user-interests">
                    <h5>TA的兴趣</h5>
                    <div class="user-interests-list">
                        ${interests.length > 0 
                            ? interests.map(i => `<span class="user-interest-item">${escapeHtml(i.title)}</span>`).join('')
                            : '<p style="color:#999">暂无公开兴趣</p>'
                        }
                    </div>
                </div>
                <div style="text-align:center;margin-top:25px">
                    <button class="btn-greet" onclick="showGreetingModal(${user.id}, '${escapeHtml(user.nickname || user.username)}', '个人主页', '${avatarUrl}');closeUserModal();">
                        打招呼
                    </button>
                </div>
            `;
            
            document.getElementById('userDetail').innerHTML = detailHtml;
            document.getElementById('userModal').classList.remove('hidden');
        });
}

// 关闭用户详情弹窗
function closeUserModal() {
    document.getElementById('userModal').classList.add('hidden');
}

// 显示提示消息
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = 'toast ' + type + ' show';
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// HTML转义
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// 退出登录
function logout() {
    fetch(API_BASE + 'user.php?action=logout')
        .then(() => {
            window.location.href = '../index.html';
        })
        .catch(() => {
            window.location.href = '../index.html';
        });
}
