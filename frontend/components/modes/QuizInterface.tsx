/**
 * EduMate AI - Interactive Quiz Interface
 * Improved layout and explanations
 */

'use client';

import React, { useState } from 'react';
import { QuizInterfaceProps, QuizResult } from '@/types';
import { calculateScore, getScorePercentage } from '@/lib/quizParser';
import MarkdownRenderer from '../MarkdownRenderer';

const QuizInterface: React.FC<QuizInterfaceProps> = ({ quiz, onRetry, onNewQuiz }) => {
    const [answers, setAnswers] = useState<{ [questionNumber: number]: string }>({});
    const [result, setResult] = useState<QuizResult | null>(null);

    // Reset state when quiz changes (e.g. New Quiz generated)
    React.useEffect(() => {
        setAnswers({});
        setResult(null);
    }, [quiz]);

    const handleAnswerSelect = (questionNumber: number, answer: string) => {
        if (result) return; // Can't change after submission

        setAnswers(prev => ({
            ...prev,
            [questionNumber]: answer
        }));
    };

    const handleSubmit = () => {
        const score = calculateScore(quiz, answers);
        setResult({
            score,
            totalQuestions: quiz.total_questions,
            answers,
            isSubmitted: true
        });
    };

    const handleRetry = () => {
        setAnswers({});
        setResult(null);
        onRetry?.();
    };

    const allAnswered = Object.keys(answers).length === quiz.total_questions;
    const percentage = result ? getScorePercentage(result.score, result.totalQuestions) : 0;

    return (
        <div className="w-full">
            {/* Quiz Header - Compact */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 mb-5 shadow-sm">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">
                            <span className="bg-gray-100 px-2 py-0.5 rounded text-gray-500">Quiz</span>
                            <span>•</span>
                            <span>{quiz.total_questions} Questions</span>
                        </div>
                        <h2 className="text-xl font-bold text-gray-900 leading-tight">{quiz.quiz_title}</h2>
                    </div>

                    {result ? (
                        <div className="flex items-center gap-4 bg-gray-50 px-4 py-2 rounded-xl border border-gray-100">
                            <div className="text-right">
                                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Score</p>
                                <p className="text-sm font-bold text-gray-900">{result.score}/{result.totalQuestions}</p>
                            </div>
                            <div className={`text-3xl font-black ${percentage >= 70 ? 'text-emerald-500' : percentage >= 50 ? 'text-yellow-500' : 'text-red-500'}`}>
                                {percentage}%
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2 bg-gray-50/50 px-3 py-1.5 rounded-lg border border-gray-100">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span className="text-xs font-bold text-gray-600">In Progress</span>
                        </div>
                    )}
                </div>

                {/* Progress Bar - Slimmer */}
                {!result && (
                    <div className="mt-1">
                        <div className="flex items-center justify-between text-xs font-medium text-gray-500 mb-1">
                            <span>Progress</span>
                            <span>{Object.keys(answers).length} of {quiz.total_questions} answered</span>
                        </div>
                        <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-lime-500 to-emerald-500 transition-all duration-300 rounded-full"
                                style={{ width: `${(Object.keys(answers).length / quiz.total_questions) * 100}%` }}
                            ></div>
                        </div>
                    </div>
                )}

                {/* Action Buttons (Top) - Compact */}
                {result && (
                    <div className="flex flex-col sm:flex-row gap-3 mt-4 pt-3 border-t border-gray-100">
                        <button onClick={handleRetry} className="flex items-center justify-center gap-2 px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-bold hover:bg-black transition-colors w-full sm:w-auto">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            Try Again
                        </button>
                        {onNewQuiz && (
                            <button onClick={onNewQuiz} className="flex items-center justify-center gap-2 px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg text-sm font-bold hover:bg-gray-50 transition-colors w-full sm:w-auto">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                                New Quiz (Same Topic)
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* Questions List */}
            <div className="space-y-4 mb-6">
                {quiz.questions.map((question) => {
                    const userAnswer = answers[question.question_number];
                    const isCorrect = result && userAnswer === question.correct_answer;
                    const isWrong = result && userAnswer && userAnswer !== question.correct_answer;
                    const showResult = result !== null;

                    return (
                        <div
                            key={question.question_number}
                            className={`bg-white rounded-xl border transition-all duration-200 overflow-hidden ${isCorrect ? 'border-emerald-200 ring-1 ring-emerald-500/20' :
                                isWrong ? 'border-red-200 ring-1 ring-red-500/20' :
                                    'border-gray-200 shadow-sm hover:border-gray-300'
                                }`}
                        >
                            {/* Question Header & Body */}
                            <div className="p-5">
                                <div className="flex items-start gap-4">
                                    {/* Number Badge */}
                                    <div className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm ${isCorrect ? 'bg-emerald-100 text-emerald-700' :
                                        isWrong ? 'bg-red-100 text-red-700' :
                                            'bg-gray-100 text-gray-600'
                                        }`}>
                                        {showResult ? (isCorrect ? '✓' : '✗') : question.question_number}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-2">
                                            {question.difficulty && (
                                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${question.difficulty === 'easy' ? 'bg-emerald-50 text-emerald-600' :
                                                    question.difficulty === 'medium' ? 'bg-yellow-50 text-yellow-600' :
                                                        'bg-red-50 text-red-600'
                                                    }`}>
                                                    {question.difficulty}
                                                </span>
                                            )}
                                            {showResult && (
                                                <span className={`text-[10px] font-bold uppercase tracking-wider ${isCorrect ? 'text-emerald-600' : 'text-red-600'
                                                    }`}>
                                                    {isCorrect ? 'Correct Answer' : 'Incorrect'}
                                                </span>
                                            )}
                                        </div>

                                        <div className="text-gray-800 font-medium leading-relaxed text-base">
                                            <MarkdownRenderer content={question.question_text} className="prose-sm max-w-none text-gray-800" />
                                        </div>
                                    </div>
                                </div>

                                {/* Options Grid */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-5 ml-0 md:ml-12">
                                    {Object.entries(question.options).map(([key, value]) => {
                                        const isSelected = userAnswer === key;
                                        const isCorrectOption = key === question.correct_answer;
                                        const showAsCorrect = showResult && isCorrectOption;
                                        const showAsWrong = showResult && isSelected && !isCorrectOption;

                                        return (
                                            <button
                                                key={key}
                                                onClick={() => handleAnswerSelect(question.question_number, key)}
                                                disabled={!!result}
                                                className={`
                                                    relative w-full text-left p-3 pl-10 rounded-lg border transition-all text-sm
                                                    ${showAsCorrect ? 'border-emerald-500 bg-emerald-50/50' :
                                                        showAsWrong ? 'border-red-500 bg-red-50/50' :
                                                            isSelected ? 'border-lime-500 bg-lime-50/50 ring-1 ring-lime-500/20' :
                                                                'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                                                    } 
                                                    ${result ? 'cursor-default' : 'cursor-pointer'}
                                                `}
                                            >
                                                {/* Option Bullet/Indicator */}
                                                <div className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full border flex items-center justify-center transition-colors
                                                    ${showAsCorrect ? 'border-emerald-500 bg-emerald-500 text-white' :
                                                        showAsWrong ? 'border-red-500 bg-red-500 text-white' :
                                                            isSelected ? 'border-lime-500 bg-lime-500' :
                                                                'border-gray-300 bg-white'
                                                    }
                                                `}>
                                                    {showAsCorrect && <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                                                    {showAsWrong && <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>}
                                                    {isSelected && !showResult && <div className="w-2 h-2 bg-white rounded-full" />}
                                                </div>

                                                <div className="flex items-center gap-2">
                                                    <span className={`font-bold text-xs ${showAsCorrect ? 'text-emerald-700' : showAsWrong ? 'text-red-700' : isSelected ? 'text-lime-700' : 'text-gray-400'}`}>
                                                        {key}.
                                                    </span>
                                                    <span className={`${showAsCorrect ? 'text-emerald-900 font-medium' :
                                                        showAsWrong ? 'text-red-900 font-medium' :
                                                            isSelected ? 'text-gray-900 font-medium' :
                                                                'text-gray-600'
                                                        }`}>
                                                        {value}
                                                    </span>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>

                                {/* Explanation */}
                                {showResult && (question.explanation || isWrong) && (
                                    <div className="mt-4 ml-0 md:ml-12 p-4 bg-blue-50/50 border border-blue-100 rounded-lg">
                                        <div className="flex items-start gap-3">
                                            <div className="p-1.5 bg-blue-100 rounded-md text-blue-600 mt-0.5">
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                            </div>
                                            <div className="text-sm">
                                                <h4 className="font-bold text-blue-900 text-xs uppercase tracking-wider mb-1">Explanation</h4>
                                                <div className="text-blue-800 leading-relaxed markdown-content">
                                                    <MarkdownRenderer content={question.explanation || 'No explanation provided.'} className="prose-sm text-blue-900" />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Submit Button (Not sticky) */}
            {/* Submit Button (Float at bottom if long) */}
            {!result && (
                <div className="sticky bottom-6 bg-white/80 backdrop-blur-md rounded-xl border border-gray-200/50 p-3 shadow-lg z-10">
                    <button
                        onClick={handleSubmit}
                        disabled={!allAnswered}
                        className="w-full py-3 bg-gradient-to-r from-gray-900 to-black hover:from-black hover:to-gray-900 text-white rounded-lg font-bold shadow-md hover:shadow-lg transition-all transform active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
                    >
                        {allAnswered ? (
                            <>
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                                Submit Quiz
                            </>
                        ) : (
                            <span className="text-gray-300">
                                Answer all questions to submit ({Object.keys(answers).length}/{quiz.total_questions})
                            </span>
                        )}
                    </button>
                </div>
            )}
        </div>
    );
};

export default QuizInterface;
