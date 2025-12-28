/**
 * EduMate AI - Enhanced Chat Interface with Streaming
 * Modern chat UI with markdown rendering and syntax highlighting
 */

'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChatInterfaceProps, ChatMessage } from '@/types';
import api from '@/lib/api';
import FileUpload from '../FileUpload';
import { Send, Paperclip, Sparkles, User, Bot, Copy, Check, FileText, BookOpen, X, ChevronDown } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus, vs } from 'react-syntax-highlighter/dist/esm/styles/prism';
import 'katex/dist/katex.min.css'; // KaTeX CSS for math rendering


// Custom components for ReactMarkdown
const MarkdownComponents = {
    code({ node, inline, className, children, ...props }: any) {
        const match = /language-(\w+)/.exec(className || '');
        const [copied, setCopied] = useState(false);

        const handleCopy = () => {
            navigator.clipboard.writeText(String(children));
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        };

        if (!inline && match) {
            // Code block with syntax highlighting
            return (
                <div className="relative group my-4">
                    <div className="flex items-center justify-between bg-gray-800 text-gray-300 px-4 py-2 rounded-t-lg text-xs font-mono">
                        <span>{match[1]}</span>
                        <button
                            onClick={handleCopy}
                            className="flex items-center gap-1 px-2 py-1 rounded hover:bg-gray-700 transition-colors"
                        >
                            {copied ? (
                                <>
                                    <Check className="w-3 h-3" />
                                    Copied!
                                </>
                            ) : (
                                <>
                                    <Copy className="w-3 h-3" />
                                    Copy
                                </>
                            )}
                        </button>
                    </div>
                    <SyntaxHighlighter
                        style={vscDarkPlus}
                        language={match[1]}
                        PreTag="div"
                        className="!mt-0 !rounded-t-none !rounded-b-lg"
                        customStyle={{
                            margin: 0,
                            borderTopLeftRadius: 0,
                            borderTopRightRadius: 0,
                            maxWidth: '100%',
                            overflowX: 'auto',
                        }}
                        {...props}
                    >
                        {String(children).replace(/\n$/, '')}
                    </SyntaxHighlighter>
                </div>
            );
        } else {
            // Inline code
            return (
                <code
                    className="bg-gray-100 text-gray-800 px-1.5 py-0.5 rounded text-sm font-mono break-all"
                    {...props}
                >
                    {children}
                </code>
            );
        }
    },
    pre({ children }: any) {
        // Just return children to avoid double wrapping
        return <>{children}</>;
    },
};

const ChatInterface: React.FC<ChatInterfaceProps> = ({ sessionId, mode, onSessionChange, onRefreshSidebar }) => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [streaming, setStreaming] = useState(false);
    const [streamingText, setStreamingText] = useState('');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isLoadingMessages, setIsLoadingMessages] = useState(false);
    const [messageError, setMessageError] = useState<string | null>(null);
    const [isAtBottom, setIsAtBottom] = useState(true);
    const [showScrollButton, setShowScrollButton] = useState(false);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const messagesContainerRef = useRef<HTMLDivElement>(null);
    const streamingTextRef = useRef<string>(''); // Keep ref for latest streaming text
    const abortControllerRef = useRef<AbortController | null>(null);

    useEffect(() => {
        if (sessionId) {
            loadSessionMessages(sessionId);
        } else {
            setMessages([]);
        }
    }, [sessionId]);

    // Smart auto-scroll - only scroll if user is at bottom
    useEffect(() => {
        if (isAtBottom && messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, streamingText, isAtBottom]);

    // Sync streaming text to ref
    useEffect(() => {
        streamingTextRef.current = streamingText;
    }, [streamingText]);

    const loadSessionMessages = async (sid: number, retryCount = 0) => {
        setIsLoadingMessages(true);
        setMessageError(null);

        try {
            const data = await api.chat.getSession(sid);
            setMessages(data.messages);
            setMessageError(null);
        } catch (error: any) {
            console.error('Failed to load messages:', error);

            // Retry logic - max 3 retries with exponential backoff
            if (retryCount < 3) {
                setTimeout(() => {
                    loadSessionMessages(sid, retryCount + 1);
                }, 1000 * (retryCount + 1));
            } else {
                setMessageError(error.message || 'Failed to load messages. Please try again.');
            }
        } finally {
            setIsLoadingMessages(false);
        }
    };

    const stopStreaming = () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
        }

        // Save whatever we have so far
        if (streamingTextRef.current) {
            const aiMessage: ChatMessage = {
                role: 'assistant',
                content: streamingTextRef.current,
                timestamp: new Date().toISOString(),
                provider: 'interrupted',
            };
            setMessages(prev => [...prev, aiMessage]);
        }

        setStreaming(false);
        setLoading(false);
        setStreamingText('');
        streamingTextRef.current = '';
    };

    const handleSend = async () => {
        if (!input.trim() && !selectedFile) return;

        const userMessage = input.trim();
        setInput('');
        setLoading(true);
        setStreaming(true);
        setStreamingText('');
        streamingTextRef.current = '';

        // Add user message immediately
        const newUserMessage: ChatMessage = {
            role: 'user',
            content: userMessage,
            timestamp: new Date().toISOString(),
        };
        setMessages(prev => [...prev, newUserMessage]);

        // Create abort controller
        abortControllerRef.current = new AbortController();

        try {
            if (selectedFile) {
                // File upload - use backend endpoint (handles both Vision and Docs)
                const formData = new FormData();
                formData.append('message', userMessage || 'Process this file');
                formData.append('mode', mode);
                formData.append('file', selectedFile);
                if (sessionId) formData.append('session_id', sessionId.toString());

                const response = await api.tools.chatWithFile(formData);
                setSelectedFile(null);

                if (response.success) {
                    if (!sessionId && response.session_id) {
                        onSessionChange?.(response.session_id);
                        onRefreshSidebar?.(); // Only refresh for NEW sessions
                    }
                    if (response.session_id) {
                        await loadSessionMessages(response.session_id);
                    }
                } else {
                    alert('Error: ' + (response.error || 'AI request failed'));
                }
                setStreaming(false);
            } else {
                // Regular chat - use STREAMING endpoint
                await api.tools.chatStream(
                    {
                        message: userMessage,
                        mode,
                        session_id: sessionId || undefined,
                        include_history: true,
                    },
                    // onChunk callback
                    (chunk: string) => {
                        setStreamingText(prev => {
                            const newText = prev + chunk;
                            streamingTextRef.current = newText; // Keep ref updated
                            return newText;
                        });
                    },
                    // onDone callback
                    (metadata: any) => {
                        setStreaming(false);
                        setLoading(false);

                        // Use ref to get the latest accumulated text
                        const finalText = streamingTextRef.current;

                        if (finalText) {
                            // Add AI message to messages
                            const aiMessage: ChatMessage = {
                                role: 'assistant',
                                content: finalText,
                                timestamp: new Date().toISOString(),
                                provider: metadata.provider,
                            };
                            setMessages(prev => [...prev, aiMessage]);
                        }

                        // Clear streaming state
                        setStreamingText('');
                        streamingTextRef.current = '';
                        abortControllerRef.current = null;

                        // Update session ID if new
                        if (!sessionId && metadata.session_id) {
                            onSessionChange?.(metadata.session_id);
                            onRefreshSidebar?.(); // Only refresh for NEW sessions
                        }
                    },
                    // onError callback
                    (error: string) => {
                        setStreaming(false);
                        setLoading(false);
                        alert('Error: ' + error);
                        setStreamingText('');
                        streamingTextRef.current = '';
                        abortControllerRef.current = null;
                    }
                );
            }
        } catch (error: any) {
            console.error('Send error:', error);
            setStreaming(false);

            let errorMessage = 'Failed to send message';
            if (error.code === 'ECONNABORTED') {
                errorMessage = 'Request timed out. Please try again.';
            } else if (error.response) {
                errorMessage = `Server error: ${error.response.data?.detail || error.response.statusText}`;
            } else if (error.message) {
                errorMessage = error.message;
            }

            alert(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const element = e.currentTarget;
        const threshold = 100; // pixels from bottom
        const isNearBottom = element.scrollHeight - element.scrollTop - element.clientHeight < threshold;

        setIsAtBottom(isNearBottom);
        setShowScrollButton(!isNearBottom);
    };

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        setIsAtBottom(true);
        setShowScrollButton(false);
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleFileSelect = (file: File) => {
        setSelectedFile(file);
    };



    const handleRemoveFile = () => {
        setSelectedFile(null);
    };

    const cleanDisplayContent = (content: string) => {
        if (!content) return '';
        // Remove [Attached Image: ...] tags and Extracted Content blocks
        return content
            .replace(/\[Attached (Image|File):.*?\]/g, '')
            .replace(/\[\[EXTRACTED_CONTENT_START\]\][\s\S]*?\[\[EXTRACTED_CONTENT_END\]\]/g, '')
            .replace(/\n\s*\n/g, '\n')
            .trim();
    };

    return (
        <div className="flex flex-col h-full bg-gradient-to-b from-gray-50 to-white relative">
            {/* Messages */}
            <div
                ref={messagesContainerRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto px-4 py-6 pb-48 scroll-smooth"
            >
                {/* Loading State */}
                {isLoadingMessages && (
                    <div className="max-w-3xl mx-auto space-y-4 animate-pulse">
                        <div className="flex gap-4">
                            <div className="w-8 h-8 bg-gray-200 rounded-lg"></div>
                            <div className="flex-1 h-20 bg-gray-100 rounded-2xl"></div>
                        </div>
                        <div className="flex gap-4 justify-end">
                            <div className="w-64 h-12 bg-gray-100 rounded-2xl"></div>
                            <div className="w-8 h-8 bg-gray-200 rounded-lg"></div>
                        </div>
                    </div>
                )}

                {/* Error State */}
                {messageError && !isLoadingMessages && (
                    <div className="max-w-3xl mx-auto">
                        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
                            <p className="text-sm text-red-700 mb-3">{messageError}</p>
                            <button
                                onClick={() => sessionId && loadSessionMessages(sessionId)}
                                className="px-4 py-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg text-sm font-medium transition-colors"
                            >
                                Retry
                            </button>
                        </div>
                    </div>
                )}

                {messages.length === 0 && !streaming && !isLoadingMessages && !messageError ? (
                    <div className="flex flex-col items-center justify-center min-h-[80%] max-w-3xl mx-auto text-center px-6">
                        <div className="mb-8 animate-fade-in-up">
                            <h1 className="text-4xl font-bold text-gray-900 mb-4 tracking-tight">
                                Hello, Student.
                            </h1>
                            <h2 className="text-2xl text-gray-400 font-medium tracking-tight">
                                How can I help you learn today?
                            </h2>
                        </div>

                        {/* Quick Suggestions Cards */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                            {[
                                { icon: <FileText size={20} />, title: 'Generate Quiz', desc: 'Practice test questions', cmd: 'Quiz me on...' },
                                { icon: <BookOpen size={20} />, title: 'Summarize', desc: 'Condense long texts', cmd: 'Summarize this...' },
                                { icon: <Sparkles size={20} />, title: 'Explain', desc: 'Clarify complex topics', cmd: 'Explain...' }
                            ].map((item, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => setInput(item.cmd)}
                                    className="flex flex-col items-start p-5 bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md hover:border-gray-200 transition-all group text-left"
                                >
                                    <div className="p-2.5 bg-gray-50 rounded-xl mb-3 group-hover:bg-gray-100 transition-colors text-gray-700">
                                        {item.icon}
                                    </div>
                                    <h3 className="font-semibold text-gray-900 text-sm mb-1">{item.title}</h3>
                                    <p className="text-xs text-gray-500">{item.desc}</p>
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                    !isLoadingMessages && !messageError && messages.length > 0 && (
                        <div className="max-w-5xl mx-auto space-y-6 px-4">
                            {messages.map((msg, idx) => (
                                <div
                                    key={idx}
                                    className={`flex gap-4 animate-fadeInUp ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                                >
                                    {msg.role === 'assistant' && (
                                        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center shadow-md mt-1">
                                            <Bot className="w-5 h-5 text-white" />
                                        </div>
                                    )}

                                    <div className={`max-w-[75%] ${msg.role === 'user' ? '' : ''}`}>
                                        <div className={`
                                        px-5 py-3.5 rounded-2xl shadow-sm text-[15px] leading-relaxed
                                        ${msg.role === 'user'
                                                ? 'rounded-tr-sm bg-gradient-to-br from-lime-500 to-green-500 text-white shadow-md hover:shadow-lg transition-shadow'
                                                : 'rounded-tl-sm bg-white border border-gray-100 shadow-sm hover:shadow-md transition-shadow'
                                            }
                                    `}>
                                            {msg.role === 'assistant' ? (
                                                <div className="prose prose-sm max-w-none prose-neutral">
                                                    <ReactMarkdown
                                                        remarkPlugins={[remarkGfm, remarkMath]}
                                                        rehypePlugins={[rehypeKatex]}
                                                        components={MarkdownComponents}
                                                    >
                                                        {msg.content}
                                                    </ReactMarkdown>
                                                </div>
                                            ) : (
                                                <div className="whitespace-pre-wrap">{cleanDisplayContent(msg.content)}</div>
                                            )}

                                            {msg.file_metadata && (
                                                <div className="mt-3 p-2 bg-white/50 rounded-lg flex items-center gap-2 text-xs border border-black/5">
                                                    <Paperclip className="w-3 h-3 opacity-50" />
                                                    <span className="font-medium opacity-70">{msg.file_metadata.filename}</span>
                                                </div>
                                            )}
                                        </div>

                                        {msg.role === 'assistant' && msg.provider && (
                                            <div className="absolute -bottom-5 left-0 text-[10px] text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity uppercase tracking-wider font-medium pl-1">
                                                {msg.provider}
                                            </div>
                                        )}
                                    </div>

                                    {msg.role === 'user' && (
                                        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gray-200 flex items-center justify-center shadow-sm mt-1">
                                            <User className="w-5 h-5 text-gray-600" />
                                        </div>
                                    )}
                                </div>
                            ))}

                            {/* Streaming message */}
                            {streaming && (
                                <div className="flex gap-4 animate-fadeInUp">
                                    <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center shadow-md mt-1">
                                        <Bot className="w-5 h-5 text-white animate-pulse" />
                                    </div>
                                    <div className="max-w-[85%]">
                                        <div className="px-5 py-3.5 rounded-2xl rounded-tl-sm bg-white border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                                            {streamingText ? (
                                                <div className="prose prose-sm max-w-none prose-neutral">
                                                    <ReactMarkdown
                                                        remarkPlugins={[remarkGfm, remarkMath]}
                                                        rehypePlugins={[rehypeKatex]}
                                                        components={MarkdownComponents}
                                                    >
                                                        {streamingText}
                                                    </ReactMarkdown>
                                                    <span className="inline-block w-1.5 h-3.5 bg-black ml-0.5 animate-pulse align-middle" />
                                                </div>
                                            ) : (
                                                <div className="flex gap-1 h-5 items-center">
                                                    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
                                                    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                                                    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}
                            <div ref={messagesEndRef} className="h-4" />
                        </div>
                    )
                )}
            </div>

            {/* Floating Scroll to Bottom Button */}
            {showScrollButton && (
                <button
                    onClick={scrollToBottom}
                    className="fixed bottom-32 right-8 p-3 bg-gradient-to-br from-lime-500 to-green-500 text-white rounded-full shadow-lg hover:shadow-xl hover:scale-110 transition-all z-10 animate-fadeInUp"
                    aria-label="Scroll to bottom"
                >
                    <ChevronDown className="w-5 h-5" />
                </button>
            )}

            {/* Floating Input Area */}
            <div className="fixed bottom-0 left-0 right-0 z-20 md:left-64">
                <div className="px-4 py-4 max-w-4xl mx-auto w-full">
                    {/* Glass Input Box */}
                    <div className="relative bg-white/30 backdrop-blur-2xl rounded-2xl shadow-2xl border-2 border-lime/70 transition-all duration-300 focus-within:bg-white/40 focus-within:ring-2 focus-within:ring-lime-400/50 focus-within:border-lime-300/60">
                        {selectedFile && (
                            <div className="px-4 pt-3 flex items-center gap-2">
                                <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-lg border border-gray-200 text-xs font-medium text-gray-700">
                                    <Paperclip size={12} />
                                    <span className="max-w-[150px] truncate">{selectedFile.name}</span>
                                    <button onClick={handleRemoveFile} className="ml-1 hover:text-red-500 transition-colors">×</button>
                                </div>
                            </div>
                        )}



                        <div className="flex items-center gap-3 p-4">
                            <label className="flex-shrink-0 cursor-pointer p-2 hover:bg-gray-100/50 rounded-lg transition-colors text-gray-500 hover:text-gray-700">
                                <Paperclip size={20} />
                                <input
                                    type="file"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) handleFileSelect(file);
                                    }}
                                    className="hidden"
                                    accept=".txt,.pdf,.doc,.docx,.jpg,.jpeg,.png"
                                />
                            </label>

                            <textarea
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={handleKeyPress}
                                placeholder="Ask anything..."
                                disabled={loading || streaming}
                                className="flex-1 resize-none bg-transparent border-none outline-none text-[15px] placeholder:text-gray-400 max-h-32 disabled:opacity-50 py-2"
                                rows={1}
                                style={{
                                    minHeight: '28px',
                                    height: 'auto',
                                }}
                                onInput={(e) => {
                                    const target = e.target as HTMLTextAreaElement;
                                    target.style.height = 'auto';
                                    target.style.height = Math.min(target.scrollHeight, 128) + 'px';
                                }}
                            />

                            {(input.trim() || selectedFile) && !streaming && (
                                <button
                                    onClick={handleSend}
                                    disabled={loading}
                                    className="flex-shrink-0 p-2.5 bg-gradient-to-br from-lime-500 to-green-500 text-white rounded-xl hover:from-lime-600 hover:to-green-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl hover:scale-105"
                                >
                                    {loading ? (
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    ) : (
                                        <Send size={20} />
                                    )}
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Footer Disclaimer - Outside glass box */}
                    <div className="text-center pt-2 pb-1 text-xs text-gray-400">
                        AI can make mistakes. Verify important information.
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ChatInterface;
