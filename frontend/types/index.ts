/**
 * EduMate AI - TypeScript Type Definitions
 */

// Chat Message Types
export interface ChatMessage {
    id?: number; // Optional - only exists after saving to database
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: string;
    provider?: string;
    model_name?: string;
    file_metadata?: FileMetadata;
}

export interface FileMetadata {
    filename: string;
    extension: string;
    size_bytes: number;
    size_kb: number;
    path: string;
    extracted_text_length?: number;
}

// Chat Session Types
export interface ChatSession {
    id: number;
    session_name: string;
    mode: string;
    created_at: string;
    updated_at: string;
    message_count?: number;
}

// AI Response Types
export interface ChatResponse {
    success: boolean;
    response?: string;
    error?: string;
    metadata: ResponseMetadata;
    session_id: number;
    message_id: number;
}

export interface ResponseMetadata {
    provider: string;
    model: string;
    response_time_ms: number;
    success: boolean;
    error?: string;
}

// EduMate Mode Types
export interface EduMateMode {
    name: string;
    description: string;
}

export interface AvailableModes {
    [key: string]: EduMateMode;
}

// Configuration Types
export interface Setting {
    key: string;
    value: string;
    description?: string;
    updated_at: string;
}

export interface AIConfig {
    ai_provider: string;
    ollama: {
        model: string;
        url: string;
    };
    gemini: {
        model: string;
        api_key_configured: boolean;
    };
    groq: {
        model: string;
        api_key_configured: boolean;
    };
    auto_switch: boolean;
}

export interface AIStatus {
    providers: {
        ollama: boolean;
        gemini: boolean;
        groq: boolean;
    };
    primary_provider: string;
    auto_switch_enabled: boolean;
}

// UI Component Types
export interface ToolsSelectorProps {
    currentMode: string;
    onModeChange: (mode: string) => void;
    modes: AvailableModes;
}

export interface ChatInterfaceProps {
    sessionId: number | null;
    mode: string;
    onSessionChange?: (sessionId: number) => void;
    onRefreshSidebar?: () => void;
}

export interface FileUploadProps {
    onFileSelect: (file: File) => void;
    acceptedTypes?: string;
}

export interface SettingsPanelProps {
    isOpen: boolean;
    onClose: () => void;
    onSettingsChange?: () => void;
}

// Quiz Types
export interface QuizQuestion {
    question_number: number;
    question_text: string;
    options: { [key: string]: string }; // { "A": "answer1", "B": "answer2", ... }
    correct_answer: string; // "A", "B", "C", or "D"
    explanation: string;
    difficulty?: string; // "easy", "medium", "hard"
}

export interface Quiz {
    quiz_title: string;
    total_questions: number;
    questions: QuizQuestion[];
}

export interface QuizInterfaceProps {
    quiz: Quiz;
    onRetry?: () => void;
    onNewQuiz?: () => void; // Function to generate a new quiz with same settings
}

export interface QuizResult {
    score: number;
    totalQuestions: number;
    answers: { [questionNumber: number]: string };
    isSubmitted: boolean;
}

