/**
 * EduMate AI - Paraphraser View (Production-Ready)
 * Professional text paraphrasing with comparison view
 */

'use client';

import React, { useState, useEffect } from 'react';
import { FileEdit, Copy, RotateCcw, ArrowLeft, History, Sparkles, RotateCw, FileText, Zap, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '@/lib/api';
import { toast } from '@/lib/notifications';
import SessionCard from '../SessionCard';
import FileUpload from '../FileUpload';
import HistoryDrawer from '../HistoryDrawer';
import MarkdownRenderer from '../MarkdownRenderer';

interface ParaphraserViewProps {
    sessionId: number | null;
    onSessionChange?: (sessionId: number) => void;
    onRefreshSidebar?: () => void;
}

const ParaphraserView: React.FC<ParaphraserViewProps> = ({
    sessionId,
    onSessionChange,
    onRefreshSidebar
}) => {

    const [viewMode, setViewMode] = useState<'create' | 'history'>('create');
    const [selectedHistoryIndex, setSelectedHistoryIndex] = useState(0);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);

    const [inputText, setInputText] = useState('');
    const [style, setStyle] = useState('academic');
    const [tone, setTone] = useState('formal');
    const [loading, setLoading] = useState(false);
    const [paraphrasedText, setParaphrasedText] = useState('');

    const [sessionHistory, setSessionHistory] = useState<any[]>([]);
    const [historicalParaphrases, setHistoricalParaphrases] = useState<any[]>([]);

    // Loading and error states
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);
    const [historyError, setHistoryError] = useState<string | null>(null);

    // State
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    useEffect(() => {
        if (sessionId) {
            loadSessionHistory(sessionId);
            setIsHistoryOpen(true); // Auto-open drawer when session is selected
        } else {
            setSessionHistory([]);
            setHistoricalParaphrases([]);
        }
    }, [sessionId]);

    const loadSessionHistory = async (sid: number, retryCount = 0) => {
        setIsLoadingHistory(true);
        setHistoryError(null);

        try {
            const data = await api.chat.getSession(sid);
            setSessionHistory(data.messages || []);

            const paraphrases = data.messages.reduce((acc: any[], msg: any, idx: number) => {
                if (msg.role === 'assistant' && idx > 0) {
                    // Clean the original text by removing the prompt prefix
                    let originalContent = data.messages[idx - 1].content;
                    const promptRegex = /^Paraphrase the following text in .* style with a .* tone:\n\n/;
                    originalContent = originalContent.replace(promptRegex, '');

                    acc.push({
                        original: originalContent,
                        paraphrased: msg.content,
                        timestamp: msg.timestamp
                    });
                }
                return acc;
            }, []);

            setHistoricalParaphrases(paraphrases);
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
        // Direct text use, file handled separately
        const textToParaphrase = inputText;

        if (!textToParaphrase.trim() && !selectedFile) {
            toast.warning('Please enter text to paraphrase or upload a file');
            return;
        }

        setLoading(true);
        setLoading(true);

        try {
            const message = `Paraphrase the following text in ${style} style with a ${tone} tone:\n\n${textToParaphrase}`;

            let response;
            if (selectedFile) {
                const formData = new FormData();
                formData.append('message', message);
                formData.append('mode', 'paraphraser');
                formData.append('file', selectedFile);
                if (sessionId) formData.append('session_id', sessionId.toString());

                response = await api.tools.chatWithFile(formData);
            } else {
                response = await api.tools.chat({
                    message,
                    mode: 'paraphraser',
                    session_id: sessionId || undefined,
                    include_history: true,  // Enable conversation memory
                });
            }

            if (response.success) {
                if (!sessionId && response.session_id) {
                    onSessionChange?.(response.session_id);
                    onRefreshSidebar?.(); // Only refresh sidebar for NEW sessions
                }
                setParaphrasedText(response.response || 'No paraphrase generated');
                await loadSessionHistory(response.session_id || sessionId!);
            } else {
                toast.error(response.error || 'Failed to paraphrase');
            }
        } catch (error: any) {
            console.error('Generate error:', error);
            toast.error('Failed to paraphrase: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        setParaphrasedText('');
        setViewMode('create');
    };

    const handleViewHistory = (index: number) => {
        setSelectedHistoryIndex(index);
        const item = historicalParaphrases[index];
        setInputText(item.original);
        setParaphrasedText(item.paraphrased);
        setViewMode('history');
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(paraphrasedText);
        toast.success('Paraphrased text copied to clipboard');
    };

    const handleFileSelect = (file: File) => {
        setSelectedFile(file);
    };

    const handleRemoveFile = () => {
        setSelectedFile(null);
    };



    // Results view (Unified Hero Layout)
    if (paraphrasedText) {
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
                                        Historical Rewrite
                                    </h1>
                                    <p className="text-sm text-gray-500">
                                        Viewing {selectedHistoryIndex + 1} of {historicalParaphrases.length}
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
                                    disabled={selectedHistoryIndex >= historicalParaphrases.length - 1}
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
                                    <h1 className="text-3xl font-bold text-gray-900 mb-1 tracking-tight">Paraphrase Complete</h1>
                                    <p className="text-gray-500 text-sm">
                                        Rewritten in <span className="font-semibold text-green-600">{style}</span> style with <span className="font-semibold text-green-600">{tone}</span> tone.
                                    </p>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                    {/* Original */}
                    <div className="flex flex-col h-full">
                        <div className="mb-3 flex items-center gap-2">
                            <div className="p-1.5 bg-gray-100 rounded-md text-gray-500">
                                <FileText size={14} />
                            </div>
                            <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">Original Text</div>
                        </div>
                        <div className="bg-gray-50 rounded-2xl border border-gray-200 p-6 shadow-inner flex-1 opacity-80 hover:opacity-100 transition-opacity">
                            <MarkdownRenderer content={inputText} className="prose-sm max-w-none text-gray-600 leading-relaxed font-medium" />
                        </div>
                    </div>

                    {/* Rewritten (Hero Card) */}
                    <div className="flex flex-col h-full">
                        <div className="mb-3 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="p-1.5 bg-green-100 rounded-md text-green-600">
                                    <Sparkles size={14} />
                                </div>
                                <div className="text-xs font-bold text-green-700 uppercase tracking-wider">Rewritten Version</div>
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
                                    onClick={handleGenerate}
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 text-xs font-medium rounded-lg transition-colors shadow-sm"
                                >
                                    <RotateCw size={13} />
                                    <span>Regenerate</span>
                                </button>
                            </div>
                        </div>
                        <div className="bg-white rounded-2xl border border-green-100 p-8 shadow-xl shadow-green-900/5 ring-1 ring-green-500/10 flex-1 relative overflow-hidden">
                            <div className="relative z-10 w-full">
                                <MarkdownRenderer content={paraphrasedText} className="prose-lg text-gray-900 leading-relaxed" />
                            </div>

                            {/* Loading Overlay */}
                            {loading && (
                                <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-20 flex items-center justify-center">
                                    <div className="flex flex-col items-center gap-3 animate-fade-in-up">
                                        <div className="w-8 h-8 border-3 border-green-500 border-t-transparent rounded-full animate-spin" />
                                        <span className="text-sm font-bold text-green-700">Writing new version...</span>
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
            {historicalParaphrases.length > 0 && (
                <div className="absolute top-6 right-6 z-20 animate-fade-in-up">
                    <button
                        onClick={() => setIsHistoryOpen(true)}
                        className="group flex items-center gap-3 px-5 py-3 bg-white border-2 border-gray-100 text-gray-700 rounded-2xl shadow-sm hover:border-lime-200 hover:shadow-lg hover:shadow-lime-500/10 transition-all duration-300 transform hover:-translate-y-0.5"
                    >
                        <div className="p-2 bg-lime-50 rounded-xl group-hover:bg-lime-100 transition-colors">
                            <History size={20} className="text-lime-600" />
                        </div>
                        <div className="flex flex-col items-start">
                            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider leading-none mb-1">History</span>
                            <span className="text-sm font-bold text-gray-900 leading-none">{historicalParaphrases.length} Rewrites</span>
                        </div>
                    </button>
                </div>
            )}

            <div className="flex flex-col items-center justify-center mb-8 pt-4 animate-fade-in-up">
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mb-4 text-green-600 shadow-sm -rotate-3 transform hover:-rotate-6 transition-transform">
                    <FileEdit size={24} />
                </div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2 tracking-tight text-center">
                    Rewrite & Refine.
                </h1>
                <p className="text-base text-gray-500 max-w-xl mx-auto text-center">
                    Transform your text with different styles and tones instantly.
                </p>
            </div>

            <div className="bg-white/40 backdrop-blur-xl rounded-3xl border-2 border-white/50 shadow-2xl shadow-lime-500/10 overflow-hidden animate-fade-in-up transition-shadow hover:shadow-lime-500/20" style={{ animationDelay: '0.1s' }}>
                <div className="p-1">
                    <textarea
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder="Type or paste the text you want to rewrite..."
                        disabled={loading}
                        rows={6}
                        className="w-full px-6 py-6 bg-transparent border-none focus:ring-0 text-lg placeholder-gray-400 resize-none font-serif text-gray-800"
                    />
                </div>

                {/* Controls Area (Glass secondary pane) */}
                <div className="bg-white/60 backdrop-blur-md border-t border-white/50 px-6 py-4">
                    <div className="flex flex-col gap-4">
                        <div className="flex items-center justify-between text-xs text-gray-400 font-medium">
                            <span>{inputText.split(' ').filter(w => w).length} WORDS</span>
                            <span>{inputText.length} CHARS</span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-wide pl-1">Style</label>
                                <div className="bg-white rounded-xl px-4 py-2 border border-gray-200 flex items-center justify-between group hover:border-emerald-400 hover:ring-2 hover:ring-emerald-500/10 transition-all shadow-sm">
                                    <select
                                        value={style}
                                        onChange={(e) => setStyle(e.target.value)}
                                        className="w-full bg-transparent border-none text-sm font-bold text-gray-800 focus:ring-0 cursor-pointer"
                                    >
                                        <option value="academic">Academic & Formal</option>
                                        <option value="casual">Casual & Laid-back</option>
                                        <option value="professional">Professional & Business</option>
                                        <option value="creative">Creative & Expressive</option>
                                        <option value="simple">Simple & Direct</option>
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-wide pl-1">Tone</label>
                                <div className="bg-white rounded-xl px-4 py-2 border border-gray-200 flex items-center justify-between group hover:border-emerald-400 hover:ring-2 hover:ring-emerald-500/10 transition-all shadow-sm">
                                    <select
                                        value={tone}
                                        onChange={(e) => setTone(e.target.value)}
                                        className="w-full bg-transparent border-none text-sm font-bold text-gray-800 focus:ring-0 cursor-pointer"
                                    >
                                        <option value="formal">Formal</option>
                                        <option value="neutral">Neutral</option>
                                        <option value="friendly">Friendly</option>
                                        <option value="persuasive">Persuasive</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* File Upload */}
                        <div className="flex items-center gap-2 pt-2">
                            <FileUpload onFileSelect={handleFileSelect} />
                            {selectedFile && (
                                <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 px-3 py-1.5 rounded-lg border border-green-100">
                                    <FileText size={14} />
                                    <span className="truncate max-w-[150px]">{selectedFile.name}</span>
                                    <button onClick={handleRemoveFile} className="hover:text-green-900 ml-1">×</button>
                                </div>
                            )}
                        </div>

                        {/* OCR Processor REMOVED for Vision */}

                        <button
                            onClick={handleGenerate}
                            disabled={loading || !inputText.trim()}
                            className="w-full mt-2 py-4 bg-gradient-to-br from-lime-500 to-emerald-600 hover:from-lime-400 hover:to-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/40 transform hover:-translate-y-0.5 active:scale-[0.99] flex items-center justify-center gap-2"
                        >
                            {loading ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    <span>Rewriting...</span>
                                </>
                            ) : (
                                <>
                                    <Zap size={18} className="text-lime-200 fill-current" />
                                    <span>Paraphrase Text</span>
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
                title="Recent Rewrites"
                items={historicalParaphrases.map((item, index) => ({
                    id: index,
                    title: item.paraphrased,
                    subtitle: item.original,
                    timestamp: item.timestamp,
                    data: item
                }))}
                onSelect={(item, index) => handleViewHistory(index)}
                selectedIndex={viewMode === 'history' ? selectedHistoryIndex : undefined}
                emptyMessage="No rewrite history found."
            />
        </div>
    );
};

export default ParaphraserView;
