<?php
/**
 * SoulCamp - 兴趣爱好相关API
 */
require_once 'config.php';

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'getMyInterests':
        getMyInterests();
        break;
    case 'getUserInterests':
        getUserInterests();
        break;
    case 'getAllInterests':
        getAllInterests();
        break;
    case 'addInterest':
        addInterest();
        break;
    case 'updateInterest':
        updateInterest();
        break;
    case 'deleteInterest':
        deleteInterest();
        break;
    case 'getInterestDetail':
        getInterestDetail();
        break;
    case 'filterByCategory':
        filterByCategory();
        break;
    default:
        jsonResponse(false, '未知操作');
}

// 获取当前用户的兴趣列表
function getMyInterests() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    $conn = getDBConnection();
    $stmt = $conn->prepare("SELECT * FROM interests WHERE user_id = ? ORDER BY created_at DESC");
    $stmt->bind_param("i", $_SESSION['user_id']);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $interests = [];
    while ($row = $result->fetch_assoc()) {
        $interests[] = $row;
    }
    
    $stmt->close();
    $conn->close();
    
    jsonResponse(true, '获取成功', $interests);
}

// 获取指定用户的兴趣列表
function getUserInterests() {
    $userId = $_GET['user_id'] ?? 0;
    
    if (!$userId) {
        jsonResponse(false, '参数错误');
    }
    
    $conn = getDBConnection();
    $stmt = $conn->prepare("SELECT * FROM interests WHERE user_id = ? AND is_public = 1 ORDER BY created_at DESC");
    $stmt->bind_param("i", $userId);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $interests = [];
    while ($row = $result->fetch_assoc()) {
        $interests[] = $row;
    }
    
    $stmt->close();
    $conn->close();
    
    jsonResponse(true, '获取成功', $interests);
}

// 获取所有公开的兴趣（交友广场用）
function getAllInterests() {
    $page = $_GET['page'] ?? 1;
    $limit = $_GET['limit'] ?? 20;
    $offset = ($page - 1) * $limit;
    $category = $_GET['category'] ?? '';
    $search = $_GET['search'] ?? '';
    
    $conn = getDBConnection();
    
    // 构建查询条件
    $where = "WHERE i.is_public = 1";
    $params = [];
    $types = "";
    
    // 类别筛选
    if (!empty($category)) {
        $where .= " AND i.category = ?";
        $params[] = $category;
        $types .= "s";
    }
    
    // 搜索功能
    if (!empty($search)) {
        $where .= " AND (i.title LIKE ? OR i.description LIKE ? OR i.tags LIKE ? OR u.nickname LIKE ? OR u.school LIKE ?)";
        $searchTerm = "%$search%";
        $params[] = $searchTerm;
        $params[] = $searchTerm;
        $params[] = $searchTerm;
        $params[] = $searchTerm;
        $params[] = $searchTerm;
        $types .= "sssss";
    }
    
    // 获取兴趣列表，包含用户信息
    $sql = "SELECT i.*, u.nickname, u.avatar, u.school, u.college 
            FROM interests i 
            JOIN users u ON i.user_id = u.id 
            $where 
            ORDER BY i.created_at DESC 
            LIMIT ? OFFSET ?";
    
    $stmt = $conn->prepare($sql);
    
    // 绑定参数
    $params[] = $limit;
    $params[] = $offset;
    $types .= "ii";
    
    if (!empty($params)) {
        $stmt->bind_param($types, ...$params);
    }
    
    $stmt->execute();
    $result = $stmt->get_result();
    
    $interests = [];
    while ($row = $result->fetch_assoc()) {
        $interests[] = $row;
    }
    
    $stmt->close();
    $conn->close();
    
    jsonResponse(true, '获取成功', $interests);
}

// 添加兴趣
function addInterest() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    $category = $data['category'] ?? '';
    $title = $data['title'] ?? '';
    $description = $data['description'] ?? '';
    $tags = $data['tags'] ?? '';
    $isPublic = $data['is_public'] ?? 1;
    
    if (empty($category) || empty($title)) {
        jsonResponse(false, '类别和标题不能为空');
    }
    
    $conn = getDBConnection();
    $stmt = $conn->prepare("INSERT INTO interests (user_id, category, title, description, tags, is_public) VALUES (?, ?, ?, ?, ?, ?)");
    $stmt->bind_param("issssi", $_SESSION['user_id'], $category, $title, $description, $tags, $isPublic);
    
    if ($stmt->execute()) {
        $interestId = $stmt->insert_id;
        $stmt->close();
        $conn->close();
        jsonResponse(true, '添加成功', ['interest_id' => $interestId]);
    } else {
        $stmt->close();
        $conn->close();
        jsonResponse(false, '添加失败：' . $stmt->error);
    }
}

// 更新兴趣
function updateInterest() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    $interestId = $data['id'] ?? 0;
    $category = $data['category'] ?? '';
    $title = $data['title'] ?? '';
    $description = $data['description'] ?? '';
    $tags = $data['tags'] ?? '';
    $isPublic = $data['is_public'] ?? 1;
    
    if (!$interestId || empty($category) || empty($title)) {
        jsonResponse(false, '参数错误');
    }
    
    $conn = getDBConnection();
    
    // 验证是否是该用户的兴趣
    $stmt = $conn->prepare("SELECT user_id FROM interests WHERE id = ?");
    $stmt->bind_param("i", $interestId);
    $stmt->execute();
    $result = $stmt->get_result();
    $interest = $result->fetch_assoc();
    $stmt->close();
    
    if (!$interest || $interest['user_id'] != $_SESSION['user_id']) {
        $conn->close();
        jsonResponse(false, '无权修改');
    }
    
    $stmt = $conn->prepare("UPDATE interests SET category = ?, title = ?, description = ?, tags = ?, is_public = ? WHERE id = ?");
    $stmt->bind_param("ssssii", $category, $title, $description, $tags, $isPublic, $interestId);
    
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

// 删除兴趣
function deleteInterest() {
    session_start();
    if (!isset($_SESSION['user_id'])) {
        jsonResponse(false, '请先登录');
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    $interestId = $data['id'] ?? 0;
    
    if (!$interestId) {
        jsonResponse(false, '参数错误');
    }
    
    $conn = getDBConnection();
    
    // 验证是否是该用户的兴趣
    $stmt = $conn->prepare("SELECT user_id FROM interests WHERE id = ?");
    $stmt->bind_param("i", $interestId);
    $stmt->execute();
    $result = $stmt->get_result();
    $interest = $result->fetch_assoc();
    $stmt->close();
    
    if (!$interest || $interest['user_id'] != $_SESSION['user_id']) {
        $conn->close();
        jsonResponse(false, '无权删除');
    }
    
    $stmt = $conn->prepare("DELETE FROM interests WHERE id = ?");
    $stmt->bind_param("i", $interestId);
    
    if ($stmt->execute()) {
        $stmt->close();
        $conn->close();
        jsonResponse(true, '删除成功');
    } else {
        $stmt->close();
        $conn->close();
        jsonResponse(false, '删除失败：' . $stmt->error);
    }
}

// 获取兴趣详情
function getInterestDetail() {
    $interestId = $_GET['id'] ?? 0;
    
    if (!$interestId) {
        jsonResponse(false, '参数错误');
    }
    
    $conn = getDBConnection();
    $stmt = $conn->prepare("SELECT i.*, u.nickname, u.avatar, u.school, u.college, u.grade 
                            FROM interests i 
                            JOIN users u ON i.user_id = u.id 
                            WHERE i.id = ? AND i.is_public = 1");
    $stmt->bind_param("i", $interestId);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($interest = $result->fetch_assoc()) {
        $stmt->close();
        $conn->close();
        jsonResponse(true, '获取成功', $interest);
    } else {
        $stmt->close();
        $conn->close();
        jsonResponse(false, '兴趣不存在或已设为私密');
    }
}

// 按类别筛选兴趣
function filterByCategory() {
    $category = $_GET['category'] ?? '';
    $page = $_GET['page'] ?? 1;
    $limit = $_GET['limit'] ?? 20;
    $offset = ($page - 1) * $limit;
    
    if (empty($category)) {
        jsonResponse(false, '类别不能为空');
    }
    
    $conn = getDBConnection();
    $stmt = $conn->prepare("SELECT i.*, u.nickname, u.avatar, u.school, u.college 
                            FROM interests i 
                            JOIN users u ON i.user_id = u.id 
                            WHERE i.category = ? AND i.is_public = 1 
                            ORDER BY i.created_at DESC 
                            LIMIT ? OFFSET ?");
    $stmt->bind_param("sii", $category, $limit, $offset);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $interests = [];
    while ($row = $result->fetch_assoc()) {
        $interests[] = $row;
    }
    
    $stmt->close();
    $conn->close();
    
    jsonResponse(true, '获取成功', $interests);
}
?>
