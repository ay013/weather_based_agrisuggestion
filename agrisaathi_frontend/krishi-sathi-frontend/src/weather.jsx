import { useState } from 'react';

const WeatherAdvice = () => {
    const [formData, setFormData] = useState({ city: '', crop: '', stage: 'Sowing' });
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);
    const [isListening, setIsListening] = useState(false);

    // --- 1. VOICE OUTPUT (Text-to-Speech) ---
    const speak = (text) => {
        window.speechSynthesis.cancel(); // Stop previous speech
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.9;

        // Try to find a Hindi or Indian English voice
        const voices = window.speechSynthesis.getVoices();
        const indianVoice = voices.find(v => v.lang.includes('IN'));
        if (indianVoice) utterance.voice = indianVoice;

        window.speechSynthesis.speak(utterance);
    };

    // --- 2. VOICE INPUT (Speech-to-Text) ---
    const startListening = (field) => {
        // Check browser support
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) return alert("Browser does not support Voice. Use Chrome.");

        const recognition = new SpeechRecognition();
        recognition.lang = 'en-IN'; // Indian English
        recognition.start();
        setIsListening(true);

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            const cleanText = transcript.replace('.', ''); // Remove dots
            setFormData(prev => ({ ...prev, [field]: cleanText }));
            setIsListening(false);
        };

        recognition.onerror = () => setIsListening(false);
        recognition.onend = () => setIsListening(false);
    };

    // --- 3. API CALL TO BACKEND ---
    const fetchAdvice = async () => {
        if (!formData.city || !formData.crop) return speak("Please tell me the city and crop name.");

        setLoading(true);
        setError(null);
        setData(null);
        speak("Checking weather and analyzing crop health.");

        try {
            // Make sure this matches your Backend Port (5000)
            const response = await fetch('http://localhost:5000/api/farming-advice', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            const result = await response.json();

            if (result.success) {
                setData(result);
                speak(result.advice); // 🔊 Read advice aloud
            } else {
                setError("Failed to get advice.");
                speak("Sorry, I could not get the advice.");
            }
        } catch (err) {
            setError("Server error. Is the backend running?");
            speak("Server error. Please check your connection.");
        } finally {
            setLoading(false);
        }
    };

    // --- 4. THE UI (Design) ---
    return (
        <div style={{ maxWidth: '600px', margin: '40px auto', fontFamily: 'Arial, sans-serif', padding: '20px' }}>

            {/* HEADER */}
            <div style={{ textAlign: 'center', marginBottom: '30px' }}>
                <h1 style={{ color: '#2e7d32', margin: '0' }}>🌾 Krishi Sathi</h1>
                <p style={{ color: '#666' }}>AI-Powered Farming Assistant</p>
            </div>

            <div style={{ background: 'white', padding: '25px', borderRadius: '15px', boxShadow: '0 4px 15px rgba(0,0,0,0.1)' }}>

                {/* INPUTS */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>

                    {/* CITY INPUT */}
                    <div style={{ position: 'relative' }}>
                        <label style={{ fontWeight: 'bold', color: '#333' }}>City / Village:</label>
                        <div style={{ display: 'flex', gap: '10px', marginTop: '5px' }}>
                            <input
                                value={formData.city}
                                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                placeholder="e.g. Pune"
                                style={{ flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid #ccc', fontSize: '16px' }}
                            />
                            <button onClick={() => startListening('city')} style={micStyle}>🎤</button>
                        </div>
                    </div>

                    {/* CROP INPUT */}
                    <div style={{ position: 'relative' }}>
                        <label style={{ fontWeight: 'bold', color: '#333' }}>Crop Name:</label>
                        <div style={{ display: 'flex', gap: '10px', marginTop: '5px' }}>
                            <input
                                value={formData.crop}
                                onChange={(e) => setFormData({ ...formData, crop: e.target.value })}
                                placeholder="e.g. Wheat"
                                style={{ flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid #ccc', fontSize: '16px' }}
                            />
                            <button onClick={() => startListening('crop')} style={micStyle}>🎤</button>
                        </div>
                    </div>

                    {/* STAGE SELECT */}
                    <div>
                        <label style={{ fontWeight: 'bold', color: '#333' }}>Crop Stage:</label>
                        <select
                            value={formData.stage}
                            onChange={(e) => setFormData({ ...formData, stage: e.target.value })}
                            style={{ width: '100%', padding: '12px', marginTop: '5px', borderRadius: '8px', border: '1px solid #ccc', fontSize: '16px', backgroundColor: 'white' }}
                        >
                            <option>Sowing</option>
                            <option>Growing</option>
                            <option>Flowering</option>
                            <option>Harvesting</option>
                        </select>
                    </div>

                    {/* ACTION BUTTON */}
                    <button
                        onClick={fetchAdvice}
                        disabled={loading}
                        style={{
                            backgroundColor: loading ? '#999' : '#2e7d32',
                            color: 'white',
                            padding: '15px',
                            fontSize: '18px',
                            fontWeight: 'bold',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            marginTop: '10px',
                            transition: 'background 0.3s'
                        }}
                    >
                        {loading ? 'Thinking...' : '📢 Get AI Advice'}
                    </button>
                </div>

                {/* ERROR MESSAGE */}
                {error && <div style={{ color: 'red', textAlign: 'center', marginTop: '15px' }}>{error}</div>}

                {/* RESULT CARD */}
                {data && (
                    <div style={{ marginTop: '30px', padding: '20px', background: '#e8f5e9', borderRadius: '12px', borderLeft: '6px solid #2e7d32', animation: 'fadeIn 0.5s' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', color: '#555' }}>
                            <span>📍 <strong>{formData.city}</strong></span>
                            <span>🌡️ <strong>{data.weather.temp}°C</strong> ({data.weather.condition})</span>
                        </div>
                        <hr style={{ border: 'none', borderTop: '1px solid #c8e6c9', margin: '10px 0' }} />
                        <p style={{ fontSize: '18px', fontWeight: '500', color: '#1b5e20', lineHeight: '1.6' }}>
                            " {data.advice} "
                        </p>
                        <button onClick={() => speak(data.advice)} style={{ marginTop: '10px', background: 'none', border: 'none', color: '#2e7d32', fontWeight: 'bold', cursor: 'pointer' }}>
                            🔊 Replay Audio
                        </button>
                    </div>
                )}

            </div>
        </div>
    );
};

// Simple style for the mic button
const micStyle = {
    padding: '0 15px',
    fontSize: '20px',
    borderRadius: '8px',
    border: '1px solid #ccc',
    background: '#f5f5f5',
    cursor: 'pointer'
};

export default WeatherAdvice;