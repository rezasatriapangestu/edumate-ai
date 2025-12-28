import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import 'katex/dist/katex.min.css'; // KaTeX CSS for math rendering
import { Check, Copy } from 'lucide-react';

interface MarkdownRendererProps {
    content: string;
    className?: string;
}

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className }) => {
    const MarkdownComponents = {
        code({ node, inline, className, children, ...props }: any) {
            const match = /language-(\w+)/.exec(className || '');
            const [copied, setCopied] = useState(false);

            const handleCopy = () => {
                navigator.clipboard.writeText(String(children));
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
            };

            if (!inline && match) {
                // Code block with syntax highlighting
                return (
                    <div className="relative group my-4">
                        <div className="flex items-center justify-between bg-gray-800 text-gray-300 px-4 py-2 rounded-t-lg text-xs font-mono">
                            <span>{match[1]}</span>
                            <button
                                onClick={handleCopy}
                                className="flex items-center gap-1 px-2 py-1 rounded hover:bg-gray-700 transition-colors"
                            >
                                {copied ? (
                                    <>
                                        <Check className="w-3 h-3" />
                                        Copied!
                                    </>
                                ) : (
                                    <>
                                        <Copy className="w-3 h-3" />
                                        Copy
                                    </>
                                )}
                            </button>
                        </div>
                        <SyntaxHighlighter
                            style={vscDarkPlus}
                            language={match[1]}
                            PreTag="div"
                            className="!mt-0 !rounded-t-none !rounded-b-lg"
                            customStyle={{
                                margin: 0,
                                borderTopLeftRadius: 0,
                                borderTopRightRadius: 0,
                                maxWidth: '100%',
                                overflowX: 'auto',
                            }}
                            {...props}
                        >
                            {String(children).replace(/\n$/, '')}
                        </SyntaxHighlighter>
                    </div>
                );
            } else {
                // Inline code
                return (
                    <code
                        className="bg-gray-100 text-gray-800 px-1.5 py-0.5 rounded text-sm font-mono break-all"
                        {...props}
                    >
                        {children}
                    </code>
                );
            }
        },
        pre({ children }: any) {
            // Just return children to avoid double wrapping
            return <>{children}</>;
        },
        // Basic HTML element styling to match prose
        p({ children }: any) {
            return <p className="mb-4 last:mb-0 leading-relaxed">{children}</p>;
        },
        ul({ children }: any) {
            return <ul className="list-disc pl-6 mb-4 space-y-1">{children}</ul>;
        },
        ol({ children }: any) {
            return <ol className="list-decimal pl-6 mb-4 space-y-1">{children}</ol>;
        },
        li({ children }: any) {
            return <li className="mb-1">{children}</li>;
        },
        h1({ children }: any) {
            return <h1 className="text-2xl font-bold mb-4 mt-6 first:mt-0">{children}</h1>;
        },
        h2({ children }: any) {
            return <h2 className="text-xl font-bold mb-3 mt-5">{children}</h2>;
        },
        h3({ children }: any) {
            return <h3 className="text-lg font-semibold mb-2 mt-4">{children}</h3>;
        },
        blockquote({ children }: any) {
            return <blockquote className="border-l-4 border-gray-300 pl-4 py-1 my-4 italic text-gray-600 bg-gray-50 rounded-r">{children}</blockquote>;
        },
        table({ children }: any) {
            return <div className="overflow-x-auto my-4"><table className="min-w-full divide-y divide-gray-200 border border-gray-200 rounded-lg">{children}</table></div>;
        },
        th({ children }: any) {
            return <th className="px-3 py-2 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-gray-200">{children}</th>;
        },
        td({ children }: any) {
            return <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500 border-b border-gray-200">{children}</td>;
        },
        a({ href, children }: any) {
            return <a href={href} className="text-blue-600 hover:underline" target="_blank" rel="noopener noreferrer">{children}</a>;
        }
    };

    return (
        <div className={`prose prose-sm md:prose-base max-w-none text-gray-800 ${className}`}>
            <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkMath]}
                rehypePlugins={[rehypeKatex]}
                components={MarkdownComponents}
            >
                {content}
            </ReactMarkdown>
        </div>
    );
};

export default MarkdownRenderer;
