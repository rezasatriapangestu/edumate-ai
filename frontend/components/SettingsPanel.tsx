/**
 * EduMate AI - Settings Panel
 * Modern settings modal with auto-detect models
 */

'use client';

import React, { useState, useEffect } from 'react';
import { X, Sparkles, Cpu, Key, AlertCircle, RefreshCw, Check } from 'lucide-react';
import { SettingsPanelProps, AIConfig } from '@/types';
import api from '@/lib/api';
import { toast } from '@/lib/notifications';

const SettingsPanel: React.FC<SettingsPanelProps> = ({ isOpen, onClose, onSettingsChange }) => {
    const [config, setConfig] = useState<AIConfig | null>(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [detectingModels, setDetectingModels] = useState(false);

    const [provider, setProvider] = useState('ollama');
    const [ollamaModel, setOllamaModel] = useState('llama3.2');
    const [ollamaUrl, setOllamaUrl] = useState('http://localhost:11434');
    const [geminiApiKey, setGeminiApiKey] = useState('');
    const [geminiModel, setGeminiModel] = useState('gemini-1.5-flash');
    const [groqApiKey, setGroqApiKey] = useState('');
    const [groqModel, setGroqModel] = useState('llama3-70b-8192');
    const [autoSwitch, setAutoSwitch] = useState(true);
    const [availableModels, setAvailableModels] = useState<string[]>([]);
    const [availableGroqModels, setAvailableGroqModels] = useState<string[]>([]);
    const [availableGeminiModels, setAvailableGeminiModels] = useState<string[]>([]);
    const [detectingGroq, setDetectingGroq] = useState(false);
    const [detectingGemini, setDetectingGemini] = useState(false);

    useEffect(() => {
        if (isOpen) {
            loadConfig();
        }
    }, [isOpen]);

    const loadConfig = async () => {
        setLoading(true);
        try {
            const data = await api.config.getAIConfig();
            setConfig(data);
            setProvider(data.ai_provider);
            setOllamaModel(data.ollama.model);
            setOllamaUrl(data.ollama.url);
            setGeminiModel(data.gemini.model);
            if (data.groq) {
                setGroqModel(data.groq.model);
            }
            setAutoSwitch(data.auto_switch);

            // Auto-detect models on load
            if (data.ai_provider === 'ollama') {
                detectOllamaModels();
            } else if (data.ai_provider === 'groq') {
                detectGroqModels(data.groq?.model);
            } else if (data.ai_provider === 'gemini') {
                detectGeminiModels(data.gemini?.model);
            }
        } catch (error) {
            console.error('Failed to load config:', error);
        } finally {
            setLoading(false);
        }
    };

    const detectOllamaModels = async () => {
        setDetectingModels(true);
        try {
            const response = await fetch(`${ollamaUrl}/api/tags`);
            const data = await response.json();

            if (data.models && Array.isArray(data.models)) {
                const modelNames = data.models.map((m: any) => m.name);
                setAvailableModels(modelNames);

                if (modelNames.length > 0) {
                    toast.success(`Found ${modelNames.length} installed model(s)`);
                } else {
                    toast.info('No models found. Install models using: ollama pull <model>');
                }
            }
        } catch (error) {
            console.error('Failed to detect models:', error);
            toast.error('Could not connect to Ollama. Make sure it\'s running.');
            setAvailableModels([]);
        } finally {
            setDetectingModels(false);
        }
    };

    const detectGroqModels = async (savedModel?: string) => {
        setDetectingGroq(true);
        try {
            const data = await api.config.getGroqModels();
            if (data.models && Array.isArray(data.models)) {
                setAvailableGroqModels(data.models);
                if (data.models.length > 0) {
                    toast.success(`Found ${data.models.length} Groq models`);
                    // Use saved model if available and valid, otherwise fallback
                    const targetModel = savedModel || groqModel;

                    // If current/saved model is invalid/empty, set to first available
                    if (!targetModel || !data.models.includes(targetModel)) {
                        // Only override if the saved model isn't in the list
                        // If savedModel was passed but not found, we still might want to keep it or warn? 
                        // For now, if not found, default to first content
                        setGroqModel(data.models[0]);
                    } else if (savedModel) {
                        setGroqModel(savedModel);
                    }
                }
            }
        } catch (error) {
            console.error('Failed to detect Groq models:', error);
            // Fallback to static list if API fails
            const defaults = ["llama3-70b-8192", "mixtral-8x7b-32768", "gemma-7b-it"];
            setAvailableGroqModels(prev => prev.length > 0 ? prev : defaults);
        } finally {
            setDetectingGroq(false);
        }
    };

    const detectGeminiModels = async (savedModel?: string) => {
        setDetectingGemini(true);
        try {
            const data = await api.config.getGeminiModels();
            if (data.models && Array.isArray(data.models)) {
                setAvailableGeminiModels(data.models);
                if (data.models.length > 0) {
                    toast.success(`Found ${data.models.length} Gemini models`);

                    const targetModel = savedModel || geminiModel;

                    // If current/saved model is invalid/empty, set to first available
                    if (!targetModel || !data.models.includes(targetModel)) {
                        setGeminiModel(data.models[0]);
                    } else if (savedModel) {
                        setGeminiModel(savedModel);
                    }
                }
            }
        } catch (error) {
            console.error('Failed to detect Gemini models:', error);
            const defaults = ["gemini-1.5-flash", "gemini-1.5-pro", "gemini-pro", "gemini-2.0-flash-exp"];
            setAvailableGeminiModels(prev => prev.length > 0 ? prev : defaults);
        } finally {
            setDetectingGemini(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await api.config.updateAIConfig({
                provider,
                ollama_model: ollamaModel,
                ollama_url: ollamaUrl,
                gemini_api_key: geminiApiKey || undefined,
                gemini_model: geminiModel,
                groq_api_key: groqApiKey || undefined,
                groq_model: groqModel,
                auto_switch: autoSwitch,
            });
            toast.success('Settings saved successfully!');
            if (onSettingsChange) onSettingsChange();
            onClose();
        } catch (error: any) {
            console.error('Failed to save config:', error);
            toast.error('Failed to save: ' + error.message);
        } finally {
            setSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fadeIn" onClick={onClose}>
            <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-slideUp" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">Settings</h2>
                        <p className="text-sm text-gray-500 mt-1">Manage your AI preferences and configuration</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                        <X className="w-6 h-6 text-gray-500" />
                    </button>
                </div>

                {loading ? (
                    <div className="flex-1 flex items-center justify-center p-12">
                        <div className="text-center">
                            <div className="w-12 h-12 border-4 border-lime-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                            <p className="text-sm text-gray-600">Loading settings...</p>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Content */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-8">
                            {/* AI Provider Section */}
                            <div className="space-y-4">
                                <div className="flex items-center gap-3 pb-3 border-b border-gray-100">
                                    <div className="w-10 h-10 bg-gradient-to-br from-lime-500 to-green-500 rounded-xl flex items-center justify-center shadow-lg shadow-lime-500/20">
                                        <Sparkles className="w-5 h-5 text-white" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900">AI Provider</h3>
                                        <p className="text-xs text-gray-500">Choose your preferred AI backend</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        onClick={() => {
                                            setProvider('ollama');
                                            detectOllamaModels();
                                        }}
                                        className={`
                                            relative p-4 rounded-xl border-2 transition-all duration-200
                                            ${provider === 'ollama'
                                                ? 'border-lime-500 bg-lime-50 shadow-lg shadow-lime-500/10'
                                                : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-md'
                                            }
                                        `}
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="font-semibold text-gray-900">Ollama</span>
                                            {provider === 'ollama' && (
                                                <div className="w-5 h-5 bg-lime-500 rounded-full flex items-center justify-center">
                                                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                    </svg>
                                                </div>
                                            )}
                                        </div>
                                        <p className="text-xs text-gray-500 text-left">Local AI model</p>
                                    </button>

                                    <button
                                        onClick={() => {
                                            setProvider('gemini');
                                            // Pass current model to avoid reset loop if re-clicking
                                            detectGeminiModels(geminiModel);
                                        }}
                                        className={`
                                            relative p-4 rounded-xl border-2 transition-all duration-200
                                            ${provider === 'gemini'
                                                ? 'border-lime-500 bg-lime-50 shadow-lg shadow-lime-500/10'
                                                : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-md'
                                            }
                                        `}
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="font-semibold text-gray-900">Gemini</span>
                                            {provider === 'gemini' && (
                                                <div className="w-5 h-5 bg-lime-500 rounded-full flex items-center justify-center">
                                                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                    </svg>
                                                </div>
                                            )}
                                        </div>
                                        <p className="text-xs text-gray-500 text-left">Google AI</p>
                                    </button>

                                    <button
                                        onClick={() => {
                                            setProvider('groq');
                                            detectGroqModels(groqModel);
                                        }}
                                        className={`
                                            relative p-4 rounded-xl border-2 transition-all duration-200
                                            ${provider === 'groq'
                                                ? 'border-lime-500 bg-lime-50 shadow-lg shadow-lime-500/10'
                                                : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-md'
                                            }
                                        `}
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="font-semibold text-gray-900">Groq Cloud</span>
                                            {provider === 'groq' && (
                                                <div className="w-5 h-5 bg-lime-500 rounded-full flex items-center justify-center">
                                                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                    </svg>
                                                </div>
                                            )}
                                        </div>
                                        <p className="text-xs text-gray-500 text-left">Ultra Fast AI</p>
                                    </button>
                                </div>
                            </div>

                            {/* Model Selection */}
                            {provider === 'ollama' && (
                                <div className="space-y-4">
                                    <div className="flex items-center gap-3 pb-3 border-b border-gray-100">
                                        <div className="w-10 h-10 bg-gradient-to-br from-lime-500 to-green-500 rounded-xl flex items-center justify-center shadow-lg shadow-lime-500/20">
                                            <Cpu className="w-5 h-5 text-white" />
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-lg font-semibold text-gray-900">Ollama Model</h3>
                                            <p className="text-xs text-gray-500">Select from detected models</p>
                                        </div>
                                        <button
                                            onClick={detectOllamaModels}
                                            disabled={detectingModels}
                                            className="flex items-center gap-2 px-3 py-1.5 bg-lime-50 hover:bg-lime-100 text-lime-600 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                                        >
                                            <RefreshCw className={`w-4 h-4 ${detectingModels ? 'animate-spin' : ''}`} />
                                            {detectingModels ? 'Detecting...' : 'Detect'}
                                        </button>
                                    </div>

                                    <div className="space-y-3">
                                        {availableModels.length > 0 ? (
                                            <div className="space-y-2">
                                                <label className="block text-sm font-medium text-gray-700">
                                                    Installed Models ({availableModels.length})
                                                </label>
                                                <select
                                                    value={ollamaModel}
                                                    onChange={(e) => setOllamaModel(e.target.value)}
                                                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-lime-500 focus:ring-2 focus:ring-lime-500/20 outline-none transition-all bg-white text-gray-900 font-medium"
                                                >
                                                    {availableModels.map(model => (
                                                        <option key={model} value={model}>{model}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        ) : (
                                            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                                                <div className="flex gap-3">
                                                    <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                                                    <div className="text-sm text-amber-800">
                                                        <p className="font-medium mb-1">No models detected</p>
                                                        <p className="text-amber-700">Click "Detect" or install models using: <code className="bg-amber-100 px-1.5 py-0.5 rounded">ollama pull llama3.2</code></p>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Ollama Server URL
                                            </label>
                                            <input
                                                type="text"
                                                value={ollamaUrl}
                                                onChange={(e) => setOllamaUrl(e.target.value)}
                                                placeholder="http://localhost:11434"
                                                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-lime-500 focus:ring-2 focus:ring-lime-500/20 outline-none transition-all bg-white text-gray-900 font-mono text-sm"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Gemini Configuration */}
                            {provider === 'gemini' && (
                                <div className="space-y-4">
                                    <div className="flex items-center gap-3 pb-3 border-b border-gray-100">
                                        <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/20">
                                            <Key className="w-5 h-5 text-white" />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-semibold text-gray-900">Gemini Configuration</h3>
                                            <p className="text-xs text-gray-500">Configure your Gemini settings</p>
                                        </div>
                                    </div>

                                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                                        <div className="flex gap-3">
                                            <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                                            <div className="text-sm text-blue-800">
                                                <p className="font-medium mb-1">API Key Required</p>
                                                <p className="text-blue-700">Get your free API key from <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" className="underline font-semibold hover:text-blue-900">Google AI Studio</a></p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <div>
                                            <div className="flex justify-between items-center mb-2">
                                                <label className="block text-sm font-medium text-gray-700">Gemini API Key</label>
                                                {config?.gemini.api_key_configured && !geminiApiKey && (
                                                    <span className="flex items-center gap-1 text-xs text-green-600 font-medium bg-green-50 px-2 py-1 rounded-full border border-green-100">
                                                        <Check size={12} />
                                                        Key Configured
                                                    </span>
                                                )}
                                            </div>
                                            <input
                                                type="password"
                                                value={geminiApiKey}
                                                onChange={(e) => setGeminiApiKey(e.target.value)}
                                                placeholder={config?.gemini.api_key_configured ? '••••••••' : 'Enter your Gemini API key...'}
                                                className={`
                                                    w-full px-4 py-3 border-2 rounded-xl outline-none transition-all font-mono text-sm
                                                    ${config?.gemini.api_key_configured && !geminiApiKey
                                                        ? 'border-green-200 bg-green-50/30 focus:border-green-500 focus:ring-green-500/20'
                                                        : 'border-gray-200 bg-white focus:border-lime-500 focus:ring-lime-500/20'
                                                    }
                                                `}
                                            />
                                            {config?.gemini.api_key_configured && !geminiApiKey && (
                                                <p className="text-xs text-gray-500 mt-1.5">
                                                    Your API key is securely saved. Enter a new key only if you want to update it.
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <div className="flex justify-between items-center mb-2">
                                                <label className="block text-sm font-medium text-gray-700">Gemini Model</label>
                                                <button
                                                    onClick={() => detectGeminiModels(geminiModel)}
                                                    disabled={detectingGemini || !geminiApiKey && !config?.gemini.api_key_configured}
                                                    className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 disabled:opacity-50"
                                                >
                                                    <RefreshCw className={`w-3 h-3 ${detectingGemini ? 'animate-spin' : ''}`} />
                                                    {detectingGemini ? 'Loading...' : 'Refresh List'}
                                                </button>
                                            </div>

                                            {availableGeminiModels.length > 0 ? (
                                                <select
                                                    value={geminiModel}
                                                    onChange={(e) => setGeminiModel(e.target.value)}
                                                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-lime-500 focus:ring-2 focus:ring-lime-500/20 outline-none transition-all bg-white text-gray-900 font-medium"
                                                >
                                                    {availableGeminiModels.map(model => (
                                                        <option key={model} value={model}>{model}</option>
                                                    ))}
                                                </select>
                                            ) : (
                                                <select
                                                    value={geminiModel}
                                                    onChange={(e) => setGeminiModel(e.target.value)}
                                                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-lime-500 focus:ring-2 focus:ring-lime-500/20 outline-none transition-all bg-white text-gray-900 font-medium"
                                                >
                                                    <option value="gemini-1.5-flash">Gemini 1.5 Flash (Fast & Free)</option>
                                                    <option value="gemini-1.5-pro">Gemini 1.5 Pro (Most Capable)</option>
                                                    <option value="gemini-pro">Gemini Pro (Balanced)</option>
                                                </select>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Groq Configuration */}
                            {provider === 'groq' && (
                                <div className="space-y-4">
                                    <div className="flex items-center gap-3 pb-3 border-b border-gray-100">
                                        <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/20">
                                            <Sparkles className="w-5 h-5 text-white" />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-semibold text-gray-900">Groq Configuration</h3>
                                            <p className="text-xs text-gray-500">Configure your Groq Cloud settings</p>
                                        </div>
                                    </div>

                                    <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
                                        <div className="flex gap-3">
                                            <AlertCircle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                                            <div className="text-sm text-orange-800">
                                                <p className="font-medium mb-1">API Key Required</p>
                                                <p className="text-orange-700">Get your free API key from <a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer" className="underline font-semibold hover:text-orange-900">Groq Console</a></p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <div>
                                            <div className="flex justify-between items-center mb-2">
                                                <label className="block text-sm font-medium text-gray-700">Groq API Key</label>
                                                {config?.groq?.api_key_configured && !groqApiKey && (
                                                    <span className="flex items-center gap-1 text-xs text-green-600 font-medium bg-green-50 px-2 py-1 rounded-full border border-green-100">
                                                        <Check size={12} />
                                                        Key Configured
                                                    </span>
                                                )}
                                            </div>
                                            <input
                                                type="password"
                                                value={groqApiKey}
                                                onChange={(e) => setGroqApiKey(e.target.value)}
                                                placeholder={config?.groq?.api_key_configured ? '••••••••' : 'Enter your Groq API key...'}
                                                className={`
                                                    w-full px-4 py-3 border-2 rounded-xl outline-none transition-all font-mono text-sm
                                                    ${config?.groq?.api_key_configured && !groqApiKey
                                                        ? 'border-green-200 bg-green-50/30 focus:border-green-500 focus:ring-green-500/20'
                                                        : 'border-gray-200 bg-white focus:border-lime-500 focus:ring-lime-500/20'
                                                    }
                                                `}
                                            />
                                            {config?.groq?.api_key_configured && !groqApiKey && (
                                                <p className="text-xs text-gray-500 mt-1.5">
                                                    Your API key is securely saved. Enter a new key only if you want to update it.
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <div className="flex justify-between items-center mb-2">
                                                <label className="block text-sm font-medium text-gray-700">Groq Model</label>
                                                <button
                                                    onClick={() => detectGroqModels(groqModel)}
                                                    disabled={detectingGroq || !groqApiKey && !config?.groq?.api_key_configured}
                                                    className="flex items-center gap-1.5 text-xs text-orange-600 hover:text-orange-700 disabled:opacity-50"
                                                >
                                                    <RefreshCw className={`w-3 h-3 ${detectingGroq ? 'animate-spin' : ''}`} />
                                                    {detectingGroq ? 'Loading...' : 'Refresh List'}
                                                </button>
                                            </div>

                                            {availableGroqModels.length > 0 ? (
                                                <select
                                                    value={groqModel}
                                                    onChange={(e) => setGroqModel(e.target.value)}
                                                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-lime-500 focus:ring-2 focus:ring-lime-500/20 outline-none transition-all bg-white text-gray-900 font-medium"
                                                >
                                                    {availableGroqModels.map(model => (
                                                        <option key={model} value={model}>{model}</option>
                                                    ))}
                                                </select>
                                            ) : (
                                                <input
                                                    type="text"
                                                    value={groqModel}
                                                    onChange={(e) => setGroqModel(e.target.value)}
                                                    placeholder="Enter model name (e.g., llama3-70b-8192)"
                                                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-lime-500 focus:ring-2 focus:ring-lime-500/20 outline-none transition-all bg-white text-gray-900 font-medium"
                                                />
                                            )}
                                            <p className="text-xs text-gray-400 mt-1">Select a model from the list or type manually if not detected.</p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* About Section */}
                            <div className="space-y-4 pt-4 border-t border-gray-100">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-gradient-to-br from-gray-700 to-gray-900 rounded-xl flex items-center justify-center shadow-lg shadow-gray-500/20">
                                        <span className="text-white font-bold text-lg">E</span>
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900">EduMate AI</h3>
                                        <p className="text-xs text-gray-500">Your intelligent learning companion</p>
                                    </div>
                                </div>
                                <p className="text-sm text-gray-600 leading-relaxed">
                                    EduMate AI helps you learn smarter with AI-powered tools for quizzes, summaries, explanations, and more.
                                </p>
                            </div>
                            <div className="pt-4 border-t border-gray-100">
                                <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Developed By</p>
                                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                                    <p className="text-sm font-bold text-gray-900">Reza Satria Pangestu</p>
                                    <p className="text-xs text-gray-600 mt-1 font-mono">NIM: 4337855201230107</p>
                                    <p className="text-xs text-gray-600 mt-0.5">Universitas Horizon Indonesia</p>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="p-6 border-t border-gray-200 bg-gray-50">
                            <div className="flex gap-3">
                                <button
                                    onClick={onClose}
                                    className="flex-1 px-6 py-3 border-2 border-gray-300 rounded-xl font-semibold text-gray-700 hover:bg-gray-100 transition-all"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleSave}
                                    disabled={saving}
                                    className="flex-1 px-6 py-3 bg-gradient-to-r from-lime-500 to-green-500 text-white rounded-xl font-semibold hover:from-lime-600 hover:to-green-600 transition-all shadow-lg shadow-lime-500/30 hover:shadow-xl hover:shadow-lime-500/40 disabled:opacity-50"
                                >
                                    {saving ? 'Saving...' : 'Save Settings'}
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div >
    );
};

export default SettingsPanel;
