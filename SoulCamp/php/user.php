<?php
/**
 * SoulCamp - 用户相关API
 */
require_once 'config.php';

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'register':
        register();
        break;
    case 'login':
        login();
        break;
    case 'logout':
        logout();
        break;
    case 'getProfile':
        getProfile();
        break;
    case 'updateProfile':
        updateProfile();
        break;
    case 'getUserInfo':
        getUserInfo();
        break;
    case 'searchUsers':
        searchUsers();
        break;
    case 'uploadAvatar':
        uploadAvatar();
        break;
    default:
        jsonResponse(false, '未知操作');
}

// 用户注册
function register() {
    $data = json_decode(file_get_contents('php://input'), true);
    
    $username = $data['username'] ?? '';
    $password = $data['password'] ?? '';
    $nickname = $data['nickname'] ?? '';
    $school = $data['school'] ?? '';
    $college = $data['college'] ?? '';
    
    if (empty($username) || empty($password)) {
        jsonResponse(false, '用户名和密码不能为空');
    }
    
    $conn = getDBConnection();
    
    // 检查用户名是否已存在
    $stmt = $conn->prepare("SELECT id FROM users WHERE username = ?");
    $stmt->bind_param("s", $username);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows > 0) {
        $stmt->close();
        $conn->close();
        jsonResponse(false, '用户名已存在');
    }
    $stmt->close();
    
    // 创建新用户
    $passwordHash = md5($password);
    $stmt = $conn->prepare("INSERT INTO users (username, password, nickname, school, college) VALUES (?, ?, ?, ?, ?)");
    $stmt->bind_param("sssss", $username, $passwordHash, $nickname, $school, $college);
    
    if ($stmt->execute()) {
        $userId = $stmt->insert_id;
        $stmt->close();
        $conn->close();
        
        // 自动登录
        session_start();
        $_SESSION['user_id'] = $userId;
        
        jsonResponse(true, '注册成功', ['user_id' => $userId]);
    } else {
        $stmt->close();
        $conn->close();
        jsonResponse(false, '注册失败：' . $stmt->error);
    }
}

// 用户登录
function login() {
    $data = json_decode(file_get_contents('php://input'), true);
    
    $username = $data['username'] ?? '';
    $password = $data['password'] ?? '';
    
    if (empty($username) || empty($password)) {
        jsonResponse(false, '用户名和密码不能为空');
    }
    
    $conn = getDBConnection();
    
    $passwordHash = md5($password);
    $stmt = $conn->prepare("SELECT id, username, nickname, avatar, school, college FROM users WHERE username = ? AND password = ?");
    $stmt->bind_param("ss", $username, $passwordHash);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($user = $result->fetch_assoc()) {
        session_start();
        $_SESSION['user_id'] = $user['id'];
        $stmt->close();
        $conn->close();
        jsonResponse(true, '登录成功', $user);
    } else {
        $stmt->close();
        $conn->close();
        jsonResponse(false, '用户名或密码错误');
    }
}

// 用户登出
function logout() {
    session_start();
    session_destroy();
    jsonResponse(true, '登出成功');
}

// 获取当前用户资料
function getProfile() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    $conn = getDBConnection();
    $stmt = $conn->prepare("SELECT id, username, nickname, avatar, school, college, major, grade, bio FROM users WHERE id = ?");
    $stmt->bind_param("i", $_SESSION['user_id']);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($user = $result->fetch_assoc()) {
        $stmt->close();
        $conn->close();
        jsonResponse(true, '获取成功', $user);
    } else {
        $stmt->close();
        $conn->close();
        jsonResponse(false, '用户不存在');
    }
}

// 更新用户资料
function updateProfile() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    $nickname = $data['nickname'] ?? '';
    $school = $data['school'] ?? '';
    $college = $data['college'] ?? '';
    $major = $data['major'] ?? '';
    $grade = $data['grade'] ?? '';
    $bio = $data['bio'] ?? '';
    
    $conn = getDBConnection();
    $stmt = $conn->prepare("UPDATE users SET nickname = ?, school = ?, college = ?, major = ?, grade = ?, bio = ? WHERE id = ?");
    $stmt->bind_param("ssssssi", $nickname, $school, $college, $major, $grade, $bio, $_SESSION['user_id']);
    
    if ($stmt->execute()) {
        $stmt->close();
        $conn->close();
        jsonResponse(true, '更新成功');
    } else {
        $stmt->close();
        $conn->close();
        jsonResponse(false, '更新失败：' . $stmt->error);
    }
}

// 获取指定用户信息
function getUserInfo() {
    $userId = $_GET['user_id'] ?? 0;
    
    if (!$userId) {
        jsonResponse(false, '参数错误');
    }
    
    $conn = getDBConnection();
    $stmt = $conn->prepare("SELECT id, username, nickname, avatar, school, college, major, grade, bio FROM users WHERE id = ?");
    $stmt->bind_param("i", $userId);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($user = $result->fetch_assoc()) {
        $stmt->close();
        $conn->close();
        jsonResponse(true, '获取成功', $user);
    } else {
        $stmt->close();
        $conn->close();
        jsonResponse(false, '用户不存在');
    }
}

// 搜索用户
function searchUsers() {
    $keyword = $_GET['keyword'] ?? '';
    $school = $_GET['school'] ?? '';
    
    $conn = getDBConnection();
    
    $sql = "SELECT id, username, nickname, avatar, school, college, major, grade, bio FROM users WHERE 1=1";
    $params = [];
    $types = "";
    
    if (!empty($keyword)) {
        $sql .= " AND (nickname LIKE ? OR username LIKE ? OR bio LIKE ?)";
        $keyword = "%$keyword%";
        $params[] = $keyword;
        $params[] = $keyword;
        $params[] = $keyword;
        $types .= "sss";
    }
    
    if (!empty($school)) {
        $sql .= " AND school = ?";
        $params[] = $school;
        $types .= "s";
    }
    
    $stmt = $conn->prepare($sql);
    
    if (!empty($params)) {
        $stmt->bind_param($types, ...$params);
    }
    
    $stmt->execute();
    $result = $stmt->get_result();
    
    $users = [];
    while ($row = $result->fetch_assoc()) {
        $users[] = $row;
    }
    
    $stmt->close();
    $conn->close();
    
    jsonResponse(true, '获取成功', $users);
}

// 上传头像
function uploadAvatar() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    if (!isset($_FILES['avatar'])) {
        jsonResponse(false, '请选择要上传的图片');
    }
    
    $file = $_FILES['avatar'];
    
    // 检查错误
    if ($file['error'] !== UPLOAD_ERR_OK) {
        jsonResponse(false, '上传失败，错误代码：' . $file['error']);
    }
    
    // 检查文件类型
    $allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
    if (!in_array($file['type'], $allowedTypes)) {
        jsonResponse(false, '只支持 JPG、PNG、GIF 格式的图片');
    }
    
    // 检查文件大小（最大2MB）
    if ($file['size'] > 2 * 1024 * 1024) {
        jsonResponse(false, '图片大小不能超过2MB');
    }
    
    // 创建上传目录
    $uploadDir = '../img/avatars/';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }
    
    // 生成文件名
    $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
    $filename = 'avatar_' . $_SESSION['user_id'] . '_' . time() . '.' . $extension;
    $filepath = $uploadDir . $filename;
    
    // 移动文件
    if (move_uploaded_file($file['tmp_name'], $filepath)) {
        // 更新数据库
        $avatarUrl = 'img/avatars/' . $filename;
        
        $conn = getDBConnection();
        $stmt = $conn->prepare("UPDATE users SET avatar = ? WHERE id = ?");
        $stmt->bind_param("si", $avatarUrl, $_SESSION['user_id']);
        
        if ($stmt->execute()) {
            $stmt->close();
            $conn->close();
            jsonResponse(true, '上传成功', ['avatar' => $avatarUrl]);
        } else {
            $stmt->close();
            $conn->close();
            jsonResponse(false, '更新头像失败：' . $stmt->error);
        }
    } else {
        jsonResponse(false, '保存文件失败');
    }
}
?>
