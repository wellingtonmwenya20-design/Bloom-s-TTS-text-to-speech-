import express from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const AZURE_KEY = process.env.AZURE_SPEECH_KEY;
const AZURE_REGION = process.env.AZURE_SPEECH_REGION;

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "")
.split(",")
.map(origin => origin.trim())
.filter(Boolean);

app.disable("x-powered-by");

app.use(helmet());

app.use(cors({
origin(origin, callback) {
if (!origin || ALLOWED_ORIGINS.length === 0 ||
ALLOWED_ORIGINS.includes(origin)) {
return callback(null, true);
}

return callback(new Error("Origin not allowed"));

}
}));

app.use(express.json({ limit: "32kb" }));

app.use("/api/", rateLimit({
windowMs: 60 * 1000,
limit: 30,
standardHeaders: "draft-7",
legacyHeaders: false
}));

app.use((req, res, next) => {
res.setHeader("Cache-Control", "no-store");
next();
});

let cachedVoices = null;
let voicesCachedAt = 0;

const VOICE_CACHE_DURATION = 60 * 60 * 1000;

function isAzureConfigured() {
return Boolean(AZURE_KEY && AZURE_REGION);
}

function escapeXML(value) {
return String(value)
.replaceAll("&", "&")
.replaceAll("<", "<")
.replaceAll(">", ">")
.replaceAll('"', """)
.replaceAll("'", "'");
}

function validateRegion(region) {
return /^[a-z0-9-]+$/i.test(region);
}

async function getAzureVoices() {
if (!isAzureConfigured()) {
throw new Error("Azure Speech credentials are not configured.");
}

if (!validateRegion(AZURE_REGION)) {
throw new Error("Invalid Azure Speech region.");
}

const now = Date.now();

if (
cachedVoices &&
now - voicesCachedAt < VOICE_CACHE_DURATION
) {
return cachedVoices;
}

const response = await fetch(
"https://${AZURE_REGION}.tts.speech.microsoft.com/cognitiveservices/voices/list",
{
method: "GET",
headers: {
"Ocp-Apim-Subscription-Key": AZURE_KEY
},
signal: AbortSignal.timeout(15000)
}
);

if (!response.ok) {
throw new Error("Unable to retrieve Azure voices.");
}

const voices = await response.json();

cachedVoices = voices.map(voice => ({
name: voice.Name,
shortName: voice.ShortName,
locale: voice.Locale,
gender: voice.Gender,
localName: voice.LocalName,
displayName: voice.DisplayName,
provider: "azure"
}));

voicesCachedAt = now;

return cachedVoices;
}

// Health check
app.get("/api/health", (req, res) => {
res.json({
success: true,
service: "Bloom TTS",
version: "1.0.0",
status: "online",
azureConfigured: isAzureConfigured()
});
});

// Supported language and voice information
app.get("/api/tts/voices", async (req, res) => {
try {
const voices = await getAzureVoices();

const language = req.query.language;

const filteredVoices = language
  ? voices.filter(voice =>
      voice.locale.toLowerCase().startsWith(
        String(language).toLowerCase()
      )
    )
  : voices;

res.json({
  success: true,
  count: filteredVoices.length,
  voices: filteredVoices
});

} catch (error) {
console.error("Voice retrieval error:", error.message);

res.status(503).json({
  success: false,
  error: "Voice service is currently unavailable."
});

}
});

// Text-to-speech generation
app.post("/api/tts/speak", async (req, res) => {
try {
if (!isAzureConfigured()) {
return res.status(503).json({
success: false,
error: "Speech provider is not configured."
});
}

const { text, voice, rate, pitch } = req.body || {};

if (
  typeof text !== "string" ||
  !text.trim() ||
  text.length > 5000
) {
  return res.status(400).json({
    success: false,
    error: "Text must contain between 1 and 5000 characters."
  });
}

if (
  typeof voice !== "string" ||
  !/^[a-zA-Z0-9-]{3,100}$/.test(voice)
) {
  return res.status(400).json({
    success: false,
    error: "A valid voice name is required."
  });
}

const speechRate = Number(rate ?? 1);
const speechPitch = Number(pitch ?? 0);

if (
  !Number.isFinite(speechRate) ||
  speechRate < 0.5 ||
  speechRate > 2
) {
  return res.status(400).json({
    success: false,
    error: "Speech rate must be between 0.5 and 2."
  });
}

if (
  !Number.isFinite(speechPitch) ||
  speechPitch < -20 ||
  speechPitch > 20
) {
  return res.status(400).json({
    success: false,
    error: "Pitch must be between -20 and 20."
  });
}

const voices = await getAzureVoices();

const selectedVoice = voices.find(
  item => item.shortName === voice
);

if (!selectedVoice) {
  return res.status(400).json({
    success: false,
    error: "The selected voice is unavailable."
  });
}

const safeText = escapeXML(text.trim());
const safeVoice = escapeXML(selectedVoice.shortName);
const locale = escapeXML(selectedVoice.locale);

const ratePercent = Math.round(
  (speechRate - 1) * 100
);

const pitchValue = speechPitch >= 0
  ? `+${speechPitch}Hz`
  : `${speechPitch}Hz`;

const ssml = `
  <speak version="1.0"
    xmlns="http://www.w3.org/2001/10/synthesis"
    xml:lang="${locale}">
    <voice name="${safeVoice}">
      <prosody
        rate="${ratePercent >= 0 ? "+" : ""}${ratePercent}%"
        pitch="${pitchValue}">
        ${safeText}
      </prosody>
    </voice>
  </speak>
`;

const response = await fetch(
  `https://${AZURE_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`,
  {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": AZURE_KEY,
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat":
        "audio-24khz-48kbitrate-mono-mp3"
    },
    body: ssml,
    signal: AbortSignal.timeout(30000)
  }
);

if (!response.ok) {
  console.error(
    "Azure speech generation failed:",
    response.status
  );

  return res.status(502).json({
    success: false,
    error: "Speech generation failed."
  });
}

const audio = Buffer.from(
  await response.arrayBuffer()
);

res.setHeader("Content-Type", "audio/mpeg");
res.setHeader("Content-Length", audio.length);
res.setHeader(
  "Content-Disposition",
  'inline; filename="bloom-speech.mp3"'
);

return res.send(audio);

} catch (error) {
console.error("TTS generation error:", error.message);

return res.status(500).json({
  success: false,
  error: "An unexpected speech generation error occurred."
});

}
});

// 404 handler
app.use((req, res) => {
res.status(404).json({
success: false,
error: "Endpoint not found."
});
});

// General error handler
app.use((error, req, res, next) => {
console.error("Server error:", error.message);

if (res.headersSent) {
return next(error);
}

res.status(500).json({
success: false,
error: "Internal server error."
});
});

app.listen(PORT, "0.0.0.0", () => {
console.log("Bloom TTS running on port ${PORT}");
});
