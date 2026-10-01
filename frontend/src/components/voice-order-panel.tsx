/**
 * Voice Order Panel Component
 * 
 * Floating Action Button (FAB) that opens a voice ordering interface
 * Uses Web Speech API for voice recognition
 */

"use client";

import { useState, useRef, useEffect } from "react";
import { Mic, MicOff, ShoppingCart, X, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface VoiceOrderPanelProps {
    className?: string;
}

export function VoiceOrderPanel({ className = "" }: VoiceOrderPanelProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);
    const [products, setProducts] = useState<any[]>([]);

    const recognitionRef = useRef<any>(null);

    useEffect(() => {
        // Check for browser support
        if (typeof window !== "undefined" && "webkitSpeechRecognition" in window) {
            const SpeechRecognition = (window as any).webkitSpeechRecognition;
            recognitionRef.current = new SpeechRecognition();
            recognitionRef.current.continuous = true;
            recognitionRef.current.interimResults = true;

            recognitionRef.current.onresult = (event: any) => {
                let finalTranscript = "";
                for (let i = event.resultIndex; i < event.results.length; i++) {
                    const transcript = event.results[i][0].transcript;
                    if (event.results[i].isFinal) {
                        finalTranscript += transcript + " ";
                    }
                }
                if (finalTranscript) {
                    setTranscript((prev) => prev + finalTranscript);
                }
            };

            recognitionRef.current.onerror = (event: any) => {
                console.error("Speech recognition error:", event.error);
                setIsListening(false);
            };
        }

        return () => {
            if (recognitionRef.current) {
                recognitionRef.current.stop();
            }
        };
    }, []);

    const toggleListening = () => {
        if (isListening) {
            recognitionRef.current?.stop();
            setIsListening(false);
        } else {
            recognitionRef.current?.start();
            setIsListening(true);
        }
    };

    const processOrder = async () => {
        setIsProcessing(true);
        // Mock processing - replace with actual API call
        await new Promise((resolve) => setTimeout(resolve, 2000));
        setProducts([
            { name: "Oat Milk", quantity: 10, price: 2.5 },
            { name: "Coffee Beans", quantity: 5, price: 12.99 },
        ]);
        setIsProcessing(false);
    };

    return (
        <>
            {/* FAB */}
            <button
                onClick={() => setIsOpen(true)}
                className={`fixed bottom-6 right-6 z-50 w-16 h-16 bg-gradient-to-br from-primary-600 to-primary-700 text-white rounded-full shadow-2xl hover:shadow-primary-600/50 hover:scale-110 transition-all flex items-center justify-center group ${className}`}
                aria-label="Voice Order"
            >
                <Mic className="h-7 w-7 group-hover:scale-110 transition-transform" />
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse" />
            </button>

            {/* Modal */}
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 animate-scale-in overflow-hidden">
                        {/* Header */}
                        <div className="p-6 border-b border-slate-200 bg-gradient-to-r from-primary-50 to-cyan-50">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 bg-primary-600 rounded-full flex items-center justify-center">
                                        <Mic className="h-6 w-6 text-white" />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-bold text-slate-900">Voice Ordering</h2>
                                        <p className="text-sm text-slate-600">Speak naturally to place your order</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="p-2 hover:bg-white rounded-lg transition-colors"
                                >
                                    <X className="h-5 w-5 text-slate-600" />
                                </button>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="p-6">
                            {/* Listening Indicator */}
                            <div className="mb-6 text-center">
                                <button
                                    onClick={toggleListening}
                                    className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto transition-all ${isListening
                                            ? "bg-red-500 hover:bg-red-600 animate-pulse"
                                            : "bg-primary-600 hover:bg-primary-700"
                                        }`}
                                >
                                    {isListening ? (
                                        <MicOff className="h-10 w-10 text-white" />
                                    ) : (
                                        <Mic className="h-10 w-10 text-white" />
                                    )}
                                </button>
                                <p className="mt-4 text-sm font-medium text-slate-600">
                                    {isListening ? "Listening... speak now" : "Click to start speaking"}
                                </p>
                            </div>

                            {/* Transcript */}
                            {transcript && (
                                <div className="mb-6 p-4 bg-slate-50 rounded-xl border border-slate-200">
                                    <p className="text-sm text-slate-500 mb-1 font-medium">You said:</p>
                                    <p className="text-slate-900">{transcript}</p>
                                </div>
                            )}

                            {/* Products */}
                            {products.length > 0 && (
                                <div className="mb-6">
                                    <h3 className="text-sm font-semibold text-slate-900 mb-3">Detected Products:</h3>
                                    <div className="space-y-2">
                                        {products.map((product, idx) => (
                                            <div
                                                key={idx}
                                                className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-200 rounded-lg"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <Check className="h-5 w-5 text-emerald-600" />
                                                    <div>
                                                        <p className="font-semibold text-slate-900">{product.name}</p>
                                                        <p className="text-sm text-slate-600">Quantity: {product.quantity}</p>
                                                    </div>
                                                </div>
                                                <p className="font-bold text-slate-900">£{(product.price * product.quantity).toFixed(2)}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Actions */}
                            <div className="flex gap-3">
                                <Button
                                    variant="outline"
                                    className="flex-1"
                                    onClick={() => {
                                        setTranscript("");
                                        setProducts([]);
                                    }}
                                >
                                    Clear
                                </Button>
                                <Button
                                    className="flex-1"
                                    onClick={processOrder}
                                    disabled={!transcript || isProcessing}
                                    loading={isProcessing}
                                    leftIcon={<ShoppingCart className="h-5 w-5" />}
                                >
                                    {isProcessing ? "Processing..." : "Process Order"}
                                </Button>
                            </div>

                            {/* Tips */}
                            <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-xl">
                                <p className="text-xs font-semibold text-blue-900 mb-2">💡 Tips:</p>
                                <ul className="text-xs text-blue-800 space-y-1">
                                    <li>• Say product names and quantities clearly</li>
                                    <li>• Example: "10 cases of oat milk and 5 bags of coffee beans"</li>
                                    <li>• Click the mic again when finished speaking</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
