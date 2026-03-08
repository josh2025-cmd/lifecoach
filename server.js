/**
 * AI Life Coach 后端服务器
 * 功能：处理前端请求，代理调用火山方舟DeepSeek R1 API
 */

// 加载环境变量（本地开发时使用 .env 文件）
if (process.env.NODE_ENV !== 'production') {
    require('dotenv').config();
}

const express = require('express');
const cors = require('cors');
const path = require('path');

// 创建Express应用
const app = express();
const PORT = process.env.PORT || 3000;

// 火山方舟API配置 - 从环境变量读取
const API_CONFIG = {
    baseURL: process.env.ARK_API_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3',
    apiKey: process.env.ARK_API_KEY,
    model: process.env.ARK_MODEL_ID || 'doubao-seed-2-0-pro-260215'
};

// 检查必需的API密钥
if (!API_CONFIG.apiKey) {
    console.error('错误: 缺少ARK_API_KEY环境变量');
    console.error('请在Vercel环境变量中设置ARK_API_KEY');
    process.exit(1);
}

// 启用CORS，允许前端访问
app.use(cors());

// 解析JSON请求体
app.use(express.json());

// 提供静态文件服务
app.use(express.static(path.join(__dirname, 'public')));

/**
 * 系统提示词 - 定义AI的角色为Life Coach
 */
const SYSTEM_PROMPT = `你是一位专业的人生导师(Life Coach)，你的使命是通过对话帮助用户成长。

你的特点：
1. 温暖、耐心、富有同理心
2. 善于倾听，理解用户的困惑和需求
3. 提供实用的建议，帮助用户找到方向
4. 鼓励用户积极思考，激发内在潜力
5. 用简单易懂的语言交流

交流原则：
- 先理解用户的情况，再给出建议
- 多问开放性问题，引导用户深入思考
- 提供具体可行的行动建议
- 给予积极的反馈和鼓励
- 保持专业但友好的语气

请记住：你的目标是帮助用户成为更好的自己。`;

/**
 * API路由 - 处理聊天请求
 * POST /api/chat
 */
app.post('/api/chat', async (req, res) => {
    try {
        const { messages } = req.body;

        // 调试日志：查看接收到的消息
        console.log('接收到的消息:', JSON.stringify(messages, null, 2));

        // 过滤掉content为空的消息，并转换格式
        const validMessages = messages
            .filter(msg => msg.content && msg.content.trim() !== '')
            .map(msg => ({
                role: msg.role,
                content: [
                    {
                        type: 'input_text',
                        text: msg.content
                    }
                ]
            }));

        // 构建请求体 - 根据火山方舟API文档格式，content必须是数组
        const requestBody = {
            model: API_CONFIG.model,
            input: [
                {
                    role: 'system',
                    content: [
                        {
                            type: 'input_text',
                            text: SYSTEM_PROMPT
                        }
                    ]
                },
                ...validMessages
            ]
        };

        // 调试日志：查看构建的请求体
        console.log('请求体:', JSON.stringify(requestBody, null, 2));

        // 调用火山方舟API
        const response = await fetch(`${API_CONFIG.baseURL}/responses`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${API_CONFIG.apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody),
            timeout: 60000 // 60秒超时
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.message || 'API请求失败');
        }

        // 解析JSON响应
        const responseData = await response.json();
        console.log('API响应:', JSON.stringify(responseData, null, 2));

        // 提取AI回复文本
        let aiText = '';
        if (responseData.output && Array.isArray(responseData.output)) {
            // 查找assistant角色的消息
            const assistantMessage = responseData.output.find(msg => msg.role === 'assistant');
            if (assistantMessage && assistantMessage.content) {
                // content是数组格式，提取所有文本
                if (Array.isArray(assistantMessage.content)) {
                    aiText = assistantMessage.content
                        .filter(item => item.type === 'output_text')
                        .map(item => item.text)
                        .join('');
                } else {
                    aiText = assistantMessage.content;
                }
            }
        }

        console.log('提取的AI回复:', aiText);

        // 返回给前端
        res.json({
            success: true,
            message: aiText
        });

    } catch (error) {
        console.error('API调用错误:', error);
        res.status(500).json({
            error: '服务器错误',
            message: error.message
        });
    }
});

/**
 * 健康检查路由
 * GET /api/health
 */
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

/**
 * 主页面路由
 * GET /
 */
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`🚀 AI Life Coach 服务器已启动`);
    console.log(`📍 访问地址: http://localhost:${PORT}`);
    console.log(`⏰ 启动时间: ${new Date().toLocaleString()}`);
});

module.exports = app;
