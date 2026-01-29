-- SoulCamp (心灵营地) 数据库初始化脚本
-- 基于兴趣的大学生社交平台

CREATE DATABASE IF NOT EXISTS soulcamp DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE soulcamp;

-- 用户表
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE COMMENT '用户名',
    password VARCHAR(255) NOT NULL COMMENT '密码（MD5加密）',
    nickname VARCHAR(50) COMMENT '昵称',
    avatar VARCHAR(255) DEFAULT 'default_avatar.png' COMMENT '头像',
    school VARCHAR(100) COMMENT '学校',
    college VARCHAR(100) COMMENT '学院',
    major VARCHAR(100) COMMENT '专业',
    grade VARCHAR(20) COMMENT '年级',
    bio TEXT COMMENT '个人简介',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

-- 兴趣爱好表
CREATE TABLE IF NOT EXISTS interests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL COMMENT '用户ID',
    category ENUM('music', 'reading', 'sport', 'photo', 'art', 'game', 'travel', 'food', 'other') NOT NULL COMMENT '兴趣类别',
    title VARCHAR(100) NOT NULL COMMENT '兴趣标题',
    description TEXT COMMENT '兴趣描述',
    image VARCHAR(255) COMMENT '兴趣图片',
    tags VARCHAR(255) COMMENT '标签，逗号分隔',
    is_public TINYINT DEFAULT 1 COMMENT '是否公开：1公开 0私密',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='兴趣爱好表';

-- 打招呼记录表
CREATE TABLE IF NOT EXISTS greetings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    from_user_id INT NOT NULL COMMENT '发送者ID',
    to_user_id INT NOT NULL COMMENT '接收者ID',
    message VARCHAR(500) COMMENT '打招呼消息',
    status ENUM('pending', 'accepted', 'rejected') DEFAULT 'pending' COMMENT '状态',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (from_user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (to_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='打招呼记录表';

-- 留言/私信表（树屋）
CREATE TABLE IF NOT EXISTS messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    from_user_id INT NOT NULL COMMENT '发送者ID',
    to_user_id INT NOT NULL COMMENT '接收者ID',
    content TEXT NOT NULL COMMENT '消息内容',
    is_read TINYINT DEFAULT 0 COMMENT '是否已读：0未读 1已读',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (from_user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (to_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='留言/私信表';

-- 好友关系表
CREATE TABLE IF NOT EXISTS friendships (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL COMMENT '用户ID',
    friend_id INT NOT NULL COMMENT '好友ID',
    status ENUM('pending', 'accepted') DEFAULT 'pending' COMMENT '状态',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (friend_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_friendship (user_id, friend_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='好友关系表';

-- 插入测试数据
INSERT INTO users (username, password, nickname, school, college, major, grade, bio) VALUES
('test1', MD5('123456'), '音乐小王子', '复旦大学', '物理学院', '物理学', '大三', '热爱音乐，喜欢弹吉他唱歌，寻找志同道合的音乐伙伴'),
('test2', MD5('123456'), '阅读者', '上海交通大学', '文学院', '汉语言文学', '大二', '喜欢阅读和写作，寻找一起读书的朋友'),
('test3', MD5('123456'), '运动达人', '浙江大学', '体育学院', '运动训练', '大一', '热爱各种运动，篮球、跑步、骑行，寻找运动搭子'),
('test4', MD5('123456'), '摄影师', '中国美术学院', '设计艺术学院', '摄影', '大四', '用镜头记录生活美好，寻找摄影伙伴'),
('test5', MD5('123456'), '美食探索家', '杭州师范大学', '信息科学与技术学院', '软件工程', '大二', '喜欢探索各种美食，寻找饭搭子');

-- 插入测试兴趣数据
INSERT INTO interests (user_id, category, title, description, tags) VALUES
(1, 'music', '吉他弹唱', '喜欢弹吉他，擅长民谣歌曲，赵雷、梁博的粉丝', '吉他，民谣，赵雷，梁博'),
(1, 'music', '音乐创作', '尝试自己写歌，记录生活中的感悟', '创作，原创音乐'),
(2, 'reading', '文学阅读', '喜欢读经典文学作品，尤其是外国文学', '文学，阅读，经典'),
(2, 'reading', '诗歌鉴赏', '热爱诗歌，喜欢写诗和读诗', '诗歌，文学'),
(3, 'sport', '篮球', '校篮球队成员，每周训练三次', '篮球，运动，校队'),
(3, 'sport', '骑行', '喜欢周末骑行，探索城市周边', '骑行，户外，运动'),
(4, 'photo', '风光摄影', '喜欢拍摄自然风光，记录美好瞬间', '摄影，风光，自然'),
(4, 'photo', '人像摄影', '擅长人像摄影，寻找模特合作', '摄影，人像，艺术'),
(5, 'food', '美食探店', '喜欢探索杭州各种美食店', '美食，探店，杭州'),
(5, 'travel', '周末短途游', '喜欢周末去周边城市游玩', '旅行，周末游，探索');

-- 插入测试留言数据
INSERT INTO messages (from_user_id, to_user_id, content) VALUES
(2, 1, '你好！看到你也喜欢音乐，我也很喜欢民谣，可以认识一下吗？'),
(3, 1, '嗨！我也喜欢赵雷的歌，有机会可以一起弹唱！'),
(1, 2, '你好呀！很高兴认识你，我们可以交流一下读书心得~');
