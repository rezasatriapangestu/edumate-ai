/**
 * EduMate AI - Quiz Generator View (Production-Ready)
 * Professional design with full history restoration
 */

'use client';

import React, { useState, useEffect } from 'react';
import { FileText, Upload, Zap, ArrowLeft, Copy, Download, History, Sparkles } from 'lucide-react';
import api from '@/lib/api';
import { toast, alert } from '@/lib/notifications';
import { parseQuizFromResponse } from '@/lib/quizParser';
import QuizInterface from './QuizInterface';
import FileUpload from '../FileUpload';
import SessionCard from '../SessionCard';
import HistoryDrawer from '../HistoryDrawer'; // Import HistoryDrawer
import HistoryViewerLayout from '../HistoryViewerLayout';
import EmptyState from '../EmptyState';

interface QuizGeneratorViewProps {
    sessionId: number | null;
    onSessionChange?: (sessionId: number) => void;
    onRefreshSidebar?: () => void;
}

const QuizGeneratorView: React.FC<QuizGeneratorViewProps> = ({
    sessionId,
    onSessionChange,
    onRefreshSidebar
}) => {
    // View state
    const [viewMode, setViewMode] = useState<'create' | 'history'>('create');
    const [selectedHistoryIndex, setSelectedHistoryIndex] = useState<number>(0);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false); // Add drawer state

    // Form state
    const [topic, setTopic] = useState('');
    const [questionCount, setQuestionCount] = useState(5);
    const [difficulty, setDifficulty] = useState('medium');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);

    // Quiz state
    const [generatedQuiz, setGeneratedQuiz] = useState<any>(null);
    const [sessionHistory, setSessionHistory] = useState<any[]>([]);
    const [historicalQuizzes, setHistoricalQuizzes] = useState<any[]>([]);

    // Loading and error states
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);
    const [historyError, setHistoryError] = useState<string | null>(null);

    // OCR state - REMOVED for Vision

    // Load session history
    // Load session history
    useEffect(() => {
        if (sessionId) {
            loadSessionHistory(sessionId);
            setIsHistoryOpen(true); // Auto-open drawer when session is selected
        } else {
            setSessionHistory([]);
            setHistoricalQuizzes([]);
        }
    }, [sessionId]);

    const loadSessionHistory = async (sid: number, retryCount = 0): Promise<any[]> => {
        setIsLoadingHistory(true);
        setHistoryError(null);

        try {
            const data = await api.chat.getSession(sid);
            setSessionHistory(data.messages || []);

            // Parse quizzes from assistant messages
            const quizzes = data.messages
                .filter((msg: any) => msg.role === 'assistant')
                .map((msg: any) => parseQuizFromResponse(msg.content))
                .filter((quiz: any) => quiz !== null);

            setHistoricalQuizzes(quizzes);
            setHistoryError(null);
            return quizzes;
        } catch (error: any) {
            console.error('Failed to load session history:', error);

            // Retry logic - max 3 retries with exponential backoff
            if (retryCount < 3) {
                return new Promise((resolve) => {
                    setTimeout(async () => {
                        const result = await loadSessionHistory(sid, retryCount + 1);
                        resolve(result);
                    }, 1000 * (retryCount + 1));
                });
            } else {
                setHistoryError(error.message || 'Failed to load history. Please try again.');
                return [];
            }
        } finally {
            setIsLoadingHistory(false);
        }
    };

    const handleGenerate = async () => {
        if (!topic.trim() && !selectedFile) {
            toast.warning('Please enter a topic or upload a file');
            return;
        }

        setLoading(true);


        try {
            let message = '';
            if (selectedFile) {
                message = `Generate ${questionCount} ${difficulty} difficulty quiz questions from the uploaded file`;
            } else {
                message = `Generate ${questionCount} ${difficulty} difficulty quiz questions about: ${topic}`;
            }

            let response;

            if (selectedFile) {
                const formData = new FormData();
                formData.append('message', message);
                formData.append('mode', 'quiz_generator');
                formData.append('file', selectedFile);
                if (sessionId) formData.append('session_id', sessionId.toString());

                response = await api.tools.chatWithFile(formData);
            } else {
                response = await api.tools.chat({
                    message,
                    mode: 'quiz_generator',
                    session_id: sessionId || undefined,
                    include_history: true,  // Enable conversation memory
                });
            }

            if (response.success) {
                if (!sessionId && response.session_id) {
                    onSessionChange?.(response.session_id);
                    onRefreshSidebar?.(); // Only refresh sidebar for NEW sessions
                }

                const quiz = parseQuizFromResponse(response.response || '');
                if (quiz) {
                    setGeneratedQuiz(quiz);
                    // Reload history and switch to history view to show navigation
                    const updatedHistory = await loadSessionHistory(response.session_id || sessionId!);
                    if (updatedHistory && updatedHistory.length > 0) {
                        setSelectedHistoryIndex(updatedHistory.length - 1);
                        setViewMode('history');
                    } else {
                        setViewMode('create');
                    }
                } else {
                    toast.error('Failed to generate quiz. Please try again.');
                }
            } else {
                toast.error('Error: ' + (response.error || 'Failed to generate quiz'));
            }
        } catch (error: any) {
            console.error('Generate error:', error);
            toast.error('Failed to generate quiz: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        setGeneratedQuiz(null);
        setTopic('');
        setSelectedFile(null);
        setViewMode('create');
    };

    const handleViewHistory = (index: number) => {
        setSelectedHistoryIndex(index);
        const quiz = historicalQuizzes[index];
        setGeneratedQuiz(quiz);
        // clean up title to use as topic if needed, or just use title
        setTopic(quiz.quiz_title || '');
        setViewMode('history');
    };

    const handleBackToCreate = () => {
        setViewMode('create');
        setGeneratedQuiz(null);
    };

    const handleFileSelect = (file: File) => {
        setSelectedFile(file);
    };

    const handleRemoveFile = () => {
        setSelectedFile(null);
    };

    // If viewing historical quiz
    if (viewMode === 'history' && generatedQuiz) {
        return (
            <HistoryViewerLayout
                title={`Quiz: ${generatedQuiz.quiz_title || 'Untitled'}`}
                onBack={handleBackToCreate}
                navigation={{
                    currentIndex: selectedHistoryIndex,
                    total: historicalQuizzes.length,
                    onPrevious: selectedHistoryIndex > 0
                        ? () => handleViewHistory(selectedHistoryIndex - 1)
                        : undefined,
                    onNext: selectedHistoryIndex < historicalQuizzes.length - 1
                        ? () => handleViewHistory(selectedHistoryIndex + 1)
                        : undefined,
                }}
                actions={
                    <>
                        <button className="btn-secondary flex items-center gap-2">
                            <Copy size={16} />
                            Export
                        </button>
                    </>
                }
            >
                <div className="max-w-4xl mx-auto py-6 relative">
                    <QuizInterface quiz={generatedQuiz} onNewQuiz={handleGenerate} />
                    {loading && (
                        <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-[100] flex items-center justify-center">
                            <div className="flex flex-col items-center gap-3 animate-fade-in-up">
                                <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                                <span className="text-base font-bold text-emerald-700">Designing new quiz...</span>
                            </div>
                        </div>
                    )}
                </div>
            </HistoryViewerLayout>
        );
    }

    // If quiz is generated (new)
    if (generatedQuiz && viewMode === 'create') {
        return (
            <HistoryViewerLayout
                title={`Quiz: ${generatedQuiz.quiz_title || 'New Quiz'}`}
                onBack={handleReset}
                actions={
                    <>
                        <button className="btn-secondary flex items-center gap-2">
                            <Copy size={16} />
                            Export
                        </button>
                    </>
                }
            >
                <div className="max-w-4xl mx-auto py-6 relative">
                    <QuizInterface quiz={generatedQuiz} onNewQuiz={handleGenerate} />
                    {loading && (
                        <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-[100] flex items-center justify-center">
                            <div className="flex flex-col items-center gap-3 animate-fade-in-up">
                                <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                                <span className="text-base font-bold text-emerald-700">Designing new quiz...</span>
                            </div>
                        </div>
                    )}
                </div>
            </HistoryViewerLayout>
        );
    }

    // Show creation form (Hero Layout)
    return (
        <div className="max-w-5xl mx-auto py-6 px-6 relative">
            {/* Top Action Bar */}
            {historicalQuizzes.length > 0 && (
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
                            <span className="text-sm font-bold text-gray-900 leading-none">{historicalQuizzes.length} Quizzes</span>
                        </div>
                    </button>
                </div>
            )}

            <div className="flex flex-col items-center justify-center mb-10 pt-4">
                <div className="mb-6 text-center animate-fade-in-up">
                    <h1 className="text-3xl font-bold text-gray-900 mb-2 tracking-tight">
                        Quiz Generator
                    </h1>
                    <p className="text-base text-gray-500 max-w-xl mx-auto">
                        Create interactive quizzes from any topic or document in seconds.
                    </p>
                </div>

                <div className="w-full max-w-2xl animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                    {/* Main Input Card - Glass Effect */}
                    <div className="bg-white/40 backdrop-blur-xl p-2 rounded-3xl shadow-2xl shadow-lime-500/10 border-2 border-white/50 mb-8 transition-all hover:shadow-lime-500/20">
                        <div className="relative">
                            <input
                                type="text"
                                value={topic}
                                onChange={(e) => setTopic(e.target.value)}
                                placeholder="What do you want to be quizzed on?"
                                disabled={loading || !!selectedFile}
                                className="w-full pl-6 pr-4 py-4 bg-transparent text-lg placeholder-gray-400 border-none focus:ring-0 text-gray-800"
                            />
                            {topic && !loading && (
                                <button
                                    onClick={() => setTopic('')}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                >
                                    ×
                                </button>
                            )}
                        </div>

                        {/* File Upload / Divider */}
                        <div className="px-6 py-2 border-t border-gray-100/50 flex items-center justify-between gap-4">
                            <div className="flex-1">
                                <FileUpload onFileSelect={handleFileSelect} />
                                {selectedFile && (
                                    <div className="mt-2 flex items-center gap-2 text-sm text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100 w-fit">
                                        <FileText size={14} />
                                        <span className="truncate max-w-[200px]">{selectedFile.name}</span>
                                        <button onClick={handleRemoveFile} className="hover:text-emerald-900 ml-1">×</button>
                                    </div>
                                )}
                            </div>

                            <button
                                onClick={handleGenerate}
                                disabled={loading || (!topic.trim() && !selectedFile)}
                                className="px-6 py-2.5 bg-gradient-to-br from-lime-500 to-emerald-500 hover:from-lime-400 hover:to-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all shadow-lg shadow-lime-500/20 hover:shadow-lime-500/40 hover:scale-[1.02] flex items-center gap-2"
                            >
                                {loading ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <>
                                        <span>Generate</span>
                                        <Zap size={18} className="fill-current" />
                                    </>
                                )}
                            </button>
                        </div>

                        {/* OCR Processor REMOVED for Vision */}
                    </div>

                    {/* Configuration: Visual Tiles */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                        {/* Count Selector */}
                        <div className="bg-white/40 backdrop-blur-xl rounded-3xl border-2 border-white/50 p-6 shadow-xl shadow-lime-500/5 hover:shadow-lime-500/10 transition-shadow">
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-4 pl-1">
                                Number of Questions
                            </label>
                            <div className="grid grid-cols-3 gap-3">
                                {[5, 10, 15].map(num => (
                                    <button
                                        key={num}
                                        onClick={() => setQuestionCount(num)}
                                        className={`
                                        py-3 px-2 rounded-xl text-sm font-bold transition-all shadow-sm border
                                        ${questionCount === num
                                                ? 'bg-gradient-to-br from-lime-500 to-emerald-500 text-white border-transparent shadow-lime-500/30 scale-105'
                                                : 'bg-white border-gray-200 text-gray-600 hover:border-emerald-300 hover:shadow-md hover:scale-105'
                                            }
                                    `}
                                    >
                                        {num} Qs
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Difficulty Selector */}
                        <div className="bg-white/40 backdrop-blur-xl rounded-3xl border-2 border-white/50 p-6 shadow-xl shadow-lime-500/5 hover:shadow-lime-500/10 transition-shadow">
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-4 pl-1">
                                Difficulty Level
                            </label>
                            <div className="grid grid-cols-3 gap-3">
                                {[
                                    { val: 'easy', label: 'Easy', color: 'green' },
                                    { val: 'medium', label: 'Medium', color: 'yellow' },
                                    { val: 'hard', label: 'Hard', color: 'red' }
                                ].map(opt => (
                                    <button
                                        key={opt.val}
                                        onClick={() => setDifficulty(opt.val)}
                                        className={`
                                        py-3 px-2 rounded-xl text-sm font-bold transition-all shadow-sm capitalize border
                                        ${difficulty === opt.val
                                                ? 'bg-gradient-to-br from-lime-500 to-emerald-500 text-white border-transparent shadow-lime-500/30 scale-105'
                                                : 'bg-white border-gray-200 text-gray-600 hover:border-emerald-300 hover:shadow-md hover:scale-105'
                                            }
                                    `}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Generate Button - Full Width Premium */}
                    <div className="animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                        <button
                            onClick={handleGenerate}
                            disabled={loading || (!topic.trim() && !selectedFile)}
                            className="w-full py-4 bg-gray-900 hover:bg-black disabled:bg-gray-300 text-white rounded-2xl font-bold text-lg shadow-xl shadow-gray-900/10 hover:shadow-2xl hover:shadow-gray-900/30 transition-all transform hover:-translate-y-0.5 active:scale-[0.99] flex items-center justify-center gap-3"
                        >
                            {loading ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    <span>Generating Quiz...</span>
                                </>
                            ) : (
                                <>
                                    <Sparkles size={20} className="text-lime-400" />
                                    <span>Generate Quiz</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* History Grid */}
            {/* History Drawer */}
            <HistoryDrawer
                isOpen={isHistoryOpen}
                onClose={() => setIsHistoryOpen(false)}
                title="Your Quizzes"
                items={historicalQuizzes.map((quiz, index) => ({
                    id: index,
                    title: quiz.quiz_title || 'Untitled Quiz',
                    subtitle: `${quiz.total_questions || 0} Questions • ${quiz.difficulty || 'Medium'}`,
                    timestamp: sessionHistory[index * 2 + 1]?.timestamp || new Date(),
                    data: quiz
                }))}
                onSelect={(item, index) => handleViewHistory(index)}
                selectedIndex={viewMode === 'history' ? selectedHistoryIndex : undefined}
                emptyMessage="No quiz history found."
            />
        </div>
    );
};

export default QuizGeneratorView;
