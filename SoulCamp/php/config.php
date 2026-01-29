<?php
/**
 * SoulCamp (心灵营地) - 数据库配置文件
 * 基于兴趣的大学生社交平台
 */

// 数据库配置 - 请根据你的本地环境修改
define('DB_HOST', 'localhost');
define('DB_USER', 'root');         // 修改为你的数据库用户名
define('DB_PASS', '111111');             // 修改为你的数据库密码
define('DB_NAME', 'soulcamp');

// 创建数据库连接
function getDBConnection() {
    $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
    
    if ($conn->connect_error) {
        die("数据库连接失败: " . $conn->connect_error);
    }
    
    // 设置字符集
    $conn->set_charset("utf8mb4");
    
    return $conn;
}

// 返回JSON响应
function jsonResponse($success, $message, $data = null) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'success' => $success,
        'message' => $message,
        'data' => $data
    ]);
    exit;
}

// 验证用户是否登录
function checkLogin() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    return $_SESSION['user_id'];
}

// 获取当前登录用户信息
function getCurrentUser() {
    session_start();
    if (isset($_SESSION['user_id'])) {
        $conn = getDBConnection();
        $stmt = $conn->prepare("SELECT id, username, nickname, avatar, school, college, major, grade, bio FROM users WHERE id = ?");
        $stmt->bind_param("i", $_SESSION['user_id']);
        $stmt->execute();
        $result = $stmt->get_result();
        $user = $result->fetch_assoc();
        $stmt->close();
        $conn->close();
        return $user;
    }
    return null;
}
?>
