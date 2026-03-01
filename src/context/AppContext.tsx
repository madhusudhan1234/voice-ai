'use client';

import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';

type FormData = {
    name: string;
    dob: string;
    address: string;
};

type Message = {
    role: string;
    content: string;
    name?: string;
    tool_calls?: any[];
    tool_call_id?: string;
};

type AppContextType = {
    isStarted: boolean;
    startSession: () => void;
    isListening: boolean;
    isProcessing: boolean;
    toggleListening: () => void;
    subtitles: string;
    setSubtitles: (text: string) => void;
    userText: string;
    setUserText: (text: string) => void;
    selectedLanguage: string;
    setSelectedLanguage: (lang: string) => void;
    formData: FormData;
    setFormData: React.Dispatch<React.SetStateAction<FormData>>;
    lastUpdated: string | null;
    updateForm: (field: keyof FormData, value: string) => void;
    isSubmitted: boolean;
    submitForm: () => void;
    showDirectionCard: boolean;
    setShowDirectionCard: (show: boolean) => void;
    handleUserMessage: (transcript: string) => Promise<void>;
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
    const [isStarted, setIsStarted] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [subtitles, setSubtitles] = useState('Press start to begin...');
    const [userText, setUserText] = useState('');
    const [selectedLanguage, setSelectedLanguage] = useState('en-US');
    const [formData, setFormData] = useState<FormData>({
        name: '',
        dob: '',
        address: ''
    });
    const [messages, setMessages] = useState<Message[]>([]);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [lastUpdated, setLastUpdated] = useState<string | null>(null);
    const [showDirectionCard, setShowDirectionCard] = useState(false);
    const [recognition, setRecognition] = useState<any>(null);

    // Refs to avoid stale closures
    const messagesRef = useRef<Message[]>([]);
    messagesRef.current = messages;

    const isProcessingRef = useRef(false);
    isProcessingRef.current = isProcessing;

    const formDataRef = useRef<FormData>({ name: '', dob: '', address: '' });
    formDataRef.current = formData;

    const isSpeakingRef = useRef(false);

    // Auto-submit when all fields are filled
    useEffect(() => {
        if (formData.name && formData.dob && formData.address && !isSubmitted) {
            submitForm();
        }
    }, [formData, isSubmitted]);

    const updateForm = useCallback((field: keyof FormData, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        setLastUpdated(field);
        setTimeout(() => setLastUpdated(null), 2000);
    }, []);

    const submitForm = useCallback(() => {
        setIsSubmitted(true);
        setSubtitles('Form submitted successfully! Generating directions...');
        setTimeout(() => {
            setIsListening(false);
            setShowDirectionCard(true);
        }, 3000);
    }, []);

    const handleUserMessage = useCallback(async (transcript: string) => {
        if (!transcript.trim()) return;
        if (isProcessingRef.current) return;

        setUserText(transcript);
        setIsProcessing(true);

        const currentMessages = messagesRef.current;
        const newMessages = [...currentMessages, { role: 'user', content: transcript }];
        setMessages(newMessages);

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages: newMessages, formData: formDataRef.current })
            });

            const data = await response.json();

            if (data.error) {
                setSubtitles(`AI Error: ${data.error}`);
                setIsProcessing(false);
                return;
            }

            const assistantMessage = data.choices?.[0]?.message;
            if (!assistantMessage) {
                setSubtitles('Unexpected AI response format.');
                setIsProcessing(false);
                return;
            }

            let finalContent = assistantMessage.content || "";

            // Handle tool calls (update_form)
            if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
                const toolResults: Message[] = [];

                for (const toolCall of assistantMessage.tool_calls) {
                    if (toolCall.function?.name === 'update_form') {
                        try {
                            const args = JSON.parse(toolCall.function.arguments);
                            updateForm(args.field as keyof FormData, args.value);
                            toolResults.push({
                                role: 'tool',
                                name: 'update_form',
                                tool_call_id: toolCall.id,
                                content: '{"success": true}'
                            });
                        } catch (e) {
                            console.error("Failed to parse tool arguments", e);
                        }
                    }
                }

                if (toolResults.length > 0) {
                    const followUpMessages = [...newMessages, assistantMessage, ...toolResults];
                    try {
                        const followUpResponse = await fetch('/api/chat', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ messages: followUpMessages, formData: formDataRef.current })
                        });
                        const followUpData = await followUpResponse.json();
                        if (!followUpData.error && followUpData.choices?.length > 0) {
                            const followUpMsg = followUpData.choices[0].message;
                            finalContent = followUpMsg.content || finalContent;
                            setMessages([...followUpMessages, followUpMsg]);
                        } else {
                            setMessages(followUpMessages);
                        }
                    } catch (followUpErr) {
                        console.error('Follow-up request failed:', followUpErr);
                        setMessages(followUpMessages);
                    }
                } else {
                    setMessages([...newMessages, assistantMessage]);
                }
            } else {
                setMessages([...newMessages, assistantMessage]);
            }

            if (finalContent) {
                setSubtitles(finalContent);
                // TTS — pause recognition to avoid feedback loop
                if ('speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                    isSpeakingRef.current = true;

                    if (recognition) {
                        try { recognition.stop(); } catch (e) { }
                    }

                    const utterance = new SpeechSynthesisUtterance(finalContent);
                    utterance.lang = selectedLanguage;
                    utterance.onend = () => {
                        isSpeakingRef.current = false;
                        if (recognition) {
                            try {
                                recognition.lang = selectedLanguage;
                                recognition.start();
                            } catch (e) { }
                        }
                    };
                    window.speechSynthesis.speak(utterance);
                }
            } else if (assistantMessage.tool_calls) {
                setSubtitles("Form updated successfully.");
            }

        } catch (e: any) {
            console.error('handleUserMessage error:', e);
            setSubtitles(`Error: ${e.message || 'connecting to AI backend.'}`);
        } finally {
            setIsProcessing(false);
        }
    }, [selectedLanguage, updateForm, recognition]);

    // Ref so SpeechRecognition always calls latest version
    const handleUserMessageRef = useRef(handleUserMessage);
    handleUserMessageRef.current = handleUserMessage;

    // Initialize browser SpeechRecognition
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
            if (SpeechRecognition) {
                const reco = new SpeechRecognition();
                reco.continuous = true;
                reco.interimResults = true;
                reco.lang = 'en-US';

                reco.onresult = (event: any) => {
                    // Don't process if TTS is speaking
                    if (isSpeakingRef.current) return;

                    let currentTranscript = '';
                    for (let i = event.resultIndex; i < event.results.length; ++i) {
                        currentTranscript += event.results[i][0].transcript;
                    }
                    if (currentTranscript && event.results[event.results.length - 1].isFinal) {
                        setUserText(currentTranscript);
                        handleUserMessageRef.current(currentTranscript.trim());
                    } else if (currentTranscript) {
                        setUserText(currentTranscript);
                    }
                };

                reco.onerror = (e: any) => console.error("Speech reco error:", e);
                setRecognition(reco);
            }
        }
    }, []);

    const startSession = () => {
        setIsStarted(true);
    };

    const toggleListening = useCallback(() => {
        if (!isListening) {
            setIsListening(true);
            setShowDirectionCard(false);
            setIsSubmitted(false);
            setFormData({ name: '', dob: '', address: '' });
            setUserText('');
            setMessages([]);
            setSubtitles('🎙️ Listening... Speak now!');

            if (recognition) {
                try {
                    recognition.lang = selectedLanguage;
                    recognition.start();
                } catch (e) { }
            }
        } else {
            setIsListening(false);
            if (recognition) {
                try { recognition.stop(); } catch (e) { }
            }
            setSubtitles('Session ended. Click below for directions.');
            setShowDirectionCard(true);
        }
    }, [isListening, recognition, selectedLanguage]);

    return (
        <AppContext.Provider value={{
            isStarted, startSession,
            isListening, isProcessing, toggleListening,
            subtitles, setSubtitles,
            userText, setUserText,
            selectedLanguage, setSelectedLanguage,
            formData, setFormData,
            lastUpdated, updateForm,
            isSubmitted, submitForm,
            showDirectionCard, setShowDirectionCard,
            handleUserMessage
        }}>
            {children}
        </AppContext.Provider>
    );
}

export function useAppContext() {
    const context = useContext(AppContext);
    if (context === undefined) {
        throw new Error('useAppContext must be used within an AppProvider');
    }
    return context;
}
