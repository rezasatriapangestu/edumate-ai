/**
 * EduMate AI - Summarizer View (Production-Ready)
 * Professional text summarization with history
 */

'use client';

import React, { useState, useEffect } from 'react';
import { BookOpen, Copy, RotateCcw, ArrowLeft, History, Sparkles, RotateCw, FileText, Zap, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '@/lib/api';
import { toast } from '@/lib/notifications';
import FileUpload from '../FileUpload';
import SessionCard from '../SessionCard';
import HistoryDrawer from '../HistoryDrawer';
import MarkdownRenderer from '../MarkdownRenderer';

interface SummarizerViewProps {
    sessionId: number | null;
    onSessionChange?: (sessionId: number) => void;
    onRefreshSidebar?: () => void;
}

const SummarizerView: React.FC<SummarizerViewProps> = ({
    sessionId,
    onSessionChange,
    onRefreshSidebar
}) => {
    const [viewMode, setViewMode] = useState<'create' | 'history'>('create');
    const [selectedHistoryIndex, setSelectedHistoryIndex] = useState(0);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);

    const [inputText, setInputText] = useState('');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [length, setLength] = useState('medium');
    const [format, setFormat] = useState('bullets');
    const [loading, setLoading] = useState(false);
    const [summary, setSummary] = useState('');
    const [originalText, setOriginalText] = useState('');

    const [sessionHistory, setSessionHistory] = useState<any[]>([]);
    const [historicalSummaries, setHistoricalSummaries] = useState<any[]>([]);

    // Loading and error states
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);
    const [historyError, setHistoryError] = useState<string | null>(null);

    // Vision Integration: File handling is direct now

    useEffect(() => {
        if (sessionId) {
            loadSessionHistory(sessionId);
            setIsHistoryOpen(true); // Auto-open drawer when session is selected
        } else {
            setSessionHistory([]);
            setHistoricalSummaries([]);
        }
    }, [sessionId]);

    const loadSessionHistory = async (sid: number, retryCount = 0) => {
        setIsLoadingHistory(true);
        setHistoryError(null);

        try {
            const data = await api.chat.getSession(sid);
            setSessionHistory(data.messages || []);

            const summaries = data.messages.reduce((acc: any[], msg: any, idx: number) => {
                if (msg.role === 'assistant' && idx > 0) {
                    // Clean the original text by removing the prompt prefix
                    let originalContent = data.messages[idx - 1].content;
                    // Summarizer prompt format: "Summarize the following text. Length: X. Format: Y.\n\nText to summarize:\n"
                    const promptRegex = /^Summarize the following text\. Length: .*\. Format: .*\.\n\nText to summarize:\n/;
                    originalContent = originalContent.replace(promptRegex, '');

                    acc.push({
                        original: originalContent,
                        summary: msg.content,
                        timestamp: msg.timestamp
                    });
                }
                return acc;
            }, []);

            setHistoricalSummaries(summaries);
            setHistoryError(null);
        } catch (error: any) {
            console.error('Failed to load history:', error);

            // Retry logic - max 3 retries with exponential backoff
            if (retryCount < 3) {
                setTimeout(() => {
                    loadSessionHistory(sid, retryCount + 1);
                }, 1000 * (retryCount + 1));
            } else {
                setHistoryError(error.message || 'Failed to load history. Please try again.');
            }
        } finally {
            setIsLoadingHistory(false);
        }
    };

    const handleGenerate = async () => {
        // Use input text
        const textToSummarize = inputText;

        if (!textToSummarize.trim() && !selectedFile) {
            toast.warning('Please enter text or upload a file');
            return;
        }

        setLoading(true);
        try {
            let response;
            const instructions = `Summarize the following text. Length: ${length}. Format: ${format}.`;

            if (selectedFile) {
                const formData = new FormData();
                formData.append('message', instructions);
                formData.append('mode', 'summarizer');
                formData.append('file', selectedFile);
                if (sessionId) formData.append('session_id', sessionId.toString());

                response = await api.tools.chatWithFile(formData);
            } else {
                response = await api.tools.chat({
                    message: `${instructions}\n\nText to summarize:\n${textToSummarize}`,
                    mode: 'summarizer',
                    session_id: sessionId || undefined,
                    include_history: true
                });
            }

            if (response.success) {
                if (!sessionId && response.session_id) {
                    onSessionChange?.(response.session_id);
                    onRefreshSidebar?.();
                }

                setSummary(response.response || '');
                setOriginalText(textToSummarize);
                await loadSessionHistory(response.session_id || sessionId!);
            } else {
                toast.error('Failed to generate summary');
            }
        } catch (error: any) {
            console.error('Summarize error:', error);
            toast.error(error.message || 'Failed to generate summary');
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        setSummary('');
        setOriginalText('');
        setInputText('');
        setSelectedFile(null);
        setViewMode('create');
    };

    const handleViewHistory = (index: number) => {
        setSelectedHistoryIndex(index);
        setSummary(historicalSummaries[index].summary);
        setOriginalText(historicalSummaries[index].original);
        setViewMode('history');
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(summary);
        toast.success('Summary copied to clipboard');
    };

    const handleFileSelect = (file: File) => {
        setSelectedFile(file);
    };

    const handleRemoveFile = () => {
        setSelectedFile(null);
    };



    // Results view (Unified Hero Layout)
    if (summary) {
        return (
            <div className="max-w-6xl mx-auto py-12 px-6">
                <div className="mb-8 flex items-center justify-between animate-fade-in-up">
                    {viewMode === 'history' ? (
                        /* History Navigation Header */
                        <>
                            <div className="flex items-center gap-4">
                                <button
                                    onClick={handleReset}
                                    className="p-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-xl transition-all shadow-sm group"
                                    title="Back to Create"
                                >
                                    <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
                                </button>
                                <div>
                                    <h1 className="text-2xl font-bold text-gray-900 tracking-tight flex items-center gap-2">
                                        <History size={24} className="text-gray-400" />
                                        Historical Summary
                                    </h1>
                                    <p className="text-sm text-gray-500">
                                        Viewing {selectedHistoryIndex + 1} of {historicalSummaries.length}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => handleViewHistory(selectedHistoryIndex - 1)}
                                    disabled={selectedHistoryIndex <= 0}
                                    className="p-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                                >
                                    <ChevronLeft size={20} />
                                </button>
                                <button
                                    onClick={() => handleViewHistory(selectedHistoryIndex + 1)}
                                    disabled={selectedHistoryIndex >= historicalSummaries.length - 1}
                                    className="p-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                                >
                                    <ChevronRight size={20} />
                                </button>
                            </div>
                        </>
                    ) : (
                        /* New Generation Header */
                        <>
                            <div className="flex items-center gap-4">
                                <button
                                    onClick={handleReset}
                                    className="p-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-xl transition-all shadow-sm group"
                                    title="Back to Create"
                                >
                                    <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
                                </button>
                                <div>
                                    <h1 className="text-3xl font-bold text-gray-900 mb-1 tracking-tight">Summary Ready</h1>
                                    <p className="text-gray-500 text-sm">
                                        Condensed from <span className="font-semibold text-gray-900">{originalText.length}</span> to <span className="font-semibold text-emerald-600">{summary.length}</span> characters.
                                    </p>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                    {/* Original Text (Source) */}
                    <div className="flex flex-col h-full">
                        <div className="mb-3 flex items-center gap-2">
                            <div className="p-1.5 bg-gray-100 rounded-md text-gray-500">
                                <BookOpen size={14} />
                            </div>
                            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Source Content</h3>
                        </div>
                        <div className="bg-gray-50 rounded-2xl border border-gray-200 p-6 shadow-inset flex-1">
                            <div className="prose prose-sm max-w-none text-gray-600 leading-relaxed max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar font-medium">
                                {originalText}
                            </div>
                        </div>
                    </div>

                    {/* Summary Result (Premium Card) */}
                    <div className="flex flex-col h-full">
                        <div className="mb-3 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="p-1.5 bg-emerald-100 rounded-md text-emerald-600">
                                    <Sparkles size={14} />
                                </div>
                                <h3 className="text-xs font-bold text-emerald-700 uppercase tracking-wider">AI Summary</h3>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={handleCopy}
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 text-xs font-medium rounded-lg transition-colors shadow-sm"
                                >
                                    <Copy size={13} />
                                    <span>Copy</span>
                                </button>
                                <button
                                    onClick={() => handleGenerate()}
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 text-xs font-medium rounded-lg transition-colors shadow-sm"
                                >
                                    <RotateCw size={13} />
                                    <span>Regenerate</span>
                                </button>
                            </div>
                        </div>
                        <div className="bg-white rounded-2xl border border-emerald-100 p-8 shadow-xl shadow-emerald-900/5 relative group ring-1 ring-emerald-500/10 flex-1 overflow-hidden">
                            {/* Decorative element */}
                            <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                                <BookOpen size={80} />
                            </div>

                            <div className="relative z-10 w-full">
                                <MarkdownRenderer content={summary} className="prose-lg text-gray-800 leading-relaxed" />
                            </div>

                            {/* Loading Overlay */}
                            {loading && (
                                <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-20 flex items-center justify-center">
                                    <div className="flex flex-col items-center gap-3 animate-fade-in-up">
                                        <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                                        <span className="text-sm font-bold text-emerald-700">Summarizing...</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Creation form (Hero Layout)
    return (
        <div className="max-w-4xl mx-auto py-6 px-6 relative">
            {/* Top Action Bar */}
            {historicalSummaries.length > 0 && (
                <div className="absolute top-6 right-6 z-20 animate-fade-in-up">
                    <button
                        onClick={() => setIsHistoryOpen(true)}
                        className="group flex items-center gap-3 px-5 py-3 bg-white border-2 border-gray-100 text-gray-700 rounded-2xl shadow-sm hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-500/10 transition-all duration-300 transform hover:-translate-y-0.5"
                    >
                        <div className="p-2 bg-emerald-50 rounded-xl group-hover:bg-emerald-100 transition-colors">
                            <History size={20} className="text-emerald-600" />
                        </div>
                        <div className="flex flex-col items-start">
                            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider leading-none mb-1">History</span>
                            <span className="text-sm font-bold text-gray-900 leading-none">{historicalSummaries.length} Summaries</span>
                        </div>
                    </button>
                </div>
            )}

            <div className="flex flex-col items-center justify-center mb-8 pt-4 animate-fade-in-up">
                <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center mb-4 text-emerald-600 shadow-sm rotate-3 transform hover:rotate-6 transition-transform">
                    <BookOpen size={24} />
                </div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2 tracking-tight text-center">
                    Summarize Anything.
                </h1>
                <p className="text-base text-gray-500 max-w-xl mx-auto text-center">
                    Paste text or upload a document to get instant, concise summaries.
                </p>
            </div>

            <div className="bg-white/40 backdrop-blur-xl rounded-3xl border-2 border-white/50 shadow-2xl shadow-lime-500/10 overflow-hidden animate-fade-in-up transition-shadow hover:shadow-lime-500/20" style={{ animationDelay: '0.1s' }}>
                <div className="p-1">
                    <textarea
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder="Paste your article, essay, or notes here..."
                        disabled={loading || !!selectedFile}
                        rows={8}
                        className="w-full px-6 py-6 bg-transparent border-none focus:ring-0 text-lg placeholder-gray-400 resize-none text-gray-800"
                    />
                </div>

                {/* Controls Area (Glass secondary pane) */}
                <div className="bg-white/60 backdrop-blur-md border-t border-white/50 px-6 py-4">
                    <div className="flex flex-col gap-4">
                        <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-2">
                                <FileUpload onFileSelect={handleFileSelect} />
                                {selectedFile && (
                                    <div className="flex items-center gap-2 text-sm text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100">
                                        <FileText size={14} />
                                        <span className="truncate max-w-[150px]">{selectedFile.name}</span>
                                        <button onClick={handleRemoveFile} className="hover:text-emerald-900 ml-1">×</button>
                                    </div>
                                )}
                            </div>
                            <div className="text-xs text-gray-400 font-medium tracking-wide">
                                {inputText.length} CHARACTERS
                            </div>
                        </div>



                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                            {/* Length Selector */}
                            <div className="bg-white rounded-xl px-4 py-2 border border-gray-200 flex items-center justify-between group hover:border-emerald-400 hover:ring-2 hover:ring-emerald-500/10 transition-all shadow-sm">
                                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Length</span>
                                <select
                                    value={length}
                                    onChange={(e) => setLength(e.target.value)}
                                    className="bg-transparent border-none text-sm font-bold text-gray-800 focus:ring-0 cursor-pointer text-right min-w-[140px]"
                                >
                                    <option value="short">Short (1-2 sentences)</option>
                                    <option value="medium">Medium (1 paragraph)</option>
                                    <option value="long">Long (Detailed)</option>
                                </select>
                            </div>

                            {/* Format Selector */}
                            <div className="bg-white rounded-xl px-4 py-2 border border-gray-200 flex items-center justify-between group hover:border-emerald-400 hover:ring-2 hover:ring-emerald-500/10 transition-all shadow-sm">
                                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Format</span>
                                <select
                                    value={format}
                                    onChange={(e) => setFormat(e.target.value)}
                                    className="bg-transparent border-none text-sm font-bold text-gray-800 focus:ring-0 cursor-pointer text-right min-w-[140px]"
                                >
                                    <option value="paragraph">Standard Paragraph</option>
                                    <option value="bullets">Bullet Points</option>
                                    <option value="keypoints">Key Takeaways</option>
                                </select>
                            </div>
                        </div>

                        <button
                            onClick={handleGenerate}
                            disabled={loading || (!inputText.trim() && !selectedFile)}
                            className="w-full mt-2 py-4 bg-gradient-to-br from-lime-500 to-emerald-600 hover:from-lime-400 hover:to-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/40 transform hover:-translate-y-0.5 active:scale-[0.99] flex items-center justify-center gap-2"
                        >
                            {loading ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    <span>Reading & Summarizing...</span>
                                </>
                            ) : (
                                <>
                                    <Zap size={18} className="text-yellow-300 fill-current" />
                                    <span>Generate Summary</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* History Drawer */}
            <HistoryDrawer
                isOpen={isHistoryOpen}
                onClose={() => setIsHistoryOpen(false)}
                title="Recent Summaries"
                items={historicalSummaries.map((item, index) => ({
                    id: index,
                    title: item.summary,
                    subtitle: item.original,
                    timestamp: item.timestamp,
                    data: item
                }))}
                onSelect={(item, index) => handleViewHistory(index)}
                selectedIndex={viewMode === 'history' ? selectedHistoryIndex : undefined}
                emptyMessage="No summary history found."
            />
        </div>
    );
};

export default SummarizerView;
