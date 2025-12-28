/**
 * EduMate AI - Main Application Page
 * With sidebar toggle and session loading
 */

'use client';

import React, { useState, useEffect } from 'react';
import api from '@/lib/api';
import { AvailableModes, AIStatus } from '@/types';
import { GraduationCap, Settings, Sparkles, Zap, Target, PanelLeftClose, PanelLeft, Cpu } from 'lucide-react';

import ModeSelector from '@/components/ModeSelector';
import SettingsPanel from '@/components/SettingsPanel';
import SessionSidebar from '@/components/SessionSidebar';
import ErrorBoundary from '@/components/ErrorBoundary';

// Mode-specific views
import QuizGeneratorView from '@/components/modes/QuizGeneratorView';
import SummarizerView from '@/components/modes/SummarizerView';
import ParaphraserView from '@/components/modes/ParaphraserView';
import ExplainerView from '@/components/modes/ExplainerView';
import ChatView from '@/components/modes/ChatView';

export default function HomePage() {
    const [currentMode, setCurrentMode] = useState<string>('general_chat');
    const [currentSession, setCurrentSession] = useState<number | null>(null);
    const [availableModes, setAvailableModes] = useState<AvailableModes>({});
    const [aiStatus, setAIStatus] = useState<AIStatus | null>(null);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [aiConfig, setAiConfig] = useState<any>(null);

    useEffect(() => {
        loadInitialData();
    }, []);

    const loadInitialData = async () => {
        try {
            const modes = await api.tools.getModes();
            setAvailableModes(modes);

            const status = await api.tools.getStatus();
            setAIStatus(status);
        } catch (error) {
            console.error('Failed to load initial data:', error);
        }
    };

    const handleModeChange = (newMode: string) => {
        setCurrentMode(newMode);
        setCurrentSession(null);
    };

    const handleSessionChange = (sessionId: number | null) => {
        setCurrentSession(sessionId);
        // Ensure mode is set when loading a session
        if (sessionId && !currentMode) {
            setCurrentMode('general_chat');
        }
    };

    // Callback for sidebar to refresh
    const [sidebarKey, setSidebarKey] = useState(0);
    const refreshSidebar = () => {
        setSidebarKey(prev => prev + 1);
    };

    // Load AI config for model display
    useEffect(() => {
        loadAIConfig();
    }, []);

    const loadAIConfig = async () => {
        try {
            const config = await api.config.getAIConfig();
            setAiConfig(config);
        } catch (error) {
            console.error('Failed to load AI config:', error);
        }
    };

    // Render mode-specific view
    const renderModeView = () => {
        switch (currentMode) {
            case 'quiz_generator':
                return (
                    <QuizGeneratorView
                        sessionId={currentSession}
                        onSessionChange={handleSessionChange}
                        onRefreshSidebar={refreshSidebar}
                    />
                );

            case 'summarizer':
                return (
                    <SummarizerView
                        sessionId={currentSession}
                        onSessionChange={handleSessionChange}
                        onRefreshSidebar={refreshSidebar}
                    />
                );

            case 'paraphraser':
                return (
                    <ParaphraserView
                        sessionId={currentSession}
                        onSessionChange={handleSessionChange}
                        onRefreshSidebar={refreshSidebar}
                    />
                );

            case 'explainer':
                return (
                    <ExplainerView
                        sessionId={currentSession}
                        onSessionChange={handleSessionChange}
                        onRefreshSidebar={refreshSidebar}
                    />
                );

            case 'general_chat':
            default:
                return (
                    <ChatView
                        sessionId={currentSession}
                        mode={currentMode}
                        onSessionChange={handleSessionChange}
                        onRefreshSidebar={refreshSidebar}
                    />
                );
        }
    };

    return (
        <div className="flex h-screen bg-[#fafafa]">
            {/* Mobile Overlay with Fade Transition */}
            <div
                className={`
                    fixed inset-0 bg-black/50 z-40 md:hidden transition-opacity duration-300 ease-in-out backdrop-blur-sm
                    ${sidebarCollapsed ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'}
                `}
                onClick={() => setSidebarCollapsed(true)}
            />

            {/* Sidebar with mobile drawer pattern - Smoother Animation */}
            <div className={`
                fixed md:relative inset-y-0 left-0 z-50
                w-64 md:w-[250px] ${sidebarCollapsed ? 'overflow-hidden' : 'overflow-visible'}
                transform transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]
                ${sidebarCollapsed ? '-translate-x-full md:translate-x-0 md:!w-0' : 'translate-x-0'}
            `}>
                <SessionSidebar
                    key={sidebarKey}
                    currentSession={currentSession}
                    currentMode={currentMode}
                    modes={availableModes}
                    onModeChange={handleModeChange}
                    onOpenSettings={() => setSettingsOpen(true)}
                    onSessionSelect={(sessionId) => {
                        handleSessionChange(sessionId);
                        // Auto-close sidebar on mobile after selection
                        if (window.innerWidth < 768) {
                            setSidebarCollapsed(true);
                        }
                    }}
                />
            </div>

            {/* Main Content */}
            <div className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${sidebarCollapsed ? 'md:ml-0' : 'md:ml-0'}`}>
                {/* Header */}
                <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-gray-200 px-4 md:px-6 py-3.5 shadow-sm">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 md:gap-4 w-full sm:w-auto">
                            {/* Sidebar Toggle */}
                            <button
                                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                                className="p-2.5 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
                                title={sidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
                            >
                                {sidebarCollapsed ? (
                                    <PanelLeft className="w-6 h-6 text-gray-700" />
                                ) : (
                                    <PanelLeftClose className="w-6 h-6 text-gray-700" />
                                )}
                            </button>

                            {/* Active Model Display */}
                            {aiConfig && (
                                <div className="flex items-center gap-2 px-3 py-1.5 bg-lime-50 rounded-lg border border-lime-200">
                                    <Cpu className="w-4 h-4 text-lime-600" />
                                    <span className="text-sm font-medium text-gray-700">
                                        {aiConfig.ai_provider === 'ollama'
                                            ? aiConfig.ollama.model
                                            : aiConfig.ai_provider === 'groq'
                                                ? aiConfig.groq.model
                                                : aiConfig.gemini.model
                                        }
                                    </span>
                                </div>
                            )}
                            <div className="hidden sm:block text-center flex-1 mx-4">
                                {/* Centered Mode Selector for Desktop */}
                            </div>
                        </div>

                        {/* Centered Mode Selector (Absolute for precise centering) */}
                        <div className="hidden md:block absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2">
                            <ModeSelector
                                currentMode={currentMode}
                                onModeChange={handleModeChange}
                                modes={availableModes}
                            />
                        </div>

                        <div className="flex items-center gap-2 md:gap-3 w-full sm:w-auto justify-end">
                            {/* Mobile Mode Selector */}
                            <div className="sm:hidden flex-1">
                                <ModeSelector
                                    currentMode={currentMode}
                                    onModeChange={handleModeChange}
                                    modes={availableModes}
                                    align="right"
                                />
                            </div>

                            {aiStatus && (
                                <div className="flex items-center gap-2 px-2 md:px-3 py-1.5 bg-gray-50 rounded-lg border border-gray-200">
                                    <div className={`w-2 h-2 rounded-full ${aiStatus.providers.ollama || aiStatus.providers.gemini || aiStatus.providers.groq ? 'bg-lime-500 animate-pulse' : 'bg-red-500'}`}></div>
                                    <span className="text-xs md:text-sm text-gray-700">
                                        {aiStatus.primary_provider === 'ollama'
                                            ? 'Ollama'
                                            : aiStatus.primary_provider === 'groq'
                                                ? 'Groq'
                                                : 'Gemini'}
                                    </span>
                                </div>
                            )}

                            <button
                                onClick={() => setSettingsOpen(true)}
                                className="p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
                            >
                                <Settings className="w-5 h-5 text-gray-600" />
                            </button>
                        </div>
                    </div>
                </header>

                {/* Mode-Specific View */}
                <main className="flex-1 overflow-auto p-4 md:p-6">
                    <ErrorBoundary>
                        {renderModeView()}
                    </ErrorBoundary>
                </main>
            </div>

            {/* Settings Modal */}
            <SettingsPanel
                isOpen={settingsOpen}
                onClose={() => setSettingsOpen(false)}
                onSettingsChange={() => {
                    loadAIConfig(); // Reload config to update header immediately
                    // Also reload status to check provider availability
                    api.tools.getStatus().then(setAIStatus);
                }}
            />
        </div>
    );
}
