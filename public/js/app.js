/**
 * AI Life Coach 前端逻辑
 * 处理用户交互、消息发送和接收
 */

// ==================== 全局变量 ====================

// 对话历史记录
let chatHistory = [];

// 当前是否正在接收AI回复
let isReceiving = false;

// DOM元素引用
const elements = {
    welcomeSection: null,
    chatSection: null,
    chatMessages: null,
    messageInput: null,
    sendBtn: null,
    loading: null
};

// ==================== 初始化 ====================

/**
 * 页面加载完成后初始化
 */
document.addEventListener('DOMContentLoaded', function () {
    // 获取DOM元素引用
    elements.welcomeSection = document.getElementById('welcome-section');
    elements.chatSection = document.getElementById('chat-section');
    elements.chatMessages = document.getElementById('chat-messages');
    elements.messageInput = document.getElementById('message-input');
    elements.sendBtn = document.getElementById('send-btn');
    elements.loading = document.getElementById('loading');

    // 绑定事件监听器
    bindEvents();

    // 聚焦输入框
    elements.messageInput.focus();
});

/**
 * 绑定事件监听器
 */
function bindEvents() {
    // 发送按钮点击事件
    elements.sendBtn.addEventListener('click', sendMessage);

    // 输入框键盘事件
    elements.messageInput.addEventListener('keydown', function (e) {
        // Enter发送消息，Shift+Enter换行
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // 输入框自动调整高度
    elements.messageInput.addEventListener('input', autoResizeTextarea);
}

// ==================== 核心功能 ====================

/**
 * 设置输入框内容（用于快捷按钮）
 * @param {string} text - 要设置的文本
 */
function setInput(text) {
    elements.messageInput.value = text;
    autoResizeTextarea();
    elements.messageInput.focus();
}

/**
 * 自动调整文本框高度
 */
function autoResizeTextarea() {
    const textarea = elements.messageInput;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
}

/**
 * 发送消息
 */
async function sendMessage() {
    // 获取用户输入
    const message = elements.messageInput.value.trim();

    // 检查输入是否为空
    if (!message) {
        return;
    }

    // 检查是否正在接收回复
    if (isReceiving) {
        return;
    }

    // 清空输入框
    elements.messageInput.value = '';
    elements.messageInput.style.height = 'auto';

    // 切换到聊天界面
    switchToChatView();

    // 添加用户消息到界面
    addMessageToUI('user', message);

    // 保存到历史记录
    chatHistory.push({
        role: 'user',
        content: message,
        time: new Date()
    });

    // 显示加载状态
    showLoading();

    // 发送请求到服务器
    try {
        await sendToAI();
    } catch (error) {
        console.error('发送消息失败:', error);
        showError('抱歉，消息发送失败了，请稍后再试。');
    } finally {
        hideLoading();
    }
}

/**
 * 切换到聊天视图
 */
function switchToChatView() {
    elements.welcomeSection.style.display = 'none';
    elements.chatSection.classList.add('active');
}

/**
 * 添加消息到界面
 * @param {string} role - 角色 ('user' 或 'ai')
 * @param {string} content - 消息内容
 */
function addMessageToUI(role, content) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;

    // 获取当前时间
    const time = new Date().toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit'
    });

    // 根据角色设置头像和内容
    const avatarIcon = role === 'user' ? 'fa-user' : 'fa-seedling';
    const avatarLabel = role === 'user' ? '我' : 'AI导师';

    // 处理内容中的换行符
    const formattedContent = content.replace(/\n/g, '<br>');

    messageDiv.innerHTML = `
        <div class="message-avatar" title="${avatarLabel}">
            <i class="fas ${avatarIcon}"></i>
        </div>
        <div class="message-wrapper">
            <div class="message-content">${formattedContent}</div>
            <div class="message-time">${time}</div>
        </div>
    `;

    elements.chatMessages.appendChild(messageDiv);

    // 滚动到底部
    scrollToBottom();

    return messageDiv;
}

/**
 * 添加AI正在输入的指示器
 */
function addTypingIndicator() {
    const indicatorDiv = document.createElement('div');
    indicatorDiv.className = 'message ai typing';
    indicatorDiv.id = 'typing-indicator';

    indicatorDiv.innerHTML = `
        <div class="message-avatar" title="AI导师">
            <i class="fas fa-seedling"></i>
        </div>
        <div class="message-content">
            <div class="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
            </div>
        </div>
    `;

    elements.chatMessages.appendChild(indicatorDiv);
    scrollToBottom();
}

/**
 * 移除正在输入的指示器
 */
function removeTypingIndicator() {
    const indicator = document.getElementById('typing-indicator');
    if (indicator) {
        indicator.remove();
    }
}

/**
 * 滚动聊天区域到底部
 */
function scrollToBottom() {
    elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;
}

// ==================== API通信 ====================

/**
 * 发送消息到AI并处理流式响应
 */
async function sendToAI() {
    isReceiving = true;
    elements.sendBtn.disabled = true;

    // 添加正在输入指示器
    addTypingIndicator();

    try {
        // 准备请求数据
        const messages = chatHistory.map(msg => ({
            role: msg.role,
            content: msg.content
        }));

        // 发送请求
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ messages })
        });

        if (!response.ok) {
            throw new Error('API请求失败');
        }

        // 移除正在输入指示器
        removeTypingIndicator();

        // 解析JSON响应
        const data = await response.json();
        console.log('收到响应:', data);

        // 获取AI回复文本
        const aiResponse = data.message || '';

        // 创建AI消息元素
        addMessageToUI('ai', aiResponse);

        // 保存AI回复到历史记录 - 使用'assistant'角色
        chatHistory.push({
            role: 'assistant',
            content: aiResponse,
            time: new Date()
        });

    } catch (error) {
        removeTypingIndicator();
        console.error('AI响应错误:', error);
        showError('抱歉，AI暂时无法回复，请稍后再试。');
    } finally {
        isReceiving = false;
        elements.sendBtn.disabled = false;
        elements.messageInput.focus();
    }
}

// ==================== UI辅助功能 ====================

/**
 * 显示加载状态
 */
function showLoading() {
    elements.loading.classList.add('active');
}

/**
 * 隐藏加载状态
 */
function hideLoading() {
    elements.loading.classList.remove('active');
}

/**
 * 显示错误消息
 * @param {string} message - 错误信息
 */
function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'message ai error';

    errorDiv.innerHTML = `
        <div class="message-avatar" title="AI导师">
            <i class="fas fa-exclamation-triangle"></i>
        </div>
        <div class="message-wrapper">
            <div class="message-content" style="background-color: #FFF3F3; color: #D32F2F;">
                ${message}
            </div>
        </div>
    `;

    elements.chatMessages.appendChild(errorDiv);
    scrollToBottom();
}

// ==================== 导出函数供HTML调用 ====================

window.setInput = setInput;
window.sendMessage = sendMessage;
