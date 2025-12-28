/**
 * Empty State Component
 * Reusable component for empty states across the application
 */

'use client';

import React, { ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
    icon?: LucideIcon;
    title: string;
    description?: string;
    action?: ReactNode;
    className?: string;
}

const EmptyState: React.FC<EmptyStateProps> = ({
    icon: Icon,
    title,
    description,
    action,
    className = '',
}) => {
    return (
        <div className={`flex flex-col items-center justify-center py-12 px-6 text-center ${className}`}>
            {Icon && (
                <div className="w-16 h-16 bg-neutral-100 rounded-full flex items-center justify-center mb-4">
                    <Icon className="w-8 h-8 text-neutral-400" />
                </div>
            )}

            <h3 className="text-lg font-semibold text-neutral-900 mb-2">
                {title}
            </h3>

            {description && (
                <p className="text-sm text-neutral-600 max-w-md mb-6">
                    {description}
                </p>
            )}

            {action && (
                <div>
                    {action}
                </div>
            )}
        </div>
    );
};

export default EmptyState;
