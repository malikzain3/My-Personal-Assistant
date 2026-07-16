import React, { useState, useRef, useEffect } from 'react';

// Groq API Key
const apiKey = import.meta.env.VITE_GROQ_API_KEY;


function App() {
  const [messages, setMessages] = useState([
    { role: 'assistant', text: "Assalam-o-Alaikum Zain bhai! Main aapka personal AI assistant hoon. Groq Engine active hai! Aaj kya seen hai, main aapki kya madad kar sakta hoon?" }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false); // Mic status
  
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null); // Ref for Speech Recognition

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Speech Recognition Setup (Live Call Mode)
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false; 
      rec.interimResults = false;
      rec.lang = 'ur-PK'; 

      rec.onstart = () => {
        setIsListening(true);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      rec.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        if (transcript.trim()) {
          // Direct send user spoken text
          handleSend(transcript);
        }
      };

      recognitionRef.current = rec;
    } else {
      console.warn("Speech Recognition not supported in this browser.");
    }
  }, []);

  // Mic Activation Helper
  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.error("Mic start error:", e);
      }
    }
  };

  // Mic Toggle
  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert("Aapka browser voice recognition support nahi karta. Google Chrome ya Edge use karein!");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      startListening();
    }
  };

  // 🔊 Sahi Accent Wala Text-to-Speech Function with Automatic Re-listening
  const speakText = (text) => {
    window.speechSynthesis.cancel();
    
    // Markdown characters remove karein
    const cleanText = text.replace(/[*#_`~\-]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    const triggerSpeak = () => {
      const voices = window.speechSynthesis.getVoices();
      
      const desiVoice = voices.find(v => 
        v.lang.includes('hi-IN') || 
        v.lang.includes('en-IN') || 
        v.lang.includes('ur-PK')
      );
      
      utterance.voice = desiVoice || voices.find(v => v.lang.includes('en')) || voices[0];
      utterance.rate = 1.0;
      utterance.pitch = 1.0;

      // 🔄 LOOP BACK: Jab AI bolna band karega, microphone automatically dobara on ho jayega!
      utterance.onend = () => {
        console.log("AI finished speaking. Re-activating mic...");
        startListening();
      };

      window.speechSynthesis.speak(utterance);
    };

    if (window.speechSynthesis.getVoices().length > 0) {
      triggerSpeak();
    } else {
      window.speechSynthesis.onvoiceschanged = () => {
        triggerSpeak();
      };
    }
  };

  const handleSend = async (customMessage = null) => {
    const messageToSend = customMessage || input;
    if (!messageToSend.trim() || loading) return;

    // Speak band karein agar user bolna shuru kare
    window.speechSynthesis.cancel();

    setMessages(prev => [...prev, { role: 'user', text: messageToSend }]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${GROQ_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          // 🔥 Model upgraded to Llama 3.3 70B for highly polished, perfect Roman Urdu!
          model: "llama-3.3-70b-versatile",
          messages: [
            {
              role: "system",
              content: "You are Zain's highly intelligent, polite, and polished personal AI assistant. Strictly talk only in clean, natural Roman Urdu (Hinglish like: 'haan Zain bhai, main theek hoon, aap batao kya chal raha hai'). Never write in Arabic/Urdu script (like: آپ کے پاس). Strictly complete all your sentences. Ensure grammatically correct sentences with proper tenses (gaya tha, karunga, ho raha hai). Do not use broken sentences, informal slang, or words like 'beta'."
            },
            {
              role: "user",
              content: messageToSend
            }
          ]
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || "Groq Endpoint Error");
      }

      const responseText = data.choices[0].message.content;
      setMessages(prev => [...prev, { role: 'assistant', text: responseText }]);
      speakText(responseText);

    } catch (error) {
      console.error("Groq Error:", error);
      setMessages(prev => [...prev, { role: 'assistant', text: "Yaar, network ka koi issue lag raha hai. Dobara try karein!" }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-slate-100 font-sans">
      {/* Header */}
      <header className="p-4 bg-slate-900 text-center border-b border-slate-800 shadow-lg">
        <h1 className="text-xl font-extrabold tracking-wider text-emerald-400">
          ZAIN'S PERSONAL ASSISTANT
        </h1>
        <p className="text-xs text-slate-400 mt-1">Phase 2: Live Call Loop Active 🎙️🔊</p>
      </header>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, index) => (
          <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] md:max-w-[60%] p-3.5 rounded-2xl shadow-md leading-relaxed ${
              msg.role === 'user' 
                ? 'bg-emerald-600 text-white rounded-tr-none' 
                : 'bg-slate-800 text-slate-100 rounded-tl-none border border-slate-700/50'
            }`}>
              {msg.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-slate-800 text-slate-400 text-sm p-3 rounded-2xl rounded-tl-none border border-slate-700/50 animate-pulse">
              Zain bhai is thinking...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar */}
      <div className="p-4 bg-slate-900 border-t border-slate-800 flex gap-2 items-center">
        {/* Speak/Mic Button */}
        <button
          onClick={toggleListening}
          className={`px-5 py-3 rounded-xl font-bold transition-all shadow-md active:scale-95 flex items-center gap-1 ${
            isListening 
              ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse' 
              : 'bg-slate-800 hover:bg-slate-700 text-emerald-400'
          }`}
        >
          <span>🎙️</span>
          <span>{isListening ? "Listening..." : "Speak"}</span>
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Type or click Speak to talk directly..."
          className="flex-1 p-3 rounded-xl bg-slate-800 text-white border border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all text-sm md:text-base"
        />
        
        <button 
          onClick={() => handleSend()}
          disabled={loading}
          className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 text-slate-950 rounded-xl font-bold transition-all shadow-md active:scale-95"
        >
          Send
        </button>
      </div>
    </div>
  );
}

export default App;