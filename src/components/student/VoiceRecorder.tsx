"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/ban-ts-comment */

import { useState, useRef, useEffect } from "react";
import { Mic, Square, Loader2, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";

interface VoiceRecorderProps {
    onTranscript: (text: string) => void;
    isProcessing: boolean;
}

export function VoiceRecorder({ onTranscript, isProcessing }: VoiceRecorderProps) {
    const [isRecording, setIsRecording] = useState(false);
    const recognitionRef = useRef<any>(null); // Type 'any' because SpeechRecognition is not standard in generic TS lib yet

    useEffect(() => {
        if (typeof window !== "undefined") {
            // @ts-ignore
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (SpeechRecognition) {
                recognitionRef.current = new SpeechRecognition();
                recognitionRef.current.continuous = false;
                recognitionRef.current.interimResults = false;
                recognitionRef.current.lang = "en-US";

                recognitionRef.current.onresult = (event: any) => {
                    const transcript = event.results[0][0].transcript;
                    console.log("Transcript:", transcript);
                    onTranscript(transcript);
                    setIsRecording(false);
                };

                recognitionRef.current.onerror = (event: any) => {
                    console.error("Speech recognition error", event.error);
                    setIsRecording(false);
                    toast.error("Could not hear you. Try again!");
                };

                recognitionRef.current.onend = () => {
                    setIsRecording(false);
                };
            }
        }
    }, [onTranscript]);

    const toggleRecording = () => {
        if (isRecording) {
            recognitionRef.current?.stop();
            setIsRecording(false);
        } else {
            if (!recognitionRef.current) {
                alert("Voice recognition not supported in this browser.");
                return;
            }
            recognitionRef.current.start();
            setIsRecording(true);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center gap-6 p-4">

            <div className="relative">
                {/* Pulse Effect */}
                {isRecording && (
                    <div className="absolute top-0 left-0 w-full h-full bg-red-400 rounded-full animate-ping opacity-75"></div>
                )}

                <Button
                    size="lg"
                    onClick={toggleRecording}
                    disabled={isProcessing}
                    className={`relative z-10 w-32 h-32 rounded-full border-8 transition-all shadow-2xl ${isRecording
                        ? "bg-red-500 hover:bg-red-600 border-red-200"
                        : "bg-blue-500 hover:bg-blue-600 border-blue-200"
                        }`}
                >
                    {isProcessing ? (
                        <Loader2 className="w-16 h-16 text-white animate-spin" />
                    ) : isRecording ? (
                        <Square className="w-14 h-14 text-white fill-current" />
                    ) : (
                        <Mic className="w-16 h-16 text-white" />
                    )}
                </Button>
            </div>

            <p className="text-xl font-bold text-gray-700">
                {isProcessing ? "Thinking..." : isRecording ? "Listening..." : "Tap to Speak"}
            </p>
        </div>
    );
}
