/**
 * HistoryViewerLayout - Container for viewing historical sessions
 * Professional layout with navigation and actions
 */

'use client';

import React from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';

interface HistoryViewerLayoutProps {
    title: string;
    onBack: () => void;
    actions?: React.ReactNode;
    navigation?: {
        onPrevious?: () => void;
        onNext?: () => void;
        currentIndex?: number;
        total?: number;
    };
    children: React.ReactNode;
}

const HistoryViewerLayout: React.FC<HistoryViewerLayoutProps> = ({
    title,
    onBack,
    actions,
    navigation,
    children,
}) => {
    return (
        <div className="h-full flex flex-col">
            {/* Header */}
            <div className="flex-shrink-0 bg-white border-b border-neutral-200 px-4 py-3 shadow-sm z-10 sticky top-0">
                <div className="flex items-center justify-between gap-4">
                    {/* Left: Back Button + Title */}
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                        <button
                            onClick={onBack}
                            className="
                flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg
                text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100
                transition-colors text-xs font-medium border border-transparent hover:border-neutral-200
              "
                        >
                            <ArrowLeft size={14} />
                            <span>Back</span>
                        </button>

                        <div className="h-5 w-px bg-neutral-200 flex-shrink-0" />

                        <h2 className="text-base font-bold text-neutral-800 truncate leading-tight">
                            {title}
                        </h2>
                    </div>

                    {/* Center: Navigation (Inline) */}
                    {navigation && navigation.total && navigation.total > 1 && (
                        <div className="hidden md:flex items-center gap-1 bg-neutral-100/50 p-1 rounded-lg border border-neutral-100">
                            <button
                                onClick={navigation.onPrevious}
                                disabled={!navigation.onPrevious}
                                className="
                    p-1 rounded-md hover:bg-white hover:shadow-sm text-neutral-500 hover:text-neutral-700
                    disabled:opacity-30 disabled:hover:shadow-none disabled:hover:bg-transparent
                    transition-all
                  "
                            >
                                <ChevronLeft size={16} />
                            </button>

                            <span className="text-xs font-semibold text-neutral-600 px-2 min-w-[3rem] text-center">
                                {navigation.currentIndex! + 1} / {navigation.total}
                            </span>

                            <button
                                onClick={navigation.onNext}
                                disabled={!navigation.onNext}
                                className="
                    p-1 rounded-md hover:bg-white hover:shadow-sm text-neutral-500 hover:text-neutral-700
                    disabled:opacity-30 disabled:hover:shadow-none disabled:hover:bg-transparent
                    transition-all
                  "
                            >
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    )}

                    {/* Right: Actions */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                        {actions}
                    </div>
                </div>

                {/* Mobile Navigation (Only visible on small screens) */}
                {navigation && navigation.total && navigation.total > 1 && (
                    <div className="md:hidden flex items-center justify-between mt-3 pt-3 border-t border-neutral-100">
                        <button
                            onClick={navigation.onPrevious}
                            disabled={!navigation.onPrevious}
                            className="text-xs font-medium text-neutral-500 disabled:opacity-30"
                        >
                            Previous
                        </button>
                        <span className="text-xs font-semibold text-neutral-600">
                            {navigation.currentIndex! + 1} of {navigation.total}
                        </span>
                        <button
                            onClick={navigation.onNext}
                            disabled={!navigation.onNext}
                            className="text-xs font-medium text-neutral-500 disabled:opacity-30"
                        >
                            Next
                        </button>
                    </div>
                )}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto bg-neutral-50">
                {children}
            </div>
        </div>
    );
};

export default HistoryViewerLayout;
