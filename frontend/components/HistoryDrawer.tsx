/**
 * HistoryDrawer - Premium Slide-over History Interface
 * Handles displaying history items in a glass-morphism drawer
 */

'use client';

import React, { useEffect } from 'react';
import { X, Search, Calendar, ChevronRight } from 'lucide-react';

interface HistoryItem {
    id?: string | number;
    title: string;
    subtitle?: string;
    timestamp?: string | Date;
    data?: any; // Original full data object
}

interface HistoryDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    items: HistoryItem[];
    onSelect: (item: HistoryItem, index: number) => void;
    selectedIndex?: number;
    emptyMessage?: string;
}

const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
    isOpen,
    onClose,
    title = 'History',
    items,
    onSelect,
    selectedIndex,
    emptyMessage = 'No history available'
}) => {
    // Prevent body scroll when drawer is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isOpen]);

    // Close on escape key
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [onClose]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex justify-end">
            {/* Backdrop / Overlay */}
            <div
                className="absolute inset-0 bg-black/20 backdrop-blur-sm transition-opacity duration-300 animate-fade-in"
                onClick={onClose}
            />

            {/* Drawer Panel */}
            <div className="relative w-full max-w-md h-full bg-white/95 backdrop-blur-xl border-l border-white/50 shadow-2xl animate-slideInRight transform transition-transform duration-300 flex flex-col">

                {/* Header */}
                <div className="flex items-center justify-between px-6 py-6 border-b border-gray-100/50 bg-white/40">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900 tracking-tight">{title}</h2>
                        <p className="text-xs text-gray-400 font-medium uppercase tracking-wider mt-1">Timeline</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="group p-2 rounded-xl bg-white/50 border border-transparent hover:border-gray-200 hover:bg-white text-gray-400 hover:text-gray-600 transition-all shadow-sm hover:shadow-md"
                    >
                        <X size={20} className="group-hover:scale-110 transition-transform" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                    {items.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-center p-8 text-gray-400">
                            <HistoryIcon className="w-12 h-12 mb-3 opacity-20" />
                            <p>{emptyMessage}</p>
                        </div>
                    ) : (
                        items.map((item, index) => (
                            <div
                                key={index}
                                onClick={() => {
                                    onSelect(item, index);
                                    onClose();
                                }}
                                className={`
                                    group relative p-5 rounded-2xl border transition-all cursor-pointer hover:shadow-xl hover:-translate-y-1 duration-300
                                    ${selectedIndex === index
                                        ? 'bg-gradient-to-br from-lime-50 to-emerald-50 border-lime-400/50 shadow-lg shadow-lime-500/10 ring-1 ring-lime-500/20'
                                        : 'bg-white border-gray-200 shadow-sm hover:border-lime-300 hover:shadow-lime-500/5'
                                    }
                                `}
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <h3 className={`font-bold text-base line-clamp-2 leading-snug ${selectedIndex === index ? 'text-lime-900' : 'text-gray-800 group-hover:text-gray-900'}`}>
                                        {item.title}
                                    </h3>
                                    {item.timestamp && (
                                        <div className={`px-2 py-1 rounded-lg text-[10px] uppercase font-bold tracking-wider shrink-0 ml-3 transition-colors ${selectedIndex === index ? 'bg-lime-100 text-lime-700' : 'bg-gray-100 text-gray-500 group-hover:bg-lime-50 group-hover:text-lime-600'}`}>
                                            {formatDate(item.timestamp)}
                                        </div>
                                    )}
                                </div>

                                {item.subtitle && (
                                    <p className={`text-sm line-clamp-2 pr-6 leading-relaxed ${selectedIndex === index ? 'text-lime-700' : 'text-gray-500 group-hover:text-gray-600'}`}>
                                        {item.subtitle}
                                    </p>
                                )}

                                <div className={`
                                    absolute right-4 top-1/2 -translate-y-1/2 opacity-0 -translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300
                                    ${selectedIndex === index ? 'text-lime-600' : 'text-lime-400'}
                                `}>
                                    <ChevronRight size={20} />
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Footer / Stats */}
                <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 text-xs text-center text-gray-400 font-medium uppercase tracking-widest">
                    {items.length} Items stored
                </div>
            </div>
        </div>
    );
};

// Helper for date formatting
function formatDate(date: string | Date): string {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString();
}

// Simple fallback icon if needed, though we imported specific ones
const HistoryIcon = ({ className }: { className?: string }) => (
    <svg
        className={className}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
    >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

export default HistoryDrawer;
