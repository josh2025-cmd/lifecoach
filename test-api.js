/**
 * API测试脚本 - 直接调用火山方舟API查看响应格式
 */

const API_CONFIG = {
    baseURL: 'https://ark.cn-beijing.volces.com/api/v3',
    apiKey: 'ee111c37-c820-4e24-bd2d-fb2291336b6a',
    model: 'doubao-seed-2-0-pro-260215'
};

const SYSTEM_PROMPT = `你是一位专业的人生导师(Life Coach)，你的使命是通过对话帮助用户成长。`;

async function testAPI() {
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
            {
                role: 'user',
                content: [
                    {
                        type: 'input_text',
                        text: '我总是怀疑自己能力不够。'
                    }
                ]
            }
        ]
    };

    console.log('发送请求体:', JSON.stringify(requestBody, null, 2));
    console.log('\n开始调用API...\n');

    try {
        const response = await fetch(`${API_CONFIG.baseURL}/responses`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${API_CONFIG.apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody)
        });

        console.log('响应状态:', response.status);
        console.log('响应头:', Object.fromEntries(response.headers.entries()));
        console.log('\n--- 开始接收流式数据 ---\n');

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let fullResponse = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            fullResponse += chunk;
            console.log('收到数据块:', chunk);
        }

        console.log('\n--- 完整响应 ---');
        console.log(fullResponse);

    } catch (error) {
        console.error('API调用错误:', error);
    }
}

testAPI();
