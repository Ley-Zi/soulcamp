/**
 * SoulCamp - 主页JavaScript
 */

const API_BASE = '../php/';

// 页面加载
document.addEventListener('DOMContentLoaded', function() {
    loadUserInfo();
    loadStats();
});

// 加载用户信息
function loadUserInfo() {
    fetch(API_BASE + 'user.php?action=getProfile')
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                const user = data.data;
                document.getElementById('userNickname').textContent = user.nickname || user.username;
                document.getElementById('userSchool').textContent = user.school || '未填写学校';
                document.getElementById('userCollege').textContent = user.college || '未填写学院';
                document.getElementById('userBio').innerHTML = user.bio ? `<p>${user.bio}</p>` : '<p>还没有填写个人简介...</p>';
                
                // 显示头像
                if (user.avatar) {
                    document.getElementById('userAvatar').src = '../' + user.avatar;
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
            console.error('加载用户信息失败:', err);
        });
}

// 加载统计数据
function loadStats() {
    // 获取兴趣数量
    fetch(API_BASE + 'interest.php?action=getMyInterests')
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                document.getElementById('interestCount').textContent = data.data.length;
            }
        });
    
    // 获取未读消息数
    fetch(API_BASE + 'interaction.php?action=getUnreadCount')
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                document.getElementById('messageCount').textContent = data.data.total;
            }
        });
    
    // 获取好友数量（通过接受的打招呼）
    fetch(API_BASE + 'interaction.php?action=getMyGreetings')
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                const accepted = data.data.filter(g => g.status === 'accepted');
                document.getElementById('friendCount').textContent = accepted.length;
            }
        });
}

// 显示编辑弹窗
function editProfile() {
    document.getElementById('editModal').classList.remove('hidden');
}

// 关闭弹窗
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
            loadUserInfo();
        } else {
            showToast(result.message, 'error');
        }
    })
    .catch(err => {
        showToast('更新失败', 'error');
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
        .then(() => {
            window.location.href = '../index.html';
        })
        .catch(() => {
            window.location.href = '../index.html';
        });
}
