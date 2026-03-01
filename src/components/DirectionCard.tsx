'use client';

import { motion } from 'framer-motion';
import { Volume2, MapPin, Map, Navigation } from 'lucide-react';

interface DirectionCardProps {
    floor: number;
    windowNumber: number;
}

export default function DirectionCard({ floor, windowNumber }: DirectionCardProps) {
    const playAudio = () => {
        // Mocking an audio playback for the "Point and Speak" functionality
        console.log("Playing audio: MOCK AUDIO PLAYBACK...");
        const utterance = new SpeechSynthesisUtterance("こんにちは。この書類を提出したいです。");
        utterance.lang = "ja-JP";
        window.speechSynthesis.speak(utterance);
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 rounded-2xl glass-dark border border-primary/30 overflow-hidden relative shadow-2xl"
        >
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-accent to-primary" />

            <div className="p-6">
                <div className="flex items-center space-x-3 mb-6">
                    <Navigation className="text-primary w-6 h-6" />
                    <h2 className="text-2xl font-bold">Your Directions</h2>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-8">
                    <div className="bg-white/5 rounded-xl p-4 flex flex-col items-center justify-center border border-white/5">
                        <span className="text-muted-foreground text-sm uppercase tracking-wider mb-1">Floor</span>
                        <div className="flex items-baseline space-x-1">
                            <span className="text-4xl font-black text-white">{floor}</span>
                            <span className="text-primary font-bold">F</span>
                        </div>
                    </div>

                    <div className="bg-white/5 rounded-xl p-4 flex flex-col items-center justify-center border border-white/5">
                        <span className="text-muted-foreground text-sm uppercase tracking-wider mb-1">Window</span>
                        <div className="flex items-baseline space-x-1">
                            <span className="text-4xl font-black text-white">{windowNumber}</span>
                            <span className="text-accent font-bold">番</span>
                        </div>
                    </div>
                </div>

                <div className="bg-primary/10 rounded-xl p-5 border border-primary/20">
                    <h3 className="text-sm font-semibold text-primary mb-3 uppercase tracking-wider">Point and Speak</h3>
                    <p className="text-foreground/80 text-sm mb-4">
                        Show this screen to the staff or play the audio so they can assist you.
                    </p>

                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={playAudio}
                        className="w-full flex items-center justify-center space-x-2 bg-primary text-white py-3 rounded-xl font-bold shadow-lg shadow-primary/20 hover:bg-primary/90 transition-colors"
                    >
                        <Volume2 className="w-5 h-5" />
                        <span>Play Japanese Translation</span>
                    </motion.button>
                </div>
            </div>
        </motion.div>
    );
}
