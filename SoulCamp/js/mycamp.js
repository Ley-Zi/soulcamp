/**
 * SoulCamp - 我的营地JavaScript
 * 管理个人兴趣爱好
 */

const API_BASE = '../php/';

let currentCategory = 'all';
let interestsData = [];
let deleteId = null;

// 页面加载
document.addEventListener('DOMContentLoaded', function() {
    loadInterests();
});

// 加载兴趣列表
function loadInterests() {
    fetch(API_BASE + 'interest.php?action=getMyInterests')
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                interestsData = data.data;
                renderInterests();
            } else {
                showToast(data.message, 'error');
            }
        })
        .catch(err => {
            console.error('加载兴趣失败:', err);
            document.getElementById('interestsContainer').innerHTML = 
                '<div class="empty-state"><div class="empty-icon">😢</div><h3>加载失败</h3><p>请检查网络连接后刷新页面</p></div>';
        });
}

// 渲染兴趣列表
function renderInterests() {
    const container = document.getElementById('interestsContainer');
    const emptyState = document.getElementById('emptyState');
    
    // 筛选
    let filtered = interestsData;
    if (currentCategory !== 'all') {
        filtered = interestsData.filter(item => item.category === currentCategory);
    }
    
    if (filtered.length === 0) {
        container.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }
    
    emptyState.classList.add('hidden');
    
    const categoryNames = {
        'music': '音乐', 'reading': '阅读', 'sport': '运动', 'photo': '摄影',
        'art': '艺术', 'game': '游戏', 'travel': '旅行', 'food': '美食', 'other': '其他'
    };
    
    const categoryColors = {
        'music': '#ff6b9d', 'reading': '#4ecdc4', 'sport': '#45b7d1', 'photo': '#96ceb4',
        'art': '#dda0dd', 'game': '#ffd93d', 'travel': '#6bcf7f', 'food': '#ff8c42', 'other': '#a8a8a8'
    };
    
    container.innerHTML = filtered.map(item => `
        <div class="interest-card ${item.is_public == 0 ? 'private' : ''}">
            <div class="card-header">
                <span class="category-badge" style="background: ${categoryColors[item.category]}">
                    ${categoryNames[item.category]}
                </span>
                <span class="card-title">${escapeHtml(item.title)}</span>
            </div>
            <div class="card-desc">${escapeHtml(item.description) || '暂无描述'}</div>
            <div class="card-tags">
                ${item.tags ? item.tags.split('，').map(tag => `<span class="tag">${escapeHtml(tag.trim())}</span>`).join('') : ''}
            </div>
            <div class="card-footer">
                <span class="card-time">${formatDate(item.created_at)}</span>
                <div class="card-actions">
                    <button class="btn-icon btn-edit-card" onclick="editInterest(${item.id})" title="编辑">✏️</button>
                    <button class="btn-icon btn-delete-card" onclick="confirmDeleteInterest(${item.id})" title="删除">🗑️</button>
                </div>
            </div>
        </div>
    `).join('');
}

// 筛选类别
function filterCategory(category) {
    currentCategory = category;
    
    // 更新导航样式
    document.querySelectorAll('#nav a').forEach(a => a.classList.remove('active'));
    event.target.classList.add('active');
    
    renderInterests();
}

// 显示添加弹窗
function showAddModal() {
    document.getElementById('modalTitle').textContent = '添加兴趣';
    document.getElementById('interestForm').reset();
    document.getElementById('interestId').value = '';
    document.getElementById('interestModal').classList.remove('hidden');
}

// 编辑兴趣
function editInterest(id) {
    const item = interestsData.find(i => i.id == id);
    if (!item) return;
    
    document.getElementById('modalTitle').textContent = '编辑兴趣';
    document.getElementById('interestId').value = item.id;
    document.getElementById('interestCategory').value = item.category;
    document.getElementById('interestTitle').value = item.title;
    document.getElementById('interestDesc').value = item.description || '';
    document.getElementById('interestTags').value = item.tags || '';
    document.getElementById('interestPublic').checked = item.is_public == 1;
    
    document.getElementById('interestModal').classList.remove('hidden');
}

// 关闭弹窗
function closeModal() {
    document.getElementById('interestModal').classList.add('hidden');
}

// 兴趣表单提交
document.getElementById('interestForm')?.addEventListener('submit', function(e) {
    e.preventDefault();
    
    const id = document.getElementById('interestId').value;
    const data = {
        category: document.getElementById('interestCategory').value,
        title: document.getElementById('interestTitle').value.trim(),
        description: document.getElementById('interestDesc').value.trim(),
        tags: document.getElementById('interestTags').value.trim(),
        is_public: document.getElementById('interestPublic').checked ? 1 : 0
    };
    
    const url = id ? API_BASE + 'interest.php?action=updateInterest' : API_BASE + 'interest.php?action=addInterest';
    if (id) data.id = id;
    
    fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    })
    .then(res => res.json())
    .then(result => {
        if (result.success) {
            showToast(id ? '更新成功！' : '添加成功！', 'success');
            closeModal();
            loadInterests();
        } else {
            showToast(result.message, 'error');
        }
    })
    .catch(err => {
        showToast('操作失败', 'error');
        console.error(err);
    });
});

// 确认删除
function confirmDeleteInterest(id) {
    deleteId = id;
    document.getElementById('deleteModal').classList.remove('hidden');
}

// 关闭删除弹窗
function closeDeleteModal() {
    document.getElementById('deleteModal').classList.add('hidden');
    deleteId = null;
}

// 确认删除
function confirmDelete() {
    if (!deleteId) return;
    
    fetch(API_BASE + 'interest.php?action=deleteInterest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteId })
    })
    .then(res => res.json())
    .then(result => {
        if (result.success) {
            showToast('删除成功！', 'success');
            closeDeleteModal();
            loadInterests();
        } else {
            showToast(result.message, 'error');
        }
    })
    .catch(err => {
        showToast('删除失败', 'error');
        console.error(err);
    });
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

// 格式化日期
function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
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
