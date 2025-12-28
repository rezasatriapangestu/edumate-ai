/**
 * EduMate AI - File Upload (Enhanced)
 * Professional upload component with drag & drop
 */

'use client';

import React, { useRef, useState } from 'react';
import { Upload, File, X } from 'lucide-react';
import { FileUploadProps } from '@/types';
import { toast } from '@/lib/notifications';

const FileUpload: React.FC<FileUploadProps> = ({
    onFileSelect,
    acceptedTypes = '.jpg,.jpeg,.png,.webp,.gif,.bmp,.pdf,.txt,.md,.doc,.docx'
}) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isDragging, setIsDragging] = useState(false);

    const handleClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            validateAndSelect(file);
        }
        e.target.value = '';
    };

    const validateAndSelect = (file: File) => {
        if (file.size > 10 * 1024 * 1024) {
            toast.warning('File size must be less than 10MB');
            return;
        }
        onFileSelect(file);
        toast.success(`${file.name} uploaded`);
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) {
            validateAndSelect(file);
        }
    };

    return (
        <>
            <input
                ref={fileInputRef}
                type="file"
                accept={acceptedTypes}
                onChange={handleFileChange}
                className="hidden"
            />
            <button
                onClick={handleClick}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`
                    inline-flex items-center gap-2 px-4 py-2.5 border-2 border-dashed 
                    rounded-xl transition-all duration-200 text-sm font-medium
                    ${isDragging
                        ? 'border-green-400 bg-green-50 text-green-700'
                        : 'border-neutral-300 hover:border-green-300 hover:bg-neutral-50 text-neutral-600'
                    }
                `}
            >
                <Upload size={18} className={isDragging ? 'text-green-500 animate-bounce' : ''} />
                <span>Upload File</span>
            </button>
        </>
    );
};

export default FileUpload;
