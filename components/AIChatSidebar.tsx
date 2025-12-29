
import React, { useState, useRef, useEffect } from 'react';
import { chatWithNeuralCore } from '../services/geminiService';

interface Message {
  role: 'user' | 'model';
  text: string;
  sources?: { uri: string; title: string }[];
}

const AIChatSidebar: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: 'Neural Interface Active. I am the Primed Engine Core Assistant. Search capability is now integrated for real-time benchmarking.' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [useSearch, setUseSearch] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isTyping) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsTyping(true);

    const { text, sources } = await chatWithNeuralCore(userMsg, useSearch);
    
    setIsTyping(false);
    setMessages(prev => [...prev, { role: 'model', text, sources }]);
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border-l border-slate-700 w-full max-w-sm shrink-0">
      <div className="p-4 border-b border-slate-700 bg-slate-800 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center animate-pulse">
            <i className="fas fa-brain text-white text-xs"></i>
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-100">Neural Core AI</h2>
            <p className="text-[10px] text-emerald-400 uppercase tracking-tighter">Diagnostic Uplink Active</p>
          </div>
        </div>
        
        <button 
          onClick={() => setUseSearch(!useSearch)}
          className={`px-2 py-1 rounded border text-[9px] font-bold uppercase transition-all ${
            useSearch 
              ? 'bg-blue-600 border-blue-400 text-white' 
              : 'bg-slate-800 border-slate-600 text-slate-500'
          }`}
          title="Toggle Google Search Grounding"
        >
          <i className="fab fa-google mr-1"></i> Search {useSearch ? 'ON' : 'OFF'}
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`max-w-[90%] p-3 rounded-2xl text-xs leading-relaxed ${
              msg.role === 'user' 
                ? 'bg-blue-600 text-white rounded-tr-none shadow-md shadow-blue-900/20' 
                : 'bg-slate-800 text-slate-200 border border-slate-700 rounded-tl-none'
            }`}>
              {msg.text}
              
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-3 pt-2 border-t border-slate-700 space-y-1">
                  <p className="text-[9px] font-bold text-slate-500 uppercase">Sources:</p>
                  {msg.sources.map((s, idx) => (
                    <a 
                      key={idx} 
                      href={s.uri} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="block text-[9px] text-blue-400 hover:underline truncate"
                    >
                      <i className="fas fa-external-link-alt mr-1"></i> {s.title || s.uri}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-slate-800 p-3 rounded-2xl rounded-tl-none border border-slate-700 flex space-x-1">
              <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce"></div>
              <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce [animation-delay:0.2s]"></div>
              <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce [animation-delay:0.4s]"></div>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSend} className="p-4 border-t border-slate-700 bg-slate-800">
        <div className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={useSearch ? "Ask with Google Search..." : "Query the engine core..."}
            className="w-full bg-slate-900 border border-slate-700 rounded-full py-2 px-4 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 pr-10"
          />
          <button 
            type="submit"
            className="absolute right-1 top-1 w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center hover:bg-blue-500 transition-colors"
          >
            <i className="fas fa-paper-plane text-white text-[10px]"></i>
          </button>
        </div>
      </form>
    </div>
  );
};

export default AIChatSidebar;
