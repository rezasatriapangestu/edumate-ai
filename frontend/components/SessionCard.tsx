/**
 * SessionCard - Reusable Session History Card
 * Professional, production-ready component
 */

'use client';

import React from 'react';
import { Clock, Trash2 } from 'lucide-react';
import { modeIcons } from '@/lib/icons';

interface SessionCardProps {
    id: number;
    mode: string;
    title: string;
    subtitle?: string;
    timestamp: string;
    isActive?: boolean;
    onClick: () => void;
    onDelete?: (e: React.MouseEvent) => void;
}

const SessionCard: React.FC<SessionCardProps> = ({
    mode,
    title,
    subtitle,
    timestamp,
    isActive = false,
    onClick,
    onDelete,
}) => {
    const ModeIcon = modeIcons[mode as keyof typeof modeIcons] || modeIcons.general_chat;

    return (
        <button
            onClick={onClick}
            className={`
        w-full px-4 py-3 rounded-lg text-left transition-all duration-200
        flex items-start gap-3 group
        ${isActive
                    ? 'bg-primary-50 border border-primary-200 shadow-sm'
                    : 'bg-white border border-neutral-200 hover:border-primary-200 hover:shadow-md'
                }
      `}
        >
            {/* Icon */}
            <div className={`
        flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center
        ${isActive ? 'bg-primary-100 text-primary-600' : 'bg-neutral-100 text-neutral-600'}
      `}>
                <ModeIcon size={20} />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
                <h4 className="font-medium text-sm text-neutral-900 truncate mb-0.5">
                    {title}
                </h4>
                {subtitle && (
                    <p className="text-xs text-neutral-500 truncate">
                        {subtitle}
                    </p>
                )}
                <div className="flex items-center gap-1 mt-1 text-xs text-neutral-400">
                    <Clock size={12} />
                    <span>{formatTimestamp(timestamp)}</span>
                </div>
            </div>

            {/* Delete Button */}
            {onDelete && (
                <button
                    onClick={onDelete}
                    className="
            flex-shrink-0 opacity-0 group-hover:opacity-100 
            transition-opacity p-1.5 rounded hover:bg-danger-50
            text-neutral-400 hover:text-danger-600
          "
                >
                    <Trash2 size={16} />
                </button>
            )}
        </button>
    );
};

function formatTimestamp(timestamp: string): string {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;

    return date.toLocaleDateString();
}

export default SessionCard;
