require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
app.use(express.json());
app.use(cors());

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

// --- THE MAIN ROUTE ---
app.post('/api/farming-advice', async (req, res) => {
    const { city, crop, stage } = req.body;
    console.log(`🌱 Request received: ${crop} in ${city} (${stage})`);

    if (!city || !crop) {
        return res.status(400).json({ error: "Please provide city and crop." });
    }

    try {
        // 1. Get Real Weather
        // We add a 'try/catch' here specifically for the weather API
        let weather = { temp: 25, condition: "Unknown", humidity: 50 }; // Default fallback

        try {
            const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${process.env.WEATHER_API_KEY}&units=metric`;
            const weatherRes = await axios.get(weatherUrl);
            weather = {
                temp: weatherRes.data.main.temp,
                condition: weatherRes.data.weather[0].description,
                humidity: weatherRes.data.main.humidity
            };
            console.log(`✅ Weather fetched: ${weather.temp}°C, ${weather.condition}`);
        } catch (err) {
            console.log("⚠️ Weather API Error (Using defaults):", err.message);
            // We continue even if weather fails, so Gemini can still give general advice
        }

        // 2. Ask Gemini for Advice
        const prompt = `
   एक वरिष्ठ भारतीय कृषि वैज्ञानिक (कृषि विज्ञान केंद्र स्तर) के रूप में कार्य करें। आपको नीचे दिए गए डेटा का विश्लेषण करके किसान को सटीक सलाह देनी है।

इनपुट डेटा (Context):
- स्थान (Location): ${city} (इस क्षेत्र के 'एग्रो-क्लाइमेटिक ज़ोन' और यहाँ की मिट्टी की प्रकृति को ध्यान में रखें)
- फसल (Crop): ${weather.crop}
- फसल का चरण (Stage): "${stage}" (उदाहरण: बुवाई, वानस्पतिक वृद्धि, फूल आना, फल बनना, परिपक्वता)
- वर्तमान मौसम (Current Weather): तापमान ${weather.temp}°C, स्थिति ${weather.condition}, आर्द्रता ${weather.humidity}%, हवा की गति ${weather.wind_speed} km/h
- मौसम का पूर्वानुमान (Forecast): ${weather.forecast_next_24h} (अगले 24 घंटे का अनुमान)

विश्लेषण निर्देश (Instructions):
1. **स्थान-विशिष्ट (Area Specific):** ${city} के क्षेत्र में इस समय कौन से कीट या रोग इस फसल में आम हैं, इस पर विचार करें।
2. **मौसम-आधारित निर्णय:**
   - यदि हवा की गति अधिक है, तो छिड़काव (Spraying) से मना करें।
   - यदि बारिश की संभावना है, तो सिंचाई (Irrigation) रोकें।
   - यदि आर्द्रता (Humidity) अधिक है, तो फफूंद (Fungus) के खतरे की जाँच करें।
3. **फसल-विशिष्ट (Crop Specific):** इस चरण ("${stage}") पर पौधे की क्या जरूरत है (नाइट्रोजन, पानी, या सुरक्षा)?

आउटपुट (Task):
किसान के लिए एक स्पष्ट और व्यक्तिगत सलाह तैयार करें (अधिकतम 3-4 वाक्य)।
1. **निर्णय:** (सिंचाई करें / रुकें / छिड़काव करें / कटाई करें)
2. **कारण:** (वैज्ञानिक कारण बहुत सरल भाषा में)
3. **सावधानी:** (यदि कोई विशेष सावधानी बरतनी हो)

नोट: भाषा हिंदी होनी चाहिए और टोन एक मददगार विशेषज्ञ की तरह होनी चाहिए।
    `;

        const result = await model.generateContent(prompt);
        const aiResponse = await result.response;
        const adviceText = aiResponse.text();

        console.log("✅ AI Advice generated");

        // 3. Send Response
        res.json({
            success: true,
            weather: weather,
            advice: adviceText
        });

    } catch (error) {
        console.error("❌ Critical Error:", error.message);
        res.status(500).json({ error: "Something went wrong" });
    }
});

// Start Server
const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Weather Server running on http://localhost:${PORT}`));