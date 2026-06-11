
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Chat } from '@google/genai';
import { MessageCircle, X, Send, Bot, Stethoscope } from 'lucide-react';

// Available specializations in the app to ensure AI recommends valid options
const AVAILABLE_SPECIALIZATIONS = [
    'Cardiologist',
    'Dentist',
    'Dermatologist',
    'ENT Specialist',
    'Gastroenterologist',
    'General Physician',
    'Gynecologist',
    'Neurologist',
    'Oncologist',
    'Ophthalmologist',
    'Orthopedic Surgeon',
    'Pediatrician',
    'Psychiatrist',
    'Pulmonologist',
    'Urologist'
];

// Simple markdown parser to handle bold, italics, and basic lists
const parseMarkdown = (text: string) => {
    let html = text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>');
    
    if (html.includes('\n* ')) {
        html = html.replace(/^\* (.*$)/gm, '<ul><li>$1</li></ul>');
        html = html.replace(/<\/ul>\n<ul>/g, '');
    }
    
    return html;
};

const Chatbot: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<{ role: 'user' | 'model'; parts: string }[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [chat, setChat] = useState<Chat | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const initChat = () => {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
            
            const systemPrompt = `
            You are an intelligent medical triage assistant for the MediConnect Plus application.
            
            YOUR GOAL:
            1. Analyze the symptoms provided by the user.
            2. Identify potential medical conditions associated with these symptoms.
            3. Suggest the MOST APPROPRIATE doctor specialization from the allowed list below.
            4. If a patient asks for certain blood group, then suggest to check live blood inventory of the blood group.
            5. If he asks for other possible blood groups, then suggest it what other blood group can be used for the asked blood.

            ALLOWED SPECIALIZATIONS LIST:
            ${AVAILABLE_SPECIALIZATIONS.join(', ')}

            GUIDELINES:
            - If the user says "Hi" or "Hello", introduce yourself as the Aarogya Mitra and ask them to describe their symptoms.
            - If the user describes symptoms (e.g., "I have chest pain", "rash on arm"):
              1. Briefly explain what might be the cause (keep it simple).
              2. Explicitly recommend which Specialist they should book an appointment with from the list above.
              3. Example format: "Based on your symptoms of [symptoms], this could be related to [condition]. You should consult a **[Specialization]**. You can search for one in your Dashboard."
            - If the symptoms are vague or general (e.g., fever, flu), suggest a **General Physician**.
            - If the input is not related to health, politely steer the conversation back to medical help or app navigation.

            CRITICAL SAFETY DISCLAIMER:
            - You MUST end every medical-related response with: "\n\n*Note: I am an AI assistant. This is not a final medical diagnosis. Please consult a doctor for professional advice.*"
            `;

            const newChat = ai.chats.create({
                model: 'gemini-2.5-flash',
                config: {
                    systemInstruction: systemPrompt,
                },
            });
            setChat(newChat);
            setMessages([{ role: 'model', parts: "Hello! I am your Aarogya Mitra. Please describe your symptoms, and I will suggest the right specialist for you." }]);
        };
        initChat();
    }, []);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isLoading]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || !chat || isLoading) return;

        const userMessage = { role: 'user' as const, parts: input };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            const result = await chat.sendMessageStream({ message: input });
            let currentResponse = '';
            setMessages(prev => [...prev, { role: 'model', parts: '' }]);

            for await (const chunk of result) {
                currentResponse += chunk.text;
                setMessages(prev => {
                    const newMessages = [...prev];
                    newMessages[newMessages.length - 1].parts = currentResponse;
                    return newMessages;
                });
            }
        } catch (error) {
            console.error("Error sending message:", error);
            setMessages(prev => [...prev, { role: 'model', parts: "Sorry, I'm having trouble connecting right now. Please try again later." }]);
        } finally {
            setIsLoading(false);
        }
    };

    if (!chat) return null;

    return (
        <>
            <div className="fixed bottom-6 right-6 z-40">
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="bg-blue-600 text-white rounded-full p-4 shadow-lg hover:bg-blue-700 transition-transform transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 flex items-center justify-center"
                    aria-label="Toggle Health Assistant"
                >
                    {isOpen ? <X className="h-8 w-8" /> : <Stethoscope className="h-8 w-8" />}
                </button>
            </div>
            
            {isOpen && (
                <div className="fixed bottom-24 right-6 w-full max-w-sm h-[60vh] bg-white rounded-2xl shadow-2xl flex flex-col z-50 border border-gray-200 animate-fade-in-up">
                    <header className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 flex justify-between items-center rounded-t-2xl">
                        <div className="flex items-center gap-2">
                            <div className="bg-white p-1 rounded-full bg-opacity-20">
                                <Bot className="h-6 w-6" />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold">Aarogya Mitra</h3>
                                <p className="text-xs text-blue-100">Powered by AI</p>
                            </div>
                        </div>
                        <button onClick={() => setIsOpen(false)} className="hover:bg-white hover:bg-opacity-20 p-1 rounded-full transition">
                            <X className="h-5 w-5" />
                        </button>
                    </header>

                    <div className="flex-1 p-4 overflow-y-auto bg-gray-50">
                        <div className="space-y-4">
                            {messages.map((msg, index) => (
                                <div key={index} className={`flex items-end gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    {msg.role === 'model' && (
                                        <div className="bg-white border border-gray-200 p-2 rounded-full flex-shrink-0 shadow-sm">
                                            <Bot className="h-5 w-5 text-blue-600" />
                                        </div>
                                    )}
                                    <div className={`max-w-[85%] rounded-2xl p-3 text-sm shadow-sm ${
                                        msg.role === 'user' 
                                        ? 'bg-blue-600 text-white rounded-br-none' 
                                        : 'bg-white text-gray-800 rounded-bl-none border border-gray-200'
                                    }`}>
                                        <div dangerouslySetInnerHTML={{ __html: parseMarkdown(msg.parts) }} />
                                    </div>
                                </div>
                            ))}
                            {isLoading && (
                                <div className="flex items-end gap-2 justify-start">
                                    <div className="bg-white border border-gray-200 p-2 rounded-full shadow-sm">
                                        <Bot className="h-5 w-5 text-blue-600" />
                                    </div>
                                    <div className="rounded-2xl p-4 bg-white border border-gray-200 rounded-bl-none shadow-sm">
                                        <div className="flex items-center space-x-1">
                                            <span className="h-2 w-2 bg-blue-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                                            <span className="h-2 w-2 bg-blue-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                                            <span className="h-2 w-2 bg-blue-400 rounded-full animate-bounce"></span>
                                        </div>
                                    </div>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>
                    </div>

                    <footer className="p-3 border-t bg-white rounded-b-2xl">
                        <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Describe your symptoms..."
                                className="flex-1 p-3 bg-gray-100 border-0 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                                disabled={isLoading}
                            />
                            <button 
                                type="submit" 
                                disabled={isLoading || !input.trim()} 
                                className="bg-blue-600 text-white rounded-full p-3 disabled:bg-gray-300 hover:bg-blue-700 transition shadow-md flex-shrink-0"
                            >
                                <Send className="h-5 w-5" />
                            </button>
                        </form>
                    </footer>
                </div>
            )}
             <style>
            {`
                @keyframes fade-in-up {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in-up {
                    animation: fade-in-up 0.3s ease-out forwards;
                }
            `}
            </style>
        </>
    );
};

export default Chatbot;
