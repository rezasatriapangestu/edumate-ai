/**
 * EduMate AI - Professional Mode Selector (Enhanced)
 * Modern dropdown with refined styling and animations
 */

'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ToolsSelectorProps } from '@/types';
import { MessageCircle, Target, BookOpen, PenTool, GraduationCap, ChevronDown, Check, Sparkles } from 'lucide-react';

const modeIcons = {
    general_chat: MessageCircle,
    quiz_generator: Target,
    summarizer: BookOpen,
    paraphraser: PenTool,
    explainer: GraduationCap
};

const modeColors = {
    general_chat: 'text-primary-600 bg-primary-50',
    quiz_generator: 'text-amber-600 bg-amber-50',
    summarizer: 'text-emerald-600 bg-emerald-50',
    paraphraser: 'text-violet-600 bg-violet-50',
    explainer: 'text-blue-600 bg-blue-50'
};

interface ModeSelectorProps extends ToolsSelectorProps {
    align?: 'left' | 'right';
}

const ModeSelector: React.FC<ModeSelectorProps> = ({ currentMode, onModeChange, modes, align = 'left' }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const modeKeys = Object.keys(modes);
    const currentModeData = modes[currentMode];
    const CurrentIcon = modeIcons[currentMode as keyof typeof modeIcons];
    const currentColor = modeColors[currentMode as keyof typeof modeColors] || 'text-neutral-600 bg-neutral-100';

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    const handleModeSelect = (modeKey: string) => {
        onModeChange(modeKey);
        setIsOpen(false);
    };

    return (
        <div className="relative" ref={dropdownRef}>
            {/* Trigger Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`
                    w-full flex items-center gap-3 px-3 py-2.5 bg-sidebar-bg border border-sidebar-border
                    rounded-xl hover:bg-sidebar-accent/10 transition-all duration-200
                    ${isOpen ? 'border-primary-300 shadow-md ring-2 ring-primary-100' : ''}
                `}
            >
                <div className={`p-1.5 rounded-lg ${currentColor}`}>
                    {CurrentIcon && <CurrentIcon size={18} />}
                </div>
                <div className="flex-1 text-left min-w-0">
                    <span className="block font-semibold text-sidebar-fg text-sm truncate">
                        {currentModeData?.name || 'Select Mode'}
                    </span>
                </div>
                <ChevronDown
                    size={16}
                    className={`text-sidebar-muted transition-transform duration-200 flex-shrink-0 ${isOpen ? 'rotate-180' : ''}`}
                />
            </button>

            {/* Floating Dropdown Menu */}
            {isOpen && (
                <div className={`absolute top-full mt-2 w-full md:w-[340px] min-w-[240px] bg-white rounded-2xl border border-neutral-200 shadow-2xl z-50 overflow-hidden animate-scaleIn ${align === 'right' ? 'right-0' : 'left-0'}`}>
                    {/* Header */}
                    <div className="px-4 py-3 bg-gradient-to-r from-lime-50 to-transparent border-b border-neutral-100">
                        <div className="flex items-center gap-2">
                            <Sparkles size={14} className="text-lime-500" />
                            <span className="text-xs font-semibold text-lime-700 uppercase tracking-wider">
                                AI Tools
                            </span>
                        </div>
                    </div>

                    {/* Options */}
                    <div className="p-2 max-h-[400px] overflow-y-auto">
                        {modeKeys.map((modeKey) => {
                            const mode = modes[modeKey];
                            const isActive = currentMode === modeKey;
                            const Icon = modeIcons[modeKey as keyof typeof modeIcons];
                            const colorClass = modeColors[modeKey as keyof typeof modeColors] || 'text-neutral-600 bg-neutral-100';

                            return (
                                <button
                                    key={modeKey}
                                    onClick={() => handleModeSelect(modeKey)}
                                    className={`
                                        w-full flex items-start gap-3 px-3 py-3 rounded-xl transition-all duration-200 text-left
                                        ${isActive
                                            ? 'bg-lime-50 border-2 border-lime-200'
                                            : 'hover:bg-neutral-50 border-2 border-transparent'
                                        }
                                    `}
                                >
                                    <div className={`flex-shrink-0 p-2 rounded-xl ${colorClass}`}>
                                        {Icon && <Icon size={20} />}
                                    </div>
                                    <div className="flex-1 min-w-0 pt-0.5">
                                        <div className="flex items-center gap-2">
                                            <span className="font-semibold text-sm text-neutral-900">
                                                {mode.name}
                                            </span>
                                            {isActive && (
                                                <span className="px-1.5 py-0.5 bg-lime-100 text-lime-700 text-[10px] font-bold rounded uppercase">
                                                    Active
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-neutral-500 mt-0.5 line-clamp-2">
                                            {mode.description}
                                        </p>
                                    </div>
                                    {isActive && (
                                        <div className="flex-shrink-0 pt-0.5">
                                            <Check size={18} className="text-lime-600" strokeWidth={2.5} />
                                        </div>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ModeSelector;
