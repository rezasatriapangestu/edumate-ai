/**
 * Edu Mate AI - Explainer View (Production-Ready)
 * Professional concept explanation interface
 */

'use client';

import React, { useState, useEffect } from 'react';
import { Lightbulb, Zap, Copy, BookOpen, FileText, ChevronLeft, ChevronRight, ArrowLeft, History } from 'lucide-react';
import api from '@/lib/api';
import { toast } from '@/lib/notifications';
import SessionCard from '../SessionCard';
import FileUpload from '../FileUpload';
import HistoryDrawer from '../HistoryDrawer';
import MarkdownRenderer from '../MarkdownRenderer';

interface ExplainerViewProps {
    sessionId: number | null;
    onSessionChange?: (sessionId: number) => void;
    onRefreshSidebar?: () => void;
}

const ExplainerView: React.FC<ExplainerViewProps> = ({
    sessionId,
    onSessionChange,
    onRefreshSidebar
}) => {
    const [viewMode, setViewMode] = useState<'create' | 'history'>('create');
    const [selectedHistoryIndex, setSelectedHistoryIndex] = useState(0);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);

    const [concept, setConcept] = useState('');
    const [level, setLevel] = useState('beginner');
    const [detail, setDetail] = useState('comprehensive');
    const [loading, setLoading] = useState(false);
    const [explanation, setExplanation] = useState('');

    const [sessionHistory, setSessionHistory] = useState<any[]>([]);
    const [historicalExplanations, setHistoricalExplanations] = useState<any[]>([]);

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
            setHistoricalExplanations([]);
        }
    }, [sessionId]);

    const loadSessionHistory = async (sid: number, retryCount = 0) => {
        setIsLoadingHistory(true);
        setHistoryError(null);

        try {
            const data = await api.chat.getSession(sid);
            setSessionHistory(data.messages || []);

            const explanations = data.messages.reduce((acc: any[], msg: any, idx: number) => {
                if (msg.role === 'assistant' && idx > 0) {
                    const userMsg = data.messages[idx - 1].content;
                    const conceptMatch = userMsg.match(/"([^"]+)"/);
                    acc.push({
                        concept: conceptMatch ? conceptMatch[1] : 'Concept',
                        explanation: msg.content,
                        timestamp: msg.timestamp
                    });
                }
                return acc;
            }, []);

            setHistoricalExplanations(explanations);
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
        // Direct concept use, file handled separately
        const conceptText = concept;

        if (!conceptText.trim() && !selectedFile) {
            toast.warning('Please enter a concept to explain or upload a file');
            return;
        }

        setLoading(true);
        setLoading(true);

        try {
            const message = `Explain "${conceptText}" at a ${level} level with ${detail} detail. Structure the explanation with clear sections.`;

            let response;
            if (selectedFile) {
                const formData = new FormData();
                formData.append('message', message);
                formData.append('mode', 'explainer');
                formData.append('file', selectedFile);
                if (sessionId) formData.append('session_id', sessionId.toString());

                response = await api.tools.chatWithFile(formData);
            } else {
                response = await api.tools.chat({
                    message,
                    mode: 'explainer',
                    session_id: sessionId || undefined,
                    include_history: true,  // Enable conversation memory
                });
            }

            if (response.success) {
                if (!sessionId && response.session_id) {
                    onSessionChange?.(response.session_id);
                    onRefreshSidebar?.(); // Only refresh sidebar for NEW sessions
                }
                setExplanation(response.response || 'No explanation generated');
                await loadSessionHistory(response.session_id || sessionId!);
            } else {
                toast.error(response.error || 'Failed to generate explanation');
            }
        } catch (error: any) {
            console.error('Generate error:', error);
            toast.error('Failed to generate explanation: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        setExplanation('');
        setConcept('');
        setSelectedFile(null);
        setViewMode('create');
    };

    const handleViewHistory = (index: number) => {
        setSelectedHistoryIndex(index);
        const item = historicalExplanations[index];
        setConcept(item.concept);
        setExplanation(item.explanation);
        setViewMode('history');
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(explanation);
        toast.success('Explanation copied to clipboard');
    };

    const handleFileSelect = (file: File) => {
        setSelectedFile(file);
    };

    const handleRemoveFile = () => {
        setSelectedFile(null);
    };



    // Results view
    if (explanation) {
        return (
            <div className="max-w-4xl mx-auto py-8 px-6">
                <div className="mb-6 flex items-center justify-between animate-fade-in-up">
                    {viewMode === 'history' ? (
                        /* History Header */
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
                                    <h1 className="text-2xl font-bold text-gray-900 line-clamp-1">{concept}</h1>
                                    <div className="flex items-center gap-2 mt-1">
                                        <History size={14} className="text-gray-400" />
                                        <p className="text-xs text-gray-500 font-medium">
                                            Historical View ({selectedHistoryIndex + 1}/{historicalExplanations.length})
                                        </p>
                                    </div>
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
                                    disabled={selectedHistoryIndex >= historicalExplanations.length - 1}
                                    className="p-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                                >
                                    <ChevronRight size={20} />
                                </button>
                            </div>
                        </>
                    ) : (
                        /* New Explanation Header */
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
                                    <h1 className="text-2xl font-bold text-gray-900">{concept}</h1>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="px-2.5 py-1 bg-lime-100 text-lime-800 text-xs font-bold rounded-lg uppercase tracking-wide border border-lime-200">{level}</span>
                                        <span className="px-2.5 py-1 bg-gray-100 text-gray-700 text-xs font-bold rounded-lg uppercase tracking-wide border border-gray-200">{detail}</span>
                                    </div>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={handleCopy} className="px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors shadow-sm flex items-center gap-2">
                                    <Copy size={16} />
                                    Copy
                                </button>
                            </div>
                        </>
                    )}
                </div>

                <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-xl shadow-gray-900/5 animate-fade-in-up relative overflow-hidden" style={{ animationDelay: '0.1s' }}>
                    <div className="prose prose-lg max-w-none">
                        <div className="w-full">
                            <MarkdownRenderer content={explanation} className="prose-lg text-gray-800 leading-relaxed" />
                        </div>
                    </div>

                    {/* Loading Overlay */}
                    {loading && (
                        <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-20 flex items-center justify-center">
                            <div className="flex flex-col items-center gap-3 animate-fade-in-up">
                                <div className="w-8 h-8 border-3 border-lime-500 border-t-transparent rounded-full animate-spin" />
                                <span className="text-sm font-bold text-lime-700">Explaining...</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    // Creation form (Hero Layout)
    return (
        <div className="max-w-5xl mx-auto py-8 px-6 relative">
            {/* Top Action Bar */}
            {historicalExplanations.length > 0 && (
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
                            <span className="text-sm font-bold text-gray-900 leading-none">{historicalExplanations.length} Topics</span>
                        </div>
                    </button>
                </div>
            )}
            <div className="flex flex-col items-center justify-center mb-10 pt-4 animate-fade-in-up">
                <div className="mb-8 text-center">
                    <h1 className="text-4xl font-bold text-gray-900 mb-3 tracking-tight">
                        Hello, creative mind.
                    </h1>
                    <h2 className="text-2xl font-medium text-gray-400">
                        Let's make your concepts clearer.
                    </h2>
                    <p className="text-gray-500 mt-2 text-lg">Your personal AI assistant for deep explanations and learning.</p>
                </div>

                <div className="w-full max-w-2xl animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                    <div className="relative group">
                        <div className="absolute -inset-1 bg-gradient-to-r from-lime-400 to-emerald-400 rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
                        <input
                            type="text"
                            value={concept}
                            onChange={(e) => setConcept(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                            placeholder="Ask or explain anything..."
                            disabled={loading}
                            className="relative w-full px-6 py-5 bg-white/90 backdrop-blur-xl border-2 border-white/50 rounded-2xl shadow-xl shadow-lime-500/10 focus:outline-none focus:ring-0 focus:border-lime-500/50 text-lg placeholder-gray-400 transition-all text-gray-800"
                        />
                        <button
                            onClick={handleGenerate}
                            disabled={loading || !concept.trim()}
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 bg-gradient-to-br from-lime-500 to-emerald-600 hover:from-lime-400 hover:to-emerald-500 disabled:from-gray-300 disabled:to-gray-400 text-white rounded-xl transition-all shadow-lg shadow-lime-500/20 hover:shadow-lime-500/40 hover:scale-105"
                        >
                            {loading ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <Zap size={20} className="fill-current" />
                            )}
                        </button>
                    </div>

                    <div className="flex gap-4 mt-6 justify-center">
                        <div className="bg-white rounded-xl px-2 py-1 border border-gray-200 shadow-sm hover:border-lime-400 hover:ring-2 hover:ring-lime-500/10 transition-all">
                            <select
                                value={level}
                                onChange={(e) => setLevel(e.target.value)}
                                className="px-4 py-1.5 bg-transparent border-none text-sm font-bold text-gray-700 focus:ring-0 cursor-pointer"
                            >
                                <option value="beginner">Beginner</option>
                                <option value="intermediate">Intermediate</option>
                                <option value="advanced">Advanced</option>
                                <option value="expert">Expert</option>
                            </select>
                        </div>
                        <div className="bg-white rounded-xl px-2 py-1 border border-gray-200 shadow-sm hover:border-lime-400 hover:ring-2 hover:ring-lime-500/10 transition-all">
                            <select
                                value={detail}
                                onChange={(e) => setDetail(e.target.value)}
                                className="px-4 py-1.5 bg-transparent border-none text-sm font-bold text-gray-700 focus:ring-0 cursor-pointer"
                            >
                                <option value="brief">Brief</option>
                                <option value="comprehensive">Comprehensive</option>
                                <option value="indepth">In-Depth</option>
                            </select>
                        </div>
                    </div>

                    {/* File Upload Area */}
                    <div className="mt-6 flex flex-col items-center gap-3">
                        <div className="flex items-center gap-2">
                            <FileUpload onFileSelect={handleFileSelect} />
                            {selectedFile && (
                                <div className="flex items-center gap-2 text-sm text-lime-700 bg-lime-50 px-3 py-1.5 rounded-lg border border-lime-100">
                                    <FileText size={14} />
                                    <span className="truncate max-w-[150px]">{selectedFile.name}</span>
                                    <button onClick={handleRemoveFile} className="hover:text-lime-900 ml-1">×</button>
                                </div>
                            )}
                        </div>

                        {/* OCR Processor REMOVED for Vision */}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                {/* Manual suggestions/features cards matching reference style */}
                <div className="p-6 bg-white/60 backdrop-blur-xl border border-white/60 rounded-3xl shadow-lg hover:shadow-xl transition-all cursor-pointer group hover:-translate-y-1">
                    <div className="w-12 h-12 rounded-2xl bg-[#d7fc4e] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-lg shadow-lime-500/20">
                        <BookOpen size={24} className="text-black" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2">Concept Deep Dive</h3>
                    <p className="text-sm text-gray-500 leading-relaxed font-medium">
                        Explore complex topics with structured breakdowns and analogies.
                    </p>
                </div>

                <div className="p-6 bg-white/60 backdrop-blur-xl border border-white/60 rounded-3xl shadow-lg hover:shadow-xl transition-all cursor-pointer group hover:-translate-y-1">
                    <div className="w-12 h-12 rounded-2xl bg-[#d7fc4e] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-lg shadow-lime-500/20">
                        <Lightbulb size={24} className="text-black" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2">Creative Analogies</h3>
                    <p className="text-sm text-gray-500 leading-relaxed font-medium">
                        Understand abstract ideas through simple, relatable real-world examples.
                    </p>
                </div>

                <div className="p-6 bg-white/60 backdrop-blur-xl border border-white/60 rounded-3xl shadow-lg hover:shadow-xl transition-all cursor-pointer group hover:-translate-y-1">
                    <div className="w-12 h-12 rounded-2xl bg-[#d7fc4e] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-lg shadow-lime-500/20">
                        <FileText size={24} className="text-black" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2">Academic Summary</h3>
                    <p className="text-sm text-gray-500 leading-relaxed font-medium">
                        Get concise, citation-ready summaries for your research papers.
                    </p>
                </div>
            </div>


            {/* History Drawer */}
            <HistoryDrawer
                isOpen={isHistoryOpen}
                onClose={() => setIsHistoryOpen(false)}
                title="Recent Explanations"
                items={historicalExplanations.map((item, index) => ({
                    id: index,
                    title: item.concept,
                    subtitle: item.explanation,
                    timestamp: item.timestamp,
                    data: item
                }))}
                onSelect={(item, index) => handleViewHistory(index)}
                selectedIndex={viewMode === 'history' ? selectedHistoryIndex : undefined}
                emptyMessage="No explanation history found."
            />
        </div>
    );
};

export default ExplainerView;
