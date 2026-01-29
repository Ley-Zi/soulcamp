/**
 * SoulCamp - 留言树屋JavaScript
 * 私信消息、好友列表、打招呼管理
 */

const API_BASE = '../php/';

let currentTab = 'messages';
let currentGreetingFilter = 'received';
let currentChatUserId = null;
let currentChatUserName = '';
let currentGreetingId = null;
let chatInterval = null;

// 删除相关变量
let deleteType = ''; // 'message', 'friend', 'greeting'
let deleteId = null;

// 页面加载
document.addEventListener('DOMContentLoaded', function() {
    loadMessages();
    loadFriends();
    loadGreetings();
    checkUnreadCount();
    
    // 定时检查新消息
    setInterval(checkUnreadCount, 5000);
});

// 检查未读消息数
function checkUnreadCount() {
    fetch(API_BASE + 'interaction.php?action=getUnreadCount')
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                // 私信红点
                const msgDot = document.getElementById('msgDot');
                if (data.data.messages > 0) {
                    msgDot.classList.remove('hidden');
                } else {
                    msgDot.classList.add('hidden');
                }
                
                // 打招呼红点
                const greetingDot = document.getElementById('greetingDot');
                if (data.data.greetings > 0) {
                    greetingDot.classList.remove('hidden');
                } else {
                    greetingDot.classList.add('hidden');
                }
            }
        })
        .catch(err => console.error('检查未读消息失败:', err));
}

// 切换标签
function switchTab(tab, element) {
    currentTab = tab;
    
    // 更新标签样式
    document.querySelectorAll('.tab-nav a').forEach(a => a.classList.remove('active'));
    element.classList.add('active');
    
    // 显示对应内容
    document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
    document.getElementById(tab + 'Tab').classList.remove('hidden');
    
    // 刷新数据
    if (tab === 'messages') {
        loadMessages();
    } else if (tab === 'friends') {
        loadFriends();
    } else if (tab === 'greetings') {
        loadGreetings();
    }
}

// 加载消息列表
function loadMessages() {
    fetch(API_BASE + 'interaction.php?action=getMessages')
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                renderMessages(data.data);
            }
        })
        .catch(err => console.error('加载消息失败:', err));
}

// 渲染消息列表
function renderMessages(messages) {
    const container = document.getElementById('messageList');
    
    if (messages.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-icon">💬</div><h3>还没有消息</h3><p>去交友广场打个招呼吧！</p></div>';
        return;
    }
    
    container.innerHTML = messages.map(msg => {
        const avatarUrl = msg.other_avatar ? '../' + msg.other_avatar : '../img/default_avatar.png';
        // 红点逻辑：未读 且 是对方发送的消息（from_user_id == other_user_id）
        const showUnread = msg.is_read == 0 && msg.from_user_id == msg.other_user_id;
        return `
        <div class="message-item ${showUnread ? 'unread' : ''} ${msg.other_user_id == currentChatUserId ? 'active' : ''}">
            <img src="${avatarUrl}" class="message-avatar" alt="头像" onclick="openChatAndMarkRead(${msg.other_user_id}, '${escapeHtml(msg.other_nickname)}', '${avatarUrl}', ${msg.id})">
            <div class="message-info" onclick="openChatAndMarkRead(${msg.other_user_id}, '${escapeHtml(msg.other_nickname)}', '${avatarUrl}', ${msg.id})">
                <div class="message-header">
                    <span class="message-name">${escapeHtml(msg.other_nickname)}</span>
                    <span class="message-time">${formatTime(msg.created_at)}</span>
                </div>
                <p class="message-preview">${msg.from_user_id == msg.other_user_id ? '' : '我: '}${escapeHtml(msg.content)}</p>
            </div>
            ${showUnread ? '<span class="unread-dot"></span>' : ''}
            <button class="btn-delete-item" onclick="showDeleteModal('message', ${msg.id})" title="删除">×</button>
        </div>`;
    }).join('');
}

// 打开聊天并标记已读
function openChatAndMarkRead(userId, nickname, avatar, messageId) {
    // 标记该对话的所有未读消息为已读
    markConversationAsRead(userId);
    
    // 打开聊天
    openChat(userId, nickname, avatar);
}

// 标记与某用户的所有消息为已读
function markConversationAsRead(userId) {
    fetch(API_BASE + 'interaction.php?action=markConversationAsRead&user_id=' + userId)
        .then(() => {
            // 刷新消息列表（去掉红点）
            loadMessages();
            // 重新检查未读数
            checkUnreadCount();
        })
        .catch(err => console.error('标记已读失败:', err));
}

// 加载好友列表
function loadFriends() {
    fetch(API_BASE + 'interaction.php?action=getFriends')
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                renderFriends(data.data);
            }
        })
        .catch(err => console.error('加载好友列表失败:', err));
}

// 渲染好友列表
function renderFriends(friends) {
    const container = document.getElementById('friendList');
    
    if (friends.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-icon">👥</div><h3>还没有好友</h3><p>去交友广场认识新朋友吧！</p></div>';
        return;
    }
    
    container.innerHTML = friends.map(friend => {
        const avatarUrl = friend.avatar ? '../' + friend.avatar : '../img/default_avatar.png';
        return `
        <div class="friend-item ${friend.id == currentChatUserId ? 'active' : ''}">
            <img src="${avatarUrl}" class="friend-avatar" alt="头像">
            <div class="friend-info">
                <p class="friend-name">${escapeHtml(friend.nickname || friend.username)}</p>
                <p class="friend-school">${escapeHtml(friend.school || '未知学校')}</p>
            </div>
            <button class="friend-action" onclick="openChatAndMarkRead(${friend.id}, '${escapeHtml(friend.nickname || friend.username)}', '${avatarUrl}', null)">发消息</button>
            <button class="btn-delete-item" onclick="showDeleteModal('friend', ${friend.id}, '${escapeHtml(friend.nickname || friend.username)}')" title="删除好友">×</button>
        </div>`;
    }).join('');
}

// 打开聊天窗口
function openChat(userId, nickname, avatar) {
    currentChatUserId = userId;
    currentChatUserName = nickname;
    
    // 更新列表选中状态
    document.querySelectorAll('.message-item, .friend-item').forEach(item => item.classList.remove('active'));
    
    // 找到对应的项并添加active类
    const items = document.querySelectorAll('.message-item, .friend-item');
    items.forEach(item => {
        const onclickStr = item.getAttribute('onclick') || '';
        if (onclickStr.includes('openChat(' + userId + ',') || onclickStr.includes('openChatAndMarkRead(' + userId + ',')) {
            item.classList.add('active');
        }
    });
    
    // 加载对话
    loadConversation(userId, nickname, avatar);
    
    // 定时刷新
    if (chatInterval) clearInterval(chatInterval);
    chatInterval = setInterval(() => {
        if (currentChatUserId) {
            refreshConversation(currentChatUserId, currentChatUserName, avatar);
        }
    }, 3000);
}

// 加载对话
function loadConversation(userId, nickname, avatar, scroll = true) {
    fetch(API_BASE + 'interaction.php?action=getConversation&user_id=' + userId)
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                renderChatWindow(userId, nickname, avatar, data.data, scroll);
            }
        })
        .catch(err => console.error('加载对话失败:', err));
}

// 刷新对话（不滚动，只在有新消息时更新）
function refreshConversation(userId, nickname, avatar) {
    fetch(API_BASE + 'interaction.php?action=getConversation&user_id=' + userId)
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                // 只在消息数量变化时才更新
                if (data.data.length !== currentMessageCount) {
                    renderChatWindow(userId, nickname, avatar, data.data, false);
                }
            }
        })
        .catch(err => console.error('刷新对话失败:', err));
}

// 当前消息数量（用于判断是否有新消息）
let currentMessageCount = 0;

// 当前用户ID（用于判断消息发送者）
let currentUserId = 0;

// 渲染聊天窗口
function renderChatWindow(userId, nickname, avatar, data, scroll) {
    const chatArea = document.getElementById('chatArea');
    
    // 处理头像路径
    const avatarUrl = avatar && !avatar.startsWith('../') ? '../' + avatar : (avatar || '../img/default_avatar.png');
    
    // 获取消息列表和当前用户ID
    const messages = data.messages || data;
    if (data.current_user_id) {
        currentUserId = data.current_user_id;
    }
    
    // 生成消息HTML
    const messagesHtml = messages.map(msg => {
        const isSent = msg.from_user_id == currentUserId;
        return `
        <div class="message-bubble ${isSent ? 'sent' : 'received'}">
            <div class="bubble-content">
                ${escapeHtml(msg.content)}
                <div class="bubble-time">${formatTime(msg.created_at)}</div>
            </div>
        </div>`;
    }).join('');
    
    // 检查是否已经存在聊天窗口
    const existingWindow = chatArea.querySelector('.chat-window');
    
    if (!existingWindow) {
        // 第一次渲染，创建整个聊天窗口
        chatArea.innerHTML = `
            <div class="chat-window">
                <div class="chat-header">
                    <img src="${avatarUrl}" class="chat-header-avatar" alt="头像">
                    <div class="chat-header-info">
                        <p class="chat-header-name">${escapeHtml(nickname)}</p>
                        <p class="chat-header-school">正在聊天中...</p>
                    </div>
                </div>
                <div class="chat-messages" id="chatMessages">
                    ${messagesHtml}
                </div>
                <div class="chat-input-area">
                    <input type="text" class="chat-input" id="chatInput" placeholder="输入消息..." onkeypress="handleChatKeypress(event)">
                    <button class="btn-send" onclick="sendMessage()">发送</button>
                </div>
            </div>
        `;
    } else {
        // 只更新消息列表，不重新渲染整个窗口（保持输入框焦点）
        const chatMessages = document.getElementById('chatMessages');
        if (chatMessages) {
            chatMessages.innerHTML = messagesHtml;
        }
    }
    
    // 更新消息计数
    currentMessageCount = messages.length;
    
    // 滚动到底部
    if (scroll) {
        const chatMessages = document.getElementById('chatMessages');
        if (chatMessages) {
            chatMessages.scrollTop = chatMessages.scrollHeight;
        }
    }
}

// 聊天输入框回车发送
function handleChatKeypress(e) {
    if (e.key === 'Enter') {
        sendMessage();
    }
}

// 发送消息
function sendMessage() {
    const input = document.getElementById('chatInput');
    if (!input) return;
    
    const content = input.value.trim();
    
    if (!content || !currentChatUserId) return;
    
    fetch(API_BASE + 'interaction.php?action=sendMessage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            to_user_id: currentChatUserId,
            content: content
        })
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            input.value = '';
            // 刷新对话（滚动到底部）
            loadConversation(currentChatUserId, currentChatUserName, '', true);
            // 刷新消息列表
            loadMessages();
        } else {
            showToast(data.message, 'error');
        }
    })
    .catch(err => {
        showToast('发送失败', 'error');
        console.error(err);
    });
}

// 加载打招呼列表
function loadGreetings() {
    const action = currentGreetingFilter === 'received' ? 'getMyGreetings' : 'getSentGreetings';
    
    fetch(API_BASE + 'interaction.php?action=' + action)
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                renderGreetings(data.data);
            }
        })
        .catch(err => console.error('加载打招呼失败:', err));
}

// 渲染打招呼列表
function renderGreetings(greetings) {
    const container = document.getElementById('greetingList');
    
    if (greetings.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-icon">👋</div><h3>还没有打招呼</h3><p>去交友广场认识新朋友吧！</p></div>';
        return;
    }
    
    const isReceived = currentGreetingFilter === 'received';
    
    container.innerHTML = greetings.map(g => {
        const avatarUrl = g.avatar ? '../' + g.avatar : '../img/default_avatar.png';
        return `
        <div class="greeting-item ${g.status}">
            <div class="greeting-header">
                <img src="${avatarUrl}" class="greeting-avatar" alt="头像">
                <div class="greeting-user">
                    <p class="greeting-name">${escapeHtml(g.nickname)}</p>
                    <p class="greeting-school">${escapeHtml(g.school || '未知学校')}</p>
                </div>
                <span class="greeting-status ${g.status}">
                    ${g.status === 'pending' ? '待处理' : g.status === 'accepted' ? '已接受' : '已拒绝'}
                </span>
            </div>
            <p class="greeting-message">${escapeHtml(g.message)}</p>
            <p class="greeting-time">${formatTime(g.created_at)}</p>
            <div class="greeting-actions">
                ${isReceived && g.status === 'pending' ? `
                    <button class="btn-respond" onclick="showReplyModal(${g.id}, '${escapeHtml(g.nickname)}', '${escapeHtml(g.message)}', '${avatarUrl}')">回应</button>
                ` : ''}
                <button class="btn-delete-item" onclick="showDeleteModal('greeting', ${g.id})" title="删除">×</button>
            </div>
        </div>`;
    }).join('');
}

// 筛选打招呼
function filterGreetings(filter, element) {
    currentGreetingFilter = filter;
    
    document.querySelectorAll('.greeting-filter a').forEach(a => a.classList.remove('active'));
    element.classList.add('active');
    
    loadGreetings();
}

// 显示回复弹窗
function showReplyModal(greetingId, nickname, message, avatar) {
    currentGreetingId = greetingId;
    
    document.getElementById('greetingInfo').innerHTML = `
        <div class="greeting-info-header">
            <img src="${avatar || '../img/default_avatar.png'}" class="greeting-info-avatar" alt="头像">
            <span class="greeting-info-name">${escapeHtml(nickname)}</span>
        </div>
        <p class="greeting-info-message">${escapeHtml(message)}</p>
    `;
    
    document.getElementById('replyModal').classList.remove('hidden');
}

// 回应打招呼
function respondGreeting(response) {
    if (!currentGreetingId) return;
    
    fetch(API_BASE + 'interaction.php?action=respondGreeting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            greeting_id: currentGreetingId,
            response: response
        })
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            showToast(data.message, 'success');
            closeReplyModal();
            loadGreetings();
            loadFriends(); // 刷新好友列表
            checkUnreadCount();
        } else {
            showToast(data.message, 'error');
        }
    })
    .catch(err => {
        showToast('操作失败', 'error');
        console.error(err);
    });
}

// 关闭回复弹窗
function closeReplyModal() {
    document.getElementById('replyModal').classList.add('hidden');
    currentGreetingId = null;
}

// 显示删除确认弹窗
function showDeleteModal(type, id, name) {
    deleteType = type;
    deleteId = id;
    
    const messages = {
        'message': '确定要删除这条消息吗？此操作不可恢复。',
        'friend': `确定要删除好友 "${name}" 吗？此操作不可恢复。`,
        'greeting': '确定要删除这条打招呼吗？此操作不可恢复。'
    };
    
    document.getElementById('deleteMessage').textContent = messages[type] || '确定要删除吗？此操作不可恢复。';
    document.getElementById('deleteModal').classList.remove('hidden');
}

// 关闭删除弹窗
function closeDeleteModal() {
    document.getElementById('deleteModal').classList.add('hidden');
    deleteType = '';
    deleteId = null;
}

// 确认删除
function confirmDelete() {
    if (!deleteId || !deleteType) return;
    
    let url = '';
    let action = '';
    
    switch(deleteType) {
        case 'message':
            action = 'deleteMessage';
            break;
        case 'friend':
            action = 'deleteFriend';
            break;
        case 'greeting':
            action = 'deleteGreeting';
            break;
        default:
            showToast('未知删除类型', 'error');
            return;
    }
    
    fetch(API_BASE + 'interaction.php?action=' + action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteId })
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            showToast('删除成功', 'success');
            closeDeleteModal();
            // 刷新对应列表
            if (deleteType === 'message') {
                loadMessages();
            } else if (deleteType === 'friend') {
                loadFriends();
            } else if (deleteType === 'greeting') {
                loadGreetings();
            }
        } else {
            showToast(data.message || '删除失败', 'error');
        }
    })
    .catch(err => {
        showToast('删除失败', 'error');
        console.error(err);
    });
}

// 获取当前用户ID
function getCurrentUserId() {
    // 从页面变量获取，这里简化处理
    return 0;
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

// 格式化时间
function formatTime(dateStr) {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    
    // 小于1小时显示"X分钟前"
    if (diff < 3600000) {
        const mins = Math.floor(diff / 60000);
        return mins < 1 ? '刚刚' : mins + '分钟前';
    }
    // 小于24小时显示"X小时前"
    if (diff < 86400000) {
        return Math.floor(diff / 3600000) + '小时前';
    }
    // 否则显示日期
    return (date.getMonth() + 1) + '-' + date.getDate();
}

// 退出登录
function logout() {
    if (chatInterval) clearInterval(chatInterval);
    
    fetch(API_BASE + 'user.php?action=logout')
        .then(() => {
            window.location.href = '../index.html';
        })
        .catch(() => {
            window.location.href = '../index.html';
        });
}
