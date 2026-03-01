'use client';

import { Mic, MicOff, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppContext } from '@/context/AppContext';
import { useState } from 'react';

export default function AIAssistant() {
    const { isListening, toggleListening, subtitles, userText, selectedLanguage, setSelectedLanguage, handleUserMessage, isProcessing } = useAppContext();
    const [inputText, setInputText] = useState('');

    const onSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (inputText.trim() && !isProcessing) {
            handleUserMessage(inputText);
            setInputText('');
        }
    };

    return (
        <div className="flex flex-col h-full relative z-10 w-full max-w-sm mx-auto">
            {/* Language Selector */}
            <div className="flex justify-start mb-6 w-full">
                <div className="relative group">
                    <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                        <Globe className="w-4 h-4 text-white/50 group-hover:text-white/80 transition-colors" />
                    </div>
                    <select
                        value={selectedLanguage}
                        onChange={(e) => setSelectedLanguage(e.target.value)}
                        disabled={isListening}
                        className="appearance-none bg-black/40 border border-white/10 hover:border-white/20 text-white text-sm rounded-xl pl-10 pr-10 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <option value="en-US">English</option>
                        <option value="ja-JP">日本語 (Japanese)</option>
                        <option value="ko-KR">한국어 (Korean)</option>
                        <option value="zh-CN">中文 (Chinese)</option>
                    </select>
                    <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
                        <svg className="w-4 h-4 text-white/50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                    </div>
                </div>
            </div>

            <div className="flex flex-col items-center justify-center flex-1 space-y-12">

                {/* Voice Wave Visualizer using Framer Motion */}
                <div className="relative w-40 h-40 flex items-center justify-center">
                    <AnimatePresence>
                        {isListening && (
                            <>
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.5 }}
                                    animate={{ opacity: [0.1, 0.4, 0.1], scale: [1, 1.8, 1] }}
                                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                                    className="absolute inset-0 rounded-full bg-primary/50 blur-xl"
                                />
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.8 }}
                                    animate={{ opacity: [0.3, 0.7, 0.3], scale: [1, 1.3, 1] }}
                                    transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut", delay: 0.2 }}
                                    className="absolute inset-4 rounded-full bg-primary/40 blur-md"
                                />
                            </>
                        )}
                    </AnimatePresence>

                    <motion.div
                        className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center shadow-xl transition-colors duration-500 ${isListening ? 'bg-primary shadow-[0_0_30px_rgba(99,102,241,0.6)]' : 'bg-muted/10 border border-white/10'}`}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                    >
                        {isListening ? (
                            <Mic className="w-10 h-10 text-white" />
                        ) : (
                            <MicOff className="w-10 h-10 text-white/50" />
                        )}
                    </motion.div>
                </div>

                {/* User Text Area (What the user is saying) */}
                <AnimatePresence>
                    {isListening && userText && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-black/30 border border-white/10 rounded-2xl p-4 w-full shadow-lg"
                        >
                            <span className="text-xs font-bold uppercase tracking-wider text-accent mb-1 block">You Said:</span>
                            <p className="text-white text-lg font-medium">{userText}</p>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Live Subtitles Area */}
                <div className="w-full min-h-[140px] glass rounded-3xl p-6 flex flex-col justify-center relative overflow-hidden border border-white/10">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
                    <AnimatePresence mode="wait">
                        <motion.p
                            key={subtitles}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className={`text-center font-medium text-lg leading-relaxed ${subtitles.includes('*You spoke*') ? 'text-accent font-bold' : 'text-foreground/90'}`}
                        >
                            <span className="text-xs font-bold uppercase tracking-wider text-primary mb-1 block">Omotenashi Guide:</span>
                            {subtitles.replace('*You spoke*:', 'You:')}
                        </motion.p>
                    </AnimatePresence>
                </div>
            </div>

            {isListening && (
                <form onSubmit={onSubmit} className="w-full relative mt-4 mb-4">
                    <input
                        type="text"
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder="Type to chat..."
                        disabled={isProcessing}
                        className="w-full bg-black/30 border border-white/10 rounded-xl px-5 py-3 text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-primary transition-colors disabled:opacity-50"
                    />
                    <button type="submit" disabled={isProcessing || !inputText.trim()} className="absolute right-3 top-1/2 -translate-y-1/2 text-primary hover:text-white font-bold disabled:opacity-50 transition-colors">
                        {isProcessing ? '...' : 'Send'}
                    </button>
                </form>
            )}

            {/* Start/Stop Button */}
            <motion.button
                onClick={toggleListening}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`w-full py-4 rounded-2xl font-bold text-lg transition-all shadow-lg backdrop-blur-md
          ${isListening
                        ? 'bg-accent/20 text-accent border border-accent/50 hover:bg-accent/30'
                        : 'bg-primary text-white hover:bg-primary/90 hover:shadow-primary/50 border border-primary/50'
                    }
        `}
            >
                {isListening ? 'End Conversation' : 'Start Conversation'}
            </motion.button>
        </div>
    );
}
