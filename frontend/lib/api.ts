/**
 * EduMate AI - API Client Configuration
 * Axios-based API client for communicating with FastAPI backend
 */

import axios, { AxiosInstance, AxiosError } from 'axios';

// API Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

// Create axios instance
export const apiClient: AxiosInstance = axios.create({
    baseURL: API_BASE_URL,
    timeout: 120000, // 2 minutes default (AI generation can be slow)
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor
apiClient.interceptors.request.use(
    (config) => {
        // Add any auth tokens here if needed
        // config.headers.Authorization = `Bearer ${token}`;
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor
apiClient.interceptors.response.use(
    (response) => {
        return response;
    },
    (error: AxiosError) => {
        // Handle errors globally
        if (error.response) {
            // Server responded with error status
            console.error('API Error:', error.response.status, error.response.data);
        } else if (error.request) {
            // Request made but no response
            console.error('Network Error:', error.message);
        } else {
            // Something else happened
            console.error('Error:', error.message);
        }
        return Promise.reject(error);
    }
);

// API Methods
export const api = {
    // Health check
    health: async () => {
        const response = await apiClient.get('/api/health');
        return response.data;
    },

    // EduMate Tools
    tools: {
        // Send chat message
        chat: async (data: {
            message: string;
            mode: string;
            session_id?: number;
            include_history?: boolean;
        }) => {
            const response = await apiClient.post('/api/tools/chat', data);
            return response.data;
        },

        // Send chat message with STREAMING
        chatStream: async (
            data: {
                message: string;
                mode: string;
                session_id?: number;
                include_history?: boolean;
            },
            onChunk: (chunk: string) => void,
            onDone: (metadata: any) => void,
            onError: (error: string) => void
        ) => {
            try {
                const response = await fetch(`${API_BASE_URL}/api/tools/chat/stream`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(data),
                });

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const reader = response.body?.getReader();
                const decoder = new TextDecoder();

                if (!reader) {
                    throw new Error('No reader available');
                }

                while (true) {
                    const { done, value } = await reader.read();

                    if (done) break;

                    const chunk = decoder.decode(value);
                    const lines = chunk.split('\n');

                    for (const line of lines) {
                        if (line.startsWith('data: ')) {
                            const jsonStr = line.slice(6);
                            try {
                                const data = JSON.parse(jsonStr);

                                if (data.error) {
                                    onError(data.error);
                                    return;
                                }

                                if (data.content) {
                                    onChunk(data.content);
                                }

                                if (data.done) {
                                    onDone(data);
                                    return;
                                }
                            } catch (e) {
                                // Ignore parse errors for incomplete chunks
                            }
                        }
                    }
                }
            } catch (error: any) {
                onError(error.message);
            }
        },

        // Chat with file attachment
        chatWithFile: async (formData: FormData) => {
            const response = await apiClient.post('/api/tools/chat-with-file', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
                timeout: 600000, // 10 minutes for large file processing
            });
            return response.data;
        },

        // Get available modes
        getModes: async () => {
            const response = await apiClient.get('/api/tools/modes');
            return response.data;
        },

        // Get AI status
        getStatus: async () => {
            const response = await apiClient.get('/api/tools/status');
            return response.data;
        },
    },

    // Configuration
    config: {
        // Get all settings
        getSettings: async () => {
            const response = await apiClient.get('/api/config/settings');
            return response.data;
        },

        // Get specific setting
        getSetting: async (key: string) => {
            const response = await apiClient.get(`/api/config/settings/${key}`);
            return response.data;
        },

        // Update setting
        updateSetting: async (key: string, data: { key: string; value: string; description?: string }) => {
            const response = await apiClient.put(`/api/config/settings/${key}`, data);
            return response.data;
        },

        // Get AI configuration
        getAIConfig: async () => {
            const response = await apiClient.get('/api/config/ai-config');
            return response.data;
        },

        // Update AI configuration
        updateAIConfig: async (data: {
            provider?: string;
            ollama_model?: string;
            ollama_url?: string;
            gemini_api_key?: string;
            gemini_model?: string;
            groq_api_key?: string;
            groq_model?: string;
            auto_switch?: boolean;
        }) => {
            const response = await apiClient.put('/api/config/ai-config', null, {
                params: data,
            });
        },

        // Get Groq models
        getGroqModels: async () => {
            const response = await apiClient.get('/api/config/groq-models');
            return response.data;
        },

        // Get Gemini models
        getGeminiModels: async () => {
            const response = await apiClient.get('/api/config/gemini-models');
            return response.data;
        },
    },

    // Chat History
    chat: {
        // Get all sessions
        getSessions: async (limit = 50, offset = 0) => {
            const response = await apiClient.get('/api/chat/sessions', {
                params: { limit, offset },
            });
            return response.data;
        },

        // Get session detail
        getSession: async (sessionId: number) => {
            const response = await apiClient.get(`/api/chat/sessions/${sessionId}`);
            return response.data;
        },

        // Delete session
        deleteSession: async (sessionId: number) => {
            const response = await apiClient.delete(`/api/chat/sessions/${sessionId}`);
            return response.data;
        },

        // Rename session
        renameSession: async (sessionId: number, newName: string) => {
            const response = await apiClient.post(`/api/chat/sessions/${sessionId}/rename`, null, {
                params: { new_name: newName },
            });
            return response.data;
        },

        // Get message
        getMessage: async (messageId: number) => {
            const response = await apiClient.get(`/api/chat/messages/${messageId}`);
            return response.data;
        },

        // Search messages
        searchMessages: async (query: string, mode?: string, limit = 20) => {
            const response = await apiClient.get('/api/chat/search', {
                params: { query, mode, limit },
            });
            return response.data;
        },
    },
};

export default api;
