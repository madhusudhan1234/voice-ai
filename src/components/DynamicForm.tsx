'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useAppContext } from '@/context/AppContext';

export default function DynamicForm() {
    const { formData, setFormData, lastUpdated, isSubmitted } = useAppContext();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const FieldWrapper = ({ name, label, type, placeholder, value }: any) => {
        const isUpdated = lastUpdated === name;

        return (
            <div className="space-y-2 relative">
                <label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                    {label}
                </label>

                <div className="relative">
                    <input
                        type={type}
                        name={name}
                        value={value}
                        onChange={handleChange}
                        placeholder={placeholder}
                        className={`w-full bg-black/30 border rounded-xl px-5 py-4 text-white text-lg placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-primary transition-colors duration-500 ${isUpdated ? 'border-primary bg-primary/10' : 'border-white/10'}`}
                    />

                    {/* Framer motion glow effect overlay when LLM updates field */}
                    <AnimatePresence>
                        {isUpdated && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.98 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 1.02 }}
                                className="absolute inset-0 rounded-xl border-2 border-primary pointer-events-none shadow-[0_0_25px_rgba(99,102,241,0.5)]"
                            />
                        )}
                    </AnimatePresence>
                </div>
            </div>
        );
    };

    return (
        <div className="flex-1 flex flex-col space-y-8">
            {isSubmitted && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-green-500/20 border border-green-500/50 text-green-200 px-6 py-4 rounded-xl flex items-center space-x-3 shadow-[0_0_20px_rgba(34,197,94,0.3)] mb-4"
                >
                    <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                    <span className="font-bold text-lg">Submission Successful</span>
                </motion.div>
            )}

            <FieldWrapper
                name="name"
                label="Full Name / 氏名"
                type="text"
                value={formData.name}
                placeholder="e.g. John Doe"
            />

            <FieldWrapper
                name="dob"
                label="Date of Birth / 生年月日"
                type="text"
                value={formData.dob}
                placeholder="e.g. January 15, 1990"
            />

            <FieldWrapper
                name="address"
                label="Address / 住所"
                type="text"
                value={formData.address}
                placeholder="e.g. 1-1-1 Shibuya, Tokyo"
            />
        </div>
    );
}
