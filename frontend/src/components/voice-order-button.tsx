"use client";

import { useState, useRef } from "react";
import { Mic, Square, Loader2 } from "lucide-react";
import { toast } from "sonner";

export function VoiceOrderButton() {
    const [recording, setRecording] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [duration, setDuration] = useState(0);

    const mediaRecorder = useRef<MediaRecorder | null>(null);
    const audioChunks = useRef<Blob[]>([]);
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    sampleRate: 16000
                }
            });

            mediaRecorder.current = new MediaRecorder(stream, {
                mimeType: 'audio/webm'
            });

            mediaRecorder.current.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    audioChunks.current.push(e.data);
                }
            };

            mediaRecorder.current.onstop = async () => {
                const audioBlob = new Blob(audioChunks.current, { type: 'audio/webm' });
                audioChunks.current = [];
                await uploadAudio(audioBlob);
                stream.getTracks().forEach(track => track.stop());
            };

            mediaRecorder.current.start();
            setRecording(true);

            // Start timer
            setDuration(0);
            timerRef.current = setInterval(() => {
                setDuration(d => d + 1);
            }, 1000);

        } catch (err) {
            toast.error("Microphone access denied. Please allow microphone access.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorder.current && recording) {
            mediaRecorder.current.stop();
            setRecording(false);

            if (timerRef.current) {
                clearInterval(timerRef.current);
            }
        }
    };

    const uploadAudio = async (audioBlob: Blob) => {
        setProcessing(true);

        try {
            const formData = new FormData();
            formData.append('audio', audioBlob, `voice-order-${Date.now()}.webm`);

            const response = await fetch('/api/v1/orders/voice', {
                method: 'POST',
                body: formData,
                credentials: 'include',
            });

            const data = await response.json();

            if (data.success) {
                toast.success("Processing your order...");
                window.location.href = `/orders/voice/${data.data.voice_order_id}`;
            } else {
                toast.error(data.error || "Failed to process voice order");
            }
        } catch (err) {
            toast.error("Failed to upload audio");
        } finally {
            setProcessing(false);
        }
    };

    const formatDuration = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="fixed bottom-6 right-6 flex flex-col items-end gap-2 z-50 group">
            <div className="absolute right-full mr-4 top-1/2 -translate-y-1/2 bg-slate-900 text-white text-xs font-bold py-1.5 px-3 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none shadow-xl">
                New: AI Voice Order 🎙️
                <div className="absolute top-1/2 -right-1 -translate-y-1/2 w-2 h-2 bg-slate-900 rotate-45" />
            </div>

            {recording && (
                <div className="bg-white shadow-lg rounded-full px-4 py-2 flex items-center gap-2 animate-fade-in">
                    <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse" />
                    <span className="text-sm font-mono font-semibold">{formatDuration(duration)}</span>
                </div>
            )}

            <button
                onClick={recording ? stopRecording : startRecording}
                disabled={processing}
                className={`
          w-16 h-16 rounded-full shadow-2xl
          flex items-center justify-center transition-all
          ${recording
                        ? 'bg-red-600 hover:bg-red-700 scale-110'
                        : 'bg-primary-600 hover:bg-primary-700'
                    }
          ${processing ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105'}
        `}
                title={recording ? "Stop recording" : "Start voice order"}
            >
                {processing ? (
                    <Loader2 className="h-8 w-8 text-white animate-spin" />
                ) : recording ? (
                    <Square className="h-8 w-8 text-white" />
                ) : (
                    <Mic className="h-8 w-8 text-white" />
                )}
            </button>
        </div>
    );
}
