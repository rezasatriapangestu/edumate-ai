'use client';

import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

export default function MathTest() {
    const testContent = `
# Math Rendering Test

## Inline Math
The formula $E = mc^2$ is Einstein's equation.

The quadratic formula is $x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}$.

## Display Math

$$
a^2 + b^2 = c^2
$$

$$
\\int_0^\\infty e^{-x^2} dx = \\frac{\\sqrt{\\pi}}{2}
$$

## More Examples

Pythagorean: $a^2 + b^2 = c^2$

Fraction: $\\frac{1}{2}$

Summation:
$$
\\sum_{n=1}^{\\infty} \\frac{1}{n^2} = \\frac{\\pi^2}{6}
$$
    `;

    return (
        <div className="min-h-screen bg-gray-50 p-8">
            <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-lg p-8">
                <h1 className="text-3xl font-bold mb-6 text-gray-900">Math Rendering Test Page</h1>
                <div className="prose prose-lg max-w-none">
                    <ReactMarkdown
                        remarkPlugins={[remarkMath]}
                        rehypePlugins={[rehypeKatex]}
                    >
                        {testContent}
                    </ReactMarkdown>
                </div>
            </div>
        </div>
    );
}
