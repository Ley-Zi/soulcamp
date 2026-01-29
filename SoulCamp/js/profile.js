/**
 * SoulCamp - 个人中心JavaScript
 */

const API_BASE = '../php/';

// 页面加载
document.addEventListener('DOMContentLoaded', function() {
    loadProfile();
    loadStats();
});

// 加载个人资料
function loadProfile() {
    fetch(API_BASE + 'user.php?action=getProfile')
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                const user = data.data;
                renderProfile(user);
                
                // 显示头像
                if (user.avatar) {
                    document.getElementById('profileAvatar').src = '../' + user.avatar;
                }
                
                // 填充编辑表单
                document.getElementById('editNickname').value = user.nickname || '';
                document.getElementById('editSchool').value = user.school || '';
                document.getElementById('editCollege').value = user.college || '';
                document.getElementById('editMajor').value = user.major || '';
                document.getElementById('editGrade').value = user.grade || '';
                document.getElementById('editBio').value = user.bio || '';
            } else {
                showToast('请先登录', 'error');
                setTimeout(() => {
                    window.location.href = '../index.html';
                }, 1000);
            }
        })
        .catch(err => {
            console.error('加载资料失败:', err);
        });
}

// 上传头像
function uploadAvatar() {
    const input = document.getElementById('avatarInput');
    const file = input.files[0];
    
    if (!file) return;
    
    // 检查文件类型
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
        showToast('只支持 JPG、PNG、GIF 格式的图片', 'error');
        return;
    }
    
    // 检查文件大小（最大2MB）
    if (file.size > 2 * 1024 * 1024) {
        showToast('图片大小不能超过2MB', 'error');
        return;
    }
    
    const formData = new FormData();
    formData.append('avatar', file);
    
    fetch(API_BASE + 'user.php?action=uploadAvatar', {
        method: 'POST',
        body: formData
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            showToast('头像上传成功！', 'success');
            // 更新头像显示
            document.getElementById('profileAvatar').src = '../' + data.data.avatar;
            // 清空input
            input.value = '';
        } else {
            showToast(data.message, 'error');
        }
    })
    .catch(err => {
        showToast('上传失败', 'error');
        console.error(err);
    });
}

// 渲染个人资料
function renderProfile(user) {
    const container = document.getElementById('basicInfo');
    
    container.innerHTML = `
        <div class="info-item">
            <span class="info-label">用户名</span>
            <span class="info-value">${escapeHtml(user.username)}</span>
        </div>
        <div class="info-item">
            <span class="info-label">昵称</span>
            <span class="info-value ${!user.nickname ? 'empty' : ''}">${escapeHtml(user.nickname) || '未填写'}</span>
        </div>
        <div class="info-item">
            <span class="info-label">学校</span>
            <span class="info-value ${!user.school ? 'empty' : ''}">${escapeHtml(user.school) || '未填写'}</span>
        </div>
        <div class="info-item">
            <span class="info-label">学院</span>
            <span class="info-value ${!user.college ? 'empty' : ''}">${escapeHtml(user.college) || '未填写'}</span>
        </div>
        <div class="info-item">
            <span class="info-label">专业</span>
            <span class="info-value ${!user.major ? 'empty' : ''}">${escapeHtml(user.major) || '未填写'}</span>
        </div>
        <div class="info-item">
            <span class="info-label">年级</span>
            <span class="info-value ${!user.grade ? 'empty' : ''}">${escapeHtml(user.grade) || '未填写'}</span>
        </div>
        <div class="info-item" style="grid-column: 1 / -1;">
            <span class="info-label">个人简介</span>
            <span class="info-value ${!user.bio ? 'empty' : ''}" style="min-height: 80px;">${escapeHtml(user.bio) || '未填写'}</span>
        </div>
    `;
}

// 加载统计数据
function loadStats() {
    // 兴趣数量
    fetch(API_BASE + 'interest.php?action=getMyInterests')
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                document.getElementById('statInterests').textContent = data.data.length;
            }
        });
    
    // 打招呼数量
    fetch(API_BASE + 'interaction.php?action=getSentGreetings')
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                document.getElementById('statGreetings').textContent = data.data.length;
            }
        });
    
    // 好友数量
    fetch(API_BASE + 'interaction.php?action=getMyGreetings')
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                const accepted = data.data.filter(g => g.status === 'accepted');
                document.getElementById('statFriends').textContent = accepted.length;
            }
        });
    
    // 消息数量
    fetch(API_BASE + 'interaction.php?action=getUnreadCount')
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                document.getElementById('statMessages').textContent = data.data.total;
            }
        });
}

// 显示编辑弹窗
function editProfile() {
    document.getElementById('editModal').classList.remove('hidden');
}

// 关闭编辑弹窗
function closeModal() {
    document.getElementById('editModal').classList.add('hidden');
}

// 编辑表单提交
document.getElementById('profileForm')?.addEventListener('submit', function(e) {
    e.preventDefault();
    
    const data = {
        nickname: document.getElementById('editNickname').value.trim(),
        school: document.getElementById('editSchool').value.trim(),
        college: document.getElementById('editCollege').value.trim(),
        major: document.getElementById('editMajor').value.trim(),
        grade: document.getElementById('editGrade').value.trim(),
        bio: document.getElementById('editBio').value.trim()
    };
    
    fetch(API_BASE + 'user.php?action=updateProfile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    })
    .then(res => res.json())
    .then(result => {
        if (result.success) {
            showToast('更新成功！', 'success');
            closeModal();
            loadProfile();
        } else {
            showToast(result.message, 'error');
        }
    })
    .catch(err => {
        showToast('更新失败', 'error');
        console.error(err);
    });
});

// 显示密码弹窗
function showPasswordModal() {
    document.getElementById('passwordModal').classList.remove('hidden');
}

// 关闭密码弹窗
function closePasswordModal() {
    document.getElementById('passwordModal').classList.add('hidden');
    document.getElementById('passwordForm').reset();
}

// 密码表单提交
document.getElementById('passwordForm')?.addEventListener('submit', function(e) {
    e.preventDefault();
    
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    if (newPassword !== confirmPassword) {
        showToast('两次输入的新密码不一致', 'error');
        return;
    }
    
    if (newPassword.length < 6) {
        showToast('新密码长度至少6位', 'error');
        return;
    }
    
    // 这里需要后端支持修改密码功能
    showToast('密码修改功能需要后端支持，请联系管理员', 'error');
    closePasswordModal();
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
