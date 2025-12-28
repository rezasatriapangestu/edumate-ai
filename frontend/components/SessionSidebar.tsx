/**
 * EduMate AI - Session Sidebar
 * Clean, professional design - Notion/Linear inspired
 */

'use client';

import React, { useState, useEffect } from 'react';
import { Plus, MessageSquare, Trash2, Search, Settings, PanelLeft, FileText, BookOpen, Zap, RotateCw, PenLine, Lightbulb } from 'lucide-react';
import { ChatSession, AvailableModes } from '@/types';
import api from '@/lib/api';
import { confirm, toast } from '@/lib/notifications';
import ModeSelector from './ModeSelector';

interface SessionSidebarProps {
    currentSession: number | null;
    currentMode: string;
    onSessionSelect: (sessionId: number | null) => void;
    modes: AvailableModes;
    onModeChange: (mode: string) => void;
    onOpenSettings: () => void;
}

const modeConfig: Record<string, { icon: any; label: string }> = {
    general_chat: { icon: MessageSquare, label: 'Conversations' },
    quiz_generator: { icon: FileText, label: 'Quizzes' },
    summarizer: { icon: BookOpen, label: 'Summaries' },
    paraphraser: { icon: PenLine, label: 'Paraphrases' },
    explainer: { icon: Lightbulb, label: 'Explanations' },
};

const SessionSidebar: React.FC<SessionSidebarProps> = ({
    currentSession,
    currentMode,
    onSessionSelect,
    modes,
    onModeChange,
    onOpenSettings
}) => {
    const [sessions, setSessions] = useState<ChatSession[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadSessions();
    }, []);

    const loadSessions = async () => {
        try {
            const data = await api.chat.getSessions(50, 0);
            setSessions(data);
        } catch (error) {
            console.error('Failed to load sessions:', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredSessions = sessions.filter(s => s.mode === currentMode);
    const config = modeConfig[currentMode] || modeConfig.general_chat;
    const ModeIcon = config.icon;

    const handleNewChat = () => onSessionSelect(null);

    const handleDelete = async (id: number, e: React.MouseEvent) => {
        e.stopPropagation();
        if (await confirm.delete('this session')) {
            try {
                await api.chat.deleteSession(id);
                setSessions(prev => prev.filter(s => s.id !== id));
                if (currentSession === id) onSessionSelect(null);
                toast.success('Deleted');
            } catch {
                toast.error('Failed to delete');
            }
        }
    };

    // Helper to format date groups
    const getGroupLabel = (dateString: string) => {
        const date = new Date(dateString);
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        if (date.toDateString() === today.toDateString()) return 'Today';
        if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';

        const daysAgo = Math.floor((today.getTime() - date.getTime()) / (1000 * 3600 * 24));
        if (daysAgo <= 7) return 'Previous 7 Days';

        return 'Older';
    };

    // Group sessions by date
    const groupedSessions = filteredSessions.reduce((groups, session) => {
        const label = getGroupLabel(session.created_at || new Date().toISOString());
        if (!groups[label]) groups[label] = [];
        groups[label].push(session);
        return groups;
    }, {} as Record<string, typeof filteredSessions>);

    const groupOrder = ['Today', 'Yesterday', 'Previous 7 Days', 'Older'];

    // Helper for Mode Icon
    const getModeIcon = (mode: string | undefined) => {
        switch (mode) {
            case 'quiz': return <FileText size={14} />;
            case 'summarizer': return <BookOpen size={14} />;
            case 'paraphraser': return <FileText size={14} className="scale-x-[-1]" />;
            default: return <MessageSquare size={14} />;
        }
    };

    return (
        <aside className="w-64 h-screen flex flex-col bg-sidebar border-r border-sidebar-border text-sidebar-foreground transition-colors duration-300">
            {/* Header / Logo Area */}
            <div className="px-5 pt-6 pb-2">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-neutral-950 shadow-sm">
                        <span className="font-bold text-lg">E</span>
                    </div>
                    <span className="text-lg font-bold tracking-tight text-sidebar-fg">EduMate AI</span>
                </div>

                {/* AI Tools Mode Selector - Centered Position */}
                <div className="mb-4 relative z-50">
                    <div className="text-[10px] font-bold text-sidebar-muted/50 uppercase tracking-widest mb-2 px-1">AI Tools</div>
                    <ModeSelector
                        currentMode={currentMode}
                        onModeChange={onModeChange}
                        modes={modes}
                        align="left"
                    />
                </div>

                <div className="h-px bg-sidebar-border mb-4 mx-1"></div>

                {/* Primary Action */}
                <button
                    onClick={handleNewChat}
                    className="w-full flex items-center gap-3 px-3 py-2.5 bg-lime-50 hover:bg-lime-100 border border-lime-200 text-lime-700 text-[14px] font-medium rounded-lg transition-all duration-200 group"
                >
                    <Plus size={16} className="text-lime-600 group-hover:text-lime-700 transition-colors" />
                    <span>New chat</span>
                    <span className="ml-auto text-xs text-lime-600/70 bg-white px-1.5 py-0.5 rounded border border-lime-200">⌘ N</span>
                </button>
            </div>



            {/* Scrollable Session List */}
            <div className="flex-1 overflow-y-auto px-3 pb-2 custom-scrollbar">
                {loading ? (
                    <div className="space-y-1 px-1">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="h-9 bg-sidebar-accent/30 rounded-lg animate-pulse" />
                        ))}
                    </div>
                ) : filteredSessions.length === 0 ? (
                    <div className="px-3 py-10 text-center flex flex-col items-center">
                        <div className="w-10 h-10 bg-sidebar-accent/30 rounded-full flex items-center justify-center mb-3 text-sidebar-muted">
                            <MessageSquare size={18} />
                        </div>
                        <p className="text-[13px] text-sidebar-muted font-medium">No history yet</p>
                        <p className="text-[11px] text-sidebar-muted/60 mt-1">Start a new chat to begin</p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {groupOrder.map(group => {
                            const sessions = groupedSessions[group];
                            if (!sessions || sessions.length === 0) return null;

                            return (
                                <div key={group}>
                                    <div className="px-3 mb-2">
                                        <span className="text-[11px] font-bold text-sidebar-muted/50 uppercase tracking-widest">{group}</span>
                                    </div>
                                    <div className="space-y-0.5">
                                        {sessions.map(session => {
                                            // Format timestamp - use updated_at to show last activity time
                                            const sessionDate = new Date(session.updated_at || session.created_at);
                                            const now = new Date();
                                            const diffMs = now.getTime() - sessionDate.getTime();
                                            const diffMins = Math.floor(diffMs / 60000);
                                            const diffHours = Math.floor(diffMs / 3600000);

                                            let timeDisplay = '';
                                            if (diffMins < 1) {
                                                timeDisplay = 'Just now';
                                            } else if (diffMins < 60) {
                                                timeDisplay = `${diffMins}m ago`;
                                            } else if (diffHours < 24) {
                                                timeDisplay = `${diffHours}h ago`;
                                            } else {
                                                timeDisplay = sessionDate.toLocaleString('id-ID', {
                                                    day: '2-digit',
                                                    month: 'short',
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                });
                                            }

                                            return (
                                                <div
                                                    key={session.id}
                                                    onClick={() => onSessionSelect(session.id)}
                                                    className={`
                                                        group relative flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer
                                                        transition-all duration-200
                                                        ${currentSession === session.id
                                                            ? 'bg-gradient-to-r from-lime-500 to-green-500 text-white shadow-md shadow-lime-500/20'
                                                            : 'text-sidebar-muted hover:bg-sidebar-accent/40 hover:text-sidebar-fg'
                                                        }
                                                    `}
                                                >
                                                    {/* Mode Icon */}
                                                    <div className={`p-1 rounded-md ${currentSession === session.id ? 'text-white' : 'text-sidebar-muted/70 group-hover:text-sidebar-fg'}`}>
                                                        {getModeIcon(session.mode)}
                                                    </div>

                                                    <div className="flex-1 min-w-0">
                                                        <div className="truncate text-[13px] font-medium leading-snug">
                                                            {session.session_name || 'Untitled Thread'}
                                                        </div>
                                                        <div className={`text-[11px] mt-0.5 ${currentSession === session.id ? 'text-white/70' : 'text-sidebar-muted/60'}`}>
                                                            {timeDisplay}
                                                        </div>
                                                    </div>

                                                    {/* Hover Actions */}
                                                    <button
                                                        onClick={(e) => handleDelete(session.id, e)}
                                                        className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-red-500/10 hover:text-red-400 rounded-md transition-all text-sidebar-muted absolute right-2"
                                                    >
                                                        <Trash2 size={12} />
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Footer / System Menu */}
            <div className="px-4 py-4 mt-auto border-t border-sidebar-border bg-sidebar-bg z-10">
                <button
                    onClick={onOpenSettings}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-sidebar-accent/10 hover:shadow-sm border border-transparent hover:border-sidebar-border transition-all duration-200 group text-left"
                >
                    <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-gray-100 to-gray-200 border border-gray-200 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                        <Settings size={18} className="text-gray-600" />
                    </div>
                    <div className="flex flex-col flex-1 min-w-0">
                        <span className="text-[13px] font-semibold text-sidebar-fg truncate group-hover:text-lime-600 transition-colors">Settings</span>
                        <span className="text-[11px] text-sidebar-muted truncate">Configure AI Models</span>
                    </div>
                </button>
            </div>
        </aside >
    );
};

export default SessionSidebar;
