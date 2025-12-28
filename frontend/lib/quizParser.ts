/**
 * EduMate AI - Quiz Parser Utility
 * Detects and parses quiz JSON from AI responses
 */

import { Quiz } from '@/types';

/**
 * Attempts to extract and parse quiz JSON from AI response text
 * Returns null if no valid quiz JSON is found
 */
export function parseQuizFromResponse(content: string): Quiz | null {
    try {
        // Find the start of JSON object containing quiz_title
        const quizTitleIndex = content.indexOf('"quiz_title"');
        if (quizTitleIndex === -1) {
            return null;
        }

        // Find the opening brace before quiz_title
        let startIndex = quizTitleIndex;
        while (startIndex >= 0 && content[startIndex] !== '{') {
            startIndex--;
        }

        if (startIndex === -1) {
            return null;
        }

        // Extract the complete JSON object by matching braces
        let braceCount = 0;
        let endIndex = startIndex;

        for (let i = startIndex; i < content.length; i++) {
            if (content[i] === '{') braceCount++;
            if (content[i] === '}') braceCount--;

            if (braceCount === 0) {
                endIndex = i;
                break;
            }
        }

        const jsonString = content.substring(startIndex, endIndex + 1);
        const quizData = JSON.parse(jsonString);

        // Validate quiz structure
        // Validate quiz structure
        if (
            quizData.quiz_title &&
            Array.isArray(quizData.questions) &&
            quizData.questions.length > 0
        ) {
            // Fill in missing metadata if needed
            if (!quizData.total_questions) {
                quizData.total_questions = quizData.questions.length;
            }
            return quizData as Quiz;
        }

        return null;
    } catch (error) {
        console.error('Failed to parse quiz JSON:', error);
        return null;
    }
}

/**
 * Checks if content contains quiz JSON
 */
export function isQuizResponse(content: string): boolean {
    return content.includes('"quiz_title"') && content.includes('"questions"');
}

/**
 * Calculate quiz score
 */
export function calculateScore(
    quiz: Quiz,
    answers: { [questionNumber: number]: string }
): number {
    let correct = 0;

    quiz.questions.forEach((question) => {
        const userAnswer = answers[question.question_number];
        if (userAnswer === question.correct_answer) {
            correct++;
        }
    });

    return correct;
}

/**
 * Get percentage score
 */
export function getScorePercentage(correct: number, total: number): number {
    return Math.round((correct / total) * 100);
}
