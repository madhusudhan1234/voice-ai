'use client';

import AIAssistant from '@/components/AIAssistant';
import DynamicForm from '@/components/DynamicForm';
import DirectionCard from '@/components/DirectionCard';
import { AppProvider, useAppContext } from '@/context/AppContext';
import { User } from 'lucide-react';
import { motion } from 'framer-motion';

function LandingScreen() {
  const { startSession } = useAppContext();

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background text-foreground dark relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-background to-accent/10 pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 flex flex-col items-center glass p-16 rounded-3xl border border-white/10 shadow-2xl space-y-12 max-w-lg w-full text-center"
      >
        <h1 className="text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent drop-shadow-md">
          Shibuya Ward
        </h1>

        <div className="relative">
          <div className="absolute inset-0 bg-primary/30 blur-2xl rounded-full" />
          <div className="w-32 h-32 bg-white/5 border border-white/20 rounded-full flex items-center justify-center relative z-10 shadow-inner">
            <User className="w-16 h-16 text-white/80" />
          </div>
        </div>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={startSession}
          className="w-full bg-primary text-white font-bold text-2xl py-5 rounded-2xl shadow-[0_0_30px_rgba(99,102,241,0.4)] hover:shadow-[0_0_40px_rgba(99,102,241,0.6)] transition-all"
        >
          Begin
        </motion.button>
      </motion.div>
    </main>
  );
}

function MainLayout() {
  const { showDirectionCard } = useAppContext();

  return (
    <main className="flex h-screen w-full overflow-hidden bg-background text-foreground dark">
      {/* Left Panel: AI Assistant */}
      <section className="flex-[0.4] min-w-[350px] relative z-20 p-6 md:p-10 border-r border-white/10 glass-dark flex flex-col justify-between">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/10 to-accent/5 pointer-events-none" />
        <AIAssistant />
      </section>

      {/* Right Panel: Dynamic Form */}
      <section className="flex-[0.6] relative z-10 p-6 md:p-10 bg-card/95 flex flex-col overflow-y-auto">
        <div className="max-w-3xl w-full mx-auto flex-1 flex flex-col pt-10">
          <header className="mb-10 text-center md:text-left">
            <h1 className="text-4xl font-black bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent drop-shadow-sm mb-2">
              Omotenashi Guide
            </h1>
            <p className="text-xl font-bold text-white mb-1">
              Resident Registration (住民登録)
            </p>
            <p className="text-muted-foreground text-md">
              Speak to the AI to fill out your form automatically.
            </p>
          </header>

          <DynamicForm />

          {showDirectionCard && (
            <div className="mt-8 pb-10">
              <DirectionCard floor={3} windowNumber={12} />
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function AppContent() {
  const { isStarted } = useAppContext();

  if (!isStarted) {
    return <LandingScreen />;
  }

  return <MainLayout />;
}

export default function Home() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
