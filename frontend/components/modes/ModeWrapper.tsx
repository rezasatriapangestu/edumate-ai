/**
 * EduMate AI - Mode Wrapper
 * Detects content type and renders appropriate interface
 */

'use client';

import React from 'react';
import { ChatMessage } from '@/types';
import { parseQuizFromResponse, isQuizResponse } from '@/lib/quizParser';
import QuizInterface from './QuizInterface';

interface ModeWrapperProps {
    message: ChatMessage;
    mode: string;
    onRetry?: () => void;
}

const ModeWrapper: React.FC<ModeWrapperProps> = ({ message, mode, onRetry }) => {
    // Only process assistant messages
    if (message.role !== 'assistant') {
        return (
            <div className="message-bubble message-user">
                <div className="message-content">{message.content}</div>
            </div>
        );
    }

    // Check for quiz in quiz_generator mode
    if (mode === 'quiz_generator') {
        console.log('Checking for quiz in response...');
        const hasQuiz = isQuizResponse(message.content);
        console.log('Has quiz indicators:', hasQuiz);

        if (hasQuiz) {
            const quiz = parseQuizFromResponse(message.content);
            console.log('Parsed quiz:', quiz);

            if (quiz) {
                console.log('Rendering QuizInterface!');
                return <QuizInterface quiz={quiz} onRetry={onRetry} />;
            } else {
                console.log('Quiz parsing failed');
            }
        }
    }

    // Future: Add other mode-specific interfaces here
    // if (mode === 'summarizer') { return <SummarizerInterface ... /> }
    // if (mode === 'paraphraser') { return <ParaphraserInterface ... /> }
    // if (mode === 'explainer') { return <ExplainerInterface ... /> }

    // Default: render as text message
    return (
        <div className="message-bubble message-assistant">
            <div className="message-content whitespace-pre-wrap">{message.content}</div>
        </div>
    );
};

export default ModeWrapper;
