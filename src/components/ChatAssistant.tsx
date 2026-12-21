"use client";

import React, { useState, useRef, useEffect, useCallback, memo } from "react";
import { Send, User, X, Loader2, Volume2, VolumeX, Mic } from "lucide-react";

type Message = {
    role: "user" | "model";
    content: string;
};

type SpeechRecognitionInstance = {
    continuous: boolean;
    lang: string;
    interimResults: boolean;
    onstart: (() => void) | null;
    onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
    onerror: (() => void) | null;
    onend: (() => void) | null;
    start: () => void;
    stop: () => void;
};

const WELCOME_TEXT =
    "Ayubowan! Welcome to Yala Wildlife National Park. I am Emma, your AI Ranger, here to assist you with:\n- Safari Packages & Pricing\n- Currency conversion (LKR to USD, etc.)\n- Sector & Block Details\n- Wildlife tracking information\nHow can I help you today?";

const VOICE_PRIORITY = [
    "natural",
    "google us english",
    "google uk english female",
    "siri",
    "samantha",
    "aria",
    "jenny",
    "zira",
    "hazel",
    "female",
];

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionInstance) | null {
    if (typeof window === "undefined") return null;
    const w = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionInstance;
        webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function cancelSpeech() {
    if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
    }
}

const MessageBubble = memo(function MessageBubble({ msg }: { msg: Message }) {
    if (msg.role === "user") {
        return (
            <div className="flex gap-2.5 max-w-[92%] ml-auto flex-row-reverse">
                <div className="w-7 h-7 flex items-center justify-center flex-shrink-0 rounded-full overflow-hidden bg-white">
                    <User className="w-3.5 h-3.5 text-black" aria-hidden="true" />
                </div>
                <div className="p-3 text-[13px] leading-relaxed bg-white text-black font-medium rounded-2xl rounded-tr-sm">
                    {msg.content}
                </div>
            </div>
        );
    }

    const lines = msg.content.split("\n");

    return (
        <div className="flex gap-2.5 max-w-[92%] mr-auto">
            <div className="w-7 h-7 flex items-center justify-center flex-shrink-0 rounded-full overflow-hidden bg-white">
                <img
                    src="/emma-64.png"
                    alt="Emma"
                    className="w-full h-full object-cover"
                    width={28}
                    height={28}
                    loading="lazy"
                    decoding="async"
                />
            </div>
            <div className="p-3 text-[13px] leading-relaxed bg-[#111] text-neutral-300 font-light rounded-2xl rounded-tl-sm border border-white/5">
                {lines.map((line, i) => {
                    const trimmed = line.trim();
                    const isBullet = trimmed.startsWith("-") || trimmed.startsWith("*");
                    const cleanLine = isBullet ? trimmed.slice(1).trim() : line;
                    const parts = cleanLine.split(/(\*\*.*?\*\*)/g);

                    return (
                        <div
                            key={i}
                            className={
                                isBullet
                                    ? "flex items-start gap-2 mt-2 ml-2"
                                    : i === 0
                                    ? ""
                                    : "mt-3"
                            }
                        >
                            {isBullet && (
                                <span
                                    className="text-[#00ff00] text-[10px] mt-1.5 leading-none"
                                    aria-hidden="true"
                                >
                                    ⬢
                                </span>
                            )}
                            <span className="flex-1 text-neutral-300">
                                {parts.map((part, j) =>
                                    part.startsWith("**") && part.endsWith("**") ? (
                                        <strong key={j} className="text-white font-bold tracking-wide">
                                            {part.slice(2, -2)}
                                        </strong>
                                    ) : (
                                        part
                                    )
                                )}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
});

export default function ChatAssistant() {
    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState("");
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSoundOn, setIsSoundOn] = useState(false);
    const [isListening, setIsListening] = useState(false);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
    const abortRef = useRef<AbortController | null>(null);
    const isSoundOnRef = useRef(false);

    useEffect(() => {
        isSoundOnRef.current = isSoundOn;
    }, [isSoundOn]);

    useEffect(() => {
        if (!isOpen) return;
        messagesEndRef.current?.scrollIntoView({ behavior: "auto" });
    }, [messages.length, isLoading, isOpen]);

    useEffect(() => {
        if (isOpen && messages.length === 0) {
            setMessages([{ role: "model", content: WELCOME_TEXT }]);
            if (isSoundOnRef.current) speakText(WELCOME_TEXT);
        }
    }, [isOpen, messages.length]);

    useEffect(() => {
        if (!isOpen) {
            cancelSpeech();
            recognitionRef.current?.stop();
            setIsListening(false);
        }
    }, [isOpen]);

    useEffect(() => {
        if (typeof window === "undefined" || !window.speechSynthesis) return;
        window.speechSynthesis.getVoices();
        return () => {
            cancelSpeech();
            recognitionRef.current?.stop();
            abortRef.current?.abort();
        };
    }, []);

    const speakText = useCallback((text: string) => {
        if (typeof window === "undefined" || !window.speechSynthesis) return;
        cancelSpeech();

        const cleanText = text.replace(/[*#_`~⬢-]/g, " ").trim();
        if (!cleanText) return;

        const utterance = new SpeechSynthesisUtterance(cleanText);
        const voices = window.speechSynthesis.getVoices();
        const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));

        let selectedVoice: SpeechSynthesisVoice | undefined;
        for (const pattern of VOICE_PRIORITY) {
            selectedVoice = englishVoices.find(
                (v) =>
                    v.name.toLowerCase().includes(pattern) &&
                    !v.name.toLowerCase().includes("male")
            );
            if (selectedVoice) break;
        }
        if (!selectedVoice && englishVoices.length > 0) {
            selectedVoice =
                englishVoices.find((v) => !v.name.toLowerCase().includes("male")) ??
                englishVoices[0];
        }
        if (selectedVoice) utterance.voice = selectedVoice;

        utterance.rate = 0.95;
        utterance.pitch = 1.05;
        window.speechSynthesis.speak(utterance);
    }, []);

    const appendReply = useCallback((reply: string) => {
        setMessages((prev) => [...prev, { role: "model", content: reply }]);
        if (isSoundOnRef.current) speakText(reply);
    }, [speakText]);

    const toggleListening = useCallback(() => {
        if (isListening) {
            recognitionRef.current?.stop();
            setIsListening(false);
            return;
        }

        const RecognitionCtor = getSpeechRecognitionCtor();
        if (!RecognitionCtor) return;

        cancelSpeech();

        const recognition = new RecognitionCtor();
        recognition.continuous = false;
        recognition.lang = "en-US";
        recognition.interimResults = false;

        recognition.onstart = () => setIsListening(true);
        recognition.onresult = (event) => {
            const transcript = event.results?.[0]?.[0]?.transcript;
            if (transcript) setInput(transcript);
        };
        recognition.onerror = () => setIsListening(false);
        recognition.onend = () => setIsListening(false);

        recognitionRef.current = recognition;
        recognition.start();
    }, [isListening]);

    const toggleSound = useCallback(() => {
        setIsSoundOn((prev) => {
            const next = !prev;
            if (next) {
                speakText("Voice enabled");
            } else {
                cancelSpeech();
            }
            return next;
        });
    }, [speakText]);

    const handleSend = useCallback(
        async (e: React.FormEvent) => {
            e.preventDefault();
            const userMessage = input.trim();
            if (!userMessage || isLoading) return;

            setInput("");
            const historySnapshot = messages;
            setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
            setIsLoading(true);

            abortRef.current?.abort();
            const controller = new AbortController();
            abortRef.current = controller;

            try {
                const response = await fetch("/api/chat", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    signal: controller.signal,
                    body: JSON.stringify({
                        history: historySnapshot,
                        message: userMessage,
                    }),
                });

                const data = await response.json();
                setIsLoading(false);

                if (response.ok && typeof data?.reply === "string") {
                    appendReply(data.reply);
                } else {
                    appendReply("**ERROR** // Communication link severed. Please try again.");
                }
            } catch (err) {
                if ((err as { name?: string })?.name === "AbortError") return;
                setIsLoading(false);
                appendReply("**ERROR** // Network anomaly detected. Please try again.");
            }
        },
        [appendReply, input, isLoading, messages]
    );

    const handleClose = useCallback(() => setIsOpen(false), []);
    const handleOpen = useCallback(() => setIsOpen(true), []);

    return (
        <>
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/80 z-40 lg:hidden"
                    onClick={handleClose}
                />
            )}

            {!isOpen && (
                <button
                    type="button"
                    onClick={handleOpen}
                    className="fixed top-1/2 right-2 -translate-y-1/2 z-50 flex flex-col items-center justify-center py-5 px-0.5 bg-white text-black hover:text-[#00ff00] shadow-xl rounded-full cursor-pointer"
                >
                    <span
                        className="text-[15px] font-bold tracking-wide"
                        style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
                    >
                        Ask AI
                    </span>
                </button>
            )}

            {isOpen && (
                <div className="fixed bottom-20 right-4 sm:right-8 w-[calc(100vw-32px)] sm:w-[360px] h-[520px] max-h-[calc(100dvh-100px)] bg-[#050505] z-50 flex flex-col shadow-2xl border border-white/10 rounded-[1.5rem] overflow-hidden">
                    <div className="flex-shrink-0 flex justify-between items-center p-4 bg-[#0a0a0a]">
                        <div className="flex items-center gap-3">
                            <div className="relative w-9 h-9 flex-shrink-0 overflow-hidden rounded-full bg-white">
                                <img
                                    src="/emma-64.png"
                                    alt="Emma"
                                    className="w-full h-full object-cover"
                                    width={36}
                                    height={36}
                                    loading="lazy"
                                    decoding="async"
                                />
                            </div>
                            <div>
                                <h3 className="font-black text-white text-[15px] tracking-widest leading-none mb-1">
                                    Emma
                                </h3>
                                <div className="flex items-center gap-1.5">
                                    <span className="w-1.5 h-1.5 bg-[#00ff00] rounded-full" />
                                    <span className="text-[8px] font-mono text-[#00ff00] tracking-widest">
                                        Online
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={toggleSound}
                                className={`p-1.5 rounded-md cursor-pointer ${
                                    isSoundOn
                                        ? "bg-[#00ff00]/10 text-[#00ff00] hover:bg-[#00ff00]/20"
                                        : "bg-white/5 text-neutral-400 hover:text-white hover:bg-white/10"
                                }`}
                                title={isSoundOn ? "Mute Emma" : "Unmute Emma"}
                                aria-label={isSoundOn ? "Mute Emma" : "Unmute Emma"}
                            >
                                {isSoundOn ? (
                                    <Volume2 className="w-4 h-4" />
                                ) : (
                                    <VolumeX className="w-4 h-4" />
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={handleClose}
                                className="p-1.5 bg-white/5 text-neutral-400 hover:text-black hover:bg-[#00ff00] rounded-md cursor-pointer"
                                aria-label="Close Chat"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    <div
                        data-lenis-prevent="true"
                        className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 flex flex-col gap-4"
                    >
                        {messages.map((msg, index) => (
                            <MessageBubble key={index} msg={msg} />
                        ))}

                        {isLoading && (
                            <div className="flex gap-2.5 max-w-[85%] mr-auto">
                                <div className="w-7 h-7 flex items-center justify-center flex-shrink-0 rounded-full overflow-hidden bg-white">
                                    <img
                                        src="/emma-64.png"
                                        alt="Emma"
                                        className="w-full h-full object-cover"
                                        width={28}
                                        height={28}
                                        decoding="async"
                                    />
                                </div>
                                <div className="p-3 bg-[#111] flex items-center gap-2 rounded-2xl rounded-tl-sm border border-white/5">
                                    <Loader2
                                        className="w-3.5 h-3.5 text-[#00ff00] animate-spin"
                                        aria-hidden="true"
                                    />
                                    <span className="text-[9px] font-mono text-neutral-500 tracking-widest">
                                        Typing...
                                    </span>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} className="h-1" />
                    </div>

                    <form onSubmit={handleSend} className="flex-shrink-0 p-3 bg-[#0a0a0a]">
                        <div className="relative flex items-center bg-[#111] p-1 rounded-xl border border-white/5 focus-within:border-white/20">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder={isListening ? "Listening..." : "Initiate query..."}
                                className={`w-full bg-transparent py-2.5 pl-3 pr-24 text-[16px] sm:text-[13px] text-white placeholder-neutral-500 focus:outline-none font-mono ${
                                    isListening ? "text-[#00ff00]" : ""
                                }`}
                                disabled={isLoading}
                            />
                            <div className="absolute right-1 top-1 bottom-1 flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={toggleListening}
                                    disabled={isLoading}
                                    className={`px-2.5 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                                        isListening
                                            ? "bg-[#00ff00]/20 text-[#00ff00]"
                                            : "bg-white/5 text-neutral-400 hover:text-white disabled:opacity-30"
                                    }`}
                                    title={isListening ? "Stop listening" : "Talk to Emma"}
                                    aria-label={isListening ? "Stop listening" : "Talk to Emma"}
                                >
                                    <Mic className="w-3.5 h-3.5" />
                                </button>
                                <button
                                    type="submit"
                                    disabled={!input.trim() || isLoading || isListening}
                                    className="h-8 px-3 bg-white text-black hover:bg-[#00ff00] disabled:bg-[#333] disabled:text-[#555] flex items-center justify-center rounded-lg cursor-pointer"
                                    aria-label="Send message"
                                >
                                    <Send className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                        <div className="flex justify-center mt-2 mb-1">
                            <span className="text-[8px] font-mono uppercase tracking-[0.3em] text-[#444]">
                                Secured by yalawildlife
                            </span>
                        </div>
                    </form>
                </div>
            )}
        </>
    );
}