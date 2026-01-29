<?php
/**
 * SoulCamp - 互动功能API（打招呼、留言/私信）
 */
require_once 'config.php';

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'sendGreeting':
        sendGreeting();
        break;
    case 'getMyGreetings':
        getMyGreetings();
        break;
    case 'getSentGreetings':
        getSentGreetings();
        break;
    case 'respondGreeting':
        respondGreeting();
        break;
    case 'sendMessage':
        sendMessage();
        break;
    case 'getMessages':
        getMessages();
        break;
    case 'getConversation':
        getConversation();
        break;
    case 'markAsRead':
        markAsRead();
        break;
    case 'markConversationAsRead':
        markConversationAsRead();
        break;
    case 'getUnreadCount':
        getUnreadCount();
        break;
    case 'getFriends':
        getFriends();
        break;
    case 'deleteMessage':
        deleteMessage();
        break;
    case 'deleteFriend':
        deleteFriend();
        break;
    case 'deleteGreeting':
        deleteGreeting();
        break;
    default:
        jsonResponse(false, '未知操作');
}

// 发送打招呼
function sendGreeting() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    $toUserId = $data['to_user_id'] ?? 0;
    $message = $data['message'] ?? '你好！看到你的兴趣爱好，想认识一下~';
    
    if (!$toUserId) {
        jsonResponse(false, '参数错误');
    }
    
    // 不能给自己打招呼
    if ($toUserId == $_SESSION['user_id']) {
        jsonResponse(false, '不能向自己打招呼');
    }
    
    $conn = getDBConnection();
    
    // 检查是否已经打过招呼
    $stmt = $conn->prepare("SELECT id FROM greetings WHERE from_user_id = ? AND to_user_id = ? AND status = 'pending'");
    $stmt->bind_param("ii", $_SESSION['user_id'], $toUserId);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows > 0) {
        $stmt->close();
        $conn->close();
        jsonResponse(false, '你已经向对方打过招呼了，请耐心等待回复');
    }
    $stmt->close();
    
    // 创建打招呼记录
    $stmt = $conn->prepare("INSERT INTO greetings (from_user_id, to_user_id, message) VALUES (?, ?, ?)");
    $stmt->bind_param("iis", $_SESSION['user_id'], $toUserId, $message);
    
    if ($stmt->execute()) {
        $stmt->close();
        $conn->close();
        jsonResponse(true, '打招呼成功，等待对方回复');
    } else {
        $stmt->close();
        $conn->close();
        jsonResponse(false, '打招呼失败：' . $stmt->error);
    }
}

// 获取收到的打招呼
function getMyGreetings() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    $conn = getDBConnection();
    $stmt = $conn->prepare("SELECT g.*, u.nickname, u.avatar, u.school, u.college 
                            FROM greetings g 
                            JOIN users u ON g.from_user_id = u.id 
                            WHERE g.to_user_id = ? 
                            ORDER BY g.created_at DESC");
    $stmt->bind_param("i", $_SESSION['user_id']);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $greetings = [];
    while ($row = $result->fetch_assoc()) {
        $greetings[] = $row;
    }
    
    $stmt->close();
    $conn->close();
    
    jsonResponse(true, '获取成功', $greetings);
}

// 获取发送的打招呼
function getSentGreetings() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    $conn = getDBConnection();
    $stmt = $conn->prepare("SELECT g.*, u.nickname, u.avatar, u.school, u.college 
                            FROM greetings g 
                            JOIN users u ON g.to_user_id = u.id 
                            WHERE g.from_user_id = ? 
                            ORDER BY g.created_at DESC");
    $stmt->bind_param("i", $_SESSION['user_id']);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $greetings = [];
    while ($row = $result->fetch_assoc()) {
        $greetings[] = $row;
    }
    
    $stmt->close();
    $conn->close();
    
    jsonResponse(true, '获取成功', $greetings);
}

// 回应打招呼
function respondGreeting() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    $greetingId = $data['greeting_id'] ?? 0;
    $response = $data['response'] ?? ''; // 'accepted' 或 'rejected'
    
    if (!$greetingId || !in_array($response, ['accepted', 'rejected'])) {
        jsonResponse(false, '参数错误');
    }
    
    $conn = getDBConnection();
    
    // 验证是否是发给当前用户的打招呼
    $stmt = $conn->prepare("SELECT to_user_id FROM greetings WHERE id = ?");
    $stmt->bind_param("i", $greetingId);
    $stmt->execute();
    $result = $stmt->get_result();
    $greeting = $result->fetch_assoc();
    $stmt->close();
    
    if (!$greeting || $greeting['to_user_id'] != $_SESSION['user_id']) {
        $conn->close();
        jsonResponse(false, '无权操作');
    }
    
    // 更新打招呼状态
    $stmt = $conn->prepare("UPDATE greetings SET status = ? WHERE id = ?");
    $stmt->bind_param("si", $response, $greetingId);
    
    if ($stmt->execute()) {
        // 如果接受，创建好友关系
        if ($response == 'accepted') {
            $stmt2 = $conn->prepare("SELECT from_user_id FROM greetings WHERE id = ?");
            $stmt2->bind_param("i", $greetingId);
            $stmt2->execute();
            $result2 = $stmt2->get_result();
            $greetingData = $result2->fetch_assoc();
            $stmt2->close();
            
            // 创建双向好友关系
            $stmt3 = $conn->prepare("INSERT IGNORE INTO friendships (user_id, friend_id, status) VALUES (?, ?, 'accepted'), (?, ?, 'accepted')");
            $stmt3->bind_param("iiii", $_SESSION['user_id'], $greetingData['from_user_id'], $greetingData['from_user_id'], $_SESSION['user_id']);
            $stmt3->execute();
            $stmt3->close();
        }
        
        $stmt->close();
        $conn->close();
        jsonResponse(true, $response == 'accepted' ? '已接受，你们现在是好友了' : '已拒绝');
    } else {
        $stmt->close();
        $conn->close();
        jsonResponse(false, '操作失败：' . $stmt->error);
    }
}

// 发送留言/私信
function sendMessage() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    $toUserId = $data['to_user_id'] ?? 0;
    $content = $data['content'] ?? '';
    
    if (!$toUserId || empty($content)) {
        jsonResponse(false, '参数错误');
    }
    
    $conn = getDBConnection();
    $stmt = $conn->prepare("INSERT INTO messages (from_user_id, to_user_id, content) VALUES (?, ?, ?)");
    $stmt->bind_param("iis", $_SESSION['user_id'], $toUserId, $content);
    
    if ($stmt->execute()) {
        $stmt->close();
        $conn->close();
        jsonResponse(true, '发送成功');
    } else {
        $stmt->close();
        $conn->close();
        jsonResponse(false, '发送失败：' . $stmt->error);
    }
}

// 获取消息列表（与所有人的最新消息）
function getMessages() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    $conn = getDBConnection();
    
    // 获取每个对话的最新消息
    $sql = "SELECT m.*, 
                   CASE WHEN m.from_user_id = ? THEN u2.nickname ELSE u1.nickname END as other_nickname,
                   CASE WHEN m.from_user_id = ? THEN u2.avatar ELSE u1.avatar END as other_avatar,
                   CASE WHEN m.from_user_id = ? THEN u2.id ELSE u1.id END as other_user_id
            FROM messages m
            JOIN users u1 ON m.from_user_id = u1.id
            JOIN users u2 ON m.to_user_id = u2.id
            WHERE m.id IN (
                SELECT MAX(id) FROM messages 
                WHERE from_user_id = ? OR to_user_id = ? 
                GROUP BY LEAST(from_user_id, to_user_id), GREATEST(from_user_id, to_user_id)
            )
            ORDER BY m.created_at DESC";
    
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("iiiii", $_SESSION['user_id'], $_SESSION['user_id'], $_SESSION['user_id'], $_SESSION['user_id'], $_SESSION['user_id']);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $messages = [];
    while ($row = $result->fetch_assoc()) {
        $messages[] = $row;
    }
    
    $stmt->close();
    $conn->close();
    
    jsonResponse(true, '获取成功', $messages);
}

// 获取与某用户的对话
function getConversation() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    $otherUserId = $_GET['user_id'] ?? 0;
    
    if (!$otherUserId) {
        jsonResponse(false, '参数错误');
    }
    
    $conn = getDBConnection();
    
    // 获取对话消息
    $stmt = $conn->prepare("SELECT m.*, u.nickname, u.avatar 
                            FROM messages m 
                            JOIN users u ON m.from_user_id = u.id 
                            WHERE (m.from_user_id = ? AND m.to_user_id = ?) OR (m.from_user_id = ? AND m.to_user_id = ?)
                            ORDER BY m.created_at ASC");
    $stmt->bind_param("iiii", $_SESSION['user_id'], $otherUserId, $otherUserId, $_SESSION['user_id']);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $messages = [];
    while ($row = $result->fetch_assoc()) {
        $messages[] = $row;
    }
    
    $stmt->close();
    
    // 标记对方发送的消息为已读
    $stmt2 = $conn->prepare("UPDATE messages SET is_read = 1 WHERE from_user_id = ? AND to_user_id = ? AND is_read = 0");
    $stmt2->bind_param("ii", $otherUserId, $_SESSION['user_id']);
    $stmt2->execute();
    $stmt2->close();
    
    $conn->close();
    
    jsonResponse(true, '获取成功', [
        'messages' => $messages,
        'current_user_id' => $_SESSION['user_id']
    ]);
}

// 标记消息为已读
function markAsRead() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    $messageId = $data['message_id'] ?? 0;
    
    if (!$messageId) {
        jsonResponse(false, '参数错误');
    }
    
    $conn = getDBConnection();
    $stmt = $conn->prepare("UPDATE messages SET is_read = 1 WHERE id = ? AND to_user_id = ?");
    $stmt->bind_param("ii", $messageId, $_SESSION['user_id']);
    
    if ($stmt->execute()) {
        $stmt->close();
        $conn->close();
        jsonResponse(true, '已标记为已读');
    } else {
        $stmt->close();
        $conn->close();
        jsonResponse(false, '操作失败');
    }
}

// 标记与某用户的所有消息为已读
function markConversationAsRead() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    $otherUserId = $_GET['user_id'] ?? 0;
    
    if (!$otherUserId) {
        jsonResponse(false, '参数错误');
    }
    
    $conn = getDBConnection();
    
    // 标记对方发送给当前用户的所有未读消息为已读
    $stmt = $conn->prepare("UPDATE messages SET is_read = 1 WHERE from_user_id = ? AND to_user_id = ? AND is_read = 0");
    $stmt->bind_param("ii", $otherUserId, $_SESSION['user_id']);
    
    if ($stmt->execute()) {
        $stmt->close();
        $conn->close();
        jsonResponse(true, '已标记为已读');
    } else {
        $stmt->close();
        $conn->close();
        jsonResponse(false, '操作失败');
    }
}

// 获取未读消息数量
function getUnreadCount() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    $conn = getDBConnection();
    
    // 未读消息数
    $stmt = $conn->prepare("SELECT COUNT(*) as count FROM messages WHERE to_user_id = ? AND is_read = 0");
    $stmt->bind_param("i", $_SESSION['user_id']);
    $stmt->execute();
    $result = $stmt->get_result();
    $messageCount = $result->fetch_assoc()['count'];
    $stmt->close();
    
    // 待处理的打招呼数
    $stmt2 = $conn->prepare("SELECT COUNT(*) as count FROM greetings WHERE to_user_id = ? AND status = 'pending'");
    $stmt2->bind_param("i", $_SESSION['user_id']);
    $stmt2->execute();
    $result2 = $stmt2->get_result();
    $greetingCount = $result2->fetch_assoc()['count'];
    $stmt2->close();
    
    $conn->close();
    
    jsonResponse(true, '获取成功', [
        'messages' => $messageCount,
        'greetings' => $greetingCount,
        'total' => $messageCount + $greetingCount
    ]);
}

// 获取好友列表
function getFriends() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    $conn = getDBConnection();
    
    // 获取已接受的好友关系
    $sql = "SELECT u.id, u.nickname, u.avatar, u.school, u.college, u.bio, f.created_at as friend_since
            FROM friendships f
            JOIN users u ON f.friend_id = u.id
            WHERE f.user_id = ? AND f.status = 'accepted'
            ORDER BY f.created_at DESC";
    
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $_SESSION['user_id']);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $friends = [];
    while ($row = $result->fetch_assoc()) {
        $friends[] = $row;
    }
    
    $stmt->close();
    $conn->close();
    
    jsonResponse(true, '获取成功', $friends);
}

// 删除消息
function deleteMessage() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    $messageId = $data['id'] ?? 0;
    
    if (!$messageId) {
        jsonResponse(false, '参数错误');
    }
    
    $conn = getDBConnection();
    
    // 只能删除自己发送或接收的消息
    $stmt = $conn->prepare("DELETE FROM messages WHERE id = ? AND (from_user_id = ? OR to_user_id = ?)");
    $stmt->bind_param("iii", $messageId, $_SESSION['user_id'], $_SESSION['user_id']);
    
    if ($stmt->execute()) {
        $stmt->close();
        $conn->close();
        jsonResponse(true, '删除成功');
    } else {
        $stmt->close();
        $conn->close();
        jsonResponse(false, '删除失败');
    }
}

// 删除好友
function deleteFriend() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    $friendId = $data['id'] ?? 0;
    
    if (!$friendId) {
        jsonResponse(false, '参数错误');
    }
    
    $conn = getDBConnection();
    
    // 删除双向好友关系
    $stmt = $conn->prepare("DELETE FROM friendships WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)");
    $stmt->bind_param("iiii", $_SESSION['user_id'], $friendId, $friendId, $_SESSION['user_id']);
    
    if ($stmt->execute()) {
        $stmt->close();
        $conn->close();
        jsonResponse(true, '删除成功');
    } else {
        $stmt->close();
        $conn->close();
        jsonResponse(false, '删除失败');
    }
}

// 删除打招呼
function deleteGreeting() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    $greetingId = $data['id'] ?? 0;
    
    if (!$greetingId) {
        jsonResponse(false, '参数错误');
    }
    
    $conn = getDBConnection();
    
    // 只能删除自己发送或接收的打招呼
    $stmt = $conn->prepare("DELETE FROM greetings WHERE id = ? AND (from_user_id = ? OR to_user_id = ?)");
    $stmt->bind_param("iii", $greetingId, $_SESSION['user_id'], $_SESSION['user_id']);
    
    if ($stmt->execute()) {
        $stmt->close();
        $conn->close();
        jsonResponse(true, '删除成功');
    } else {
        $stmt->close();
        $conn->close();
        jsonResponse(false, '删除失败');
    }
}
?>
