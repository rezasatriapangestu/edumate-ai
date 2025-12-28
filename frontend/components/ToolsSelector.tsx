/**
 * EduMate AI - Tools Selector
 * Clean dropdown-style selector
 */

'use client';

import React from 'react';
import { ToolsSelectorProps } from '@/types';

const ToolsSelector: React.FC<ToolsSelectorProps> = ({ currentMode, onModeChange, modes }) => {
    const modeKeys = Object.keys(modes);
    const currentModeData = modes[currentMode];

    return (
        <div className="relative">
            <select
                value={currentMode}
                onChange={(e) => onModeChange(e.target.value)}
                className="appearance-none bg-white border border-gray-200 rounded-lg px-4 py-2 pr-10 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-lime-500 cursor-pointer"
            >
                {modeKeys.map((modeKey) => (
                    <option key={modeKey} value={modeKey}>
                        {modes[modeKey].name}
                    </option>
                ))}
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </div>
        </div>
    );
};

export default ToolsSelector;
