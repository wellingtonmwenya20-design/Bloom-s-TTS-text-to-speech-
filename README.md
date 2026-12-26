BLOOM TTS

Bloom Language & Voice Engine

Version: 1.0.0

Bloom TTS is a multilingual speech technology backend designed to provide text-to-speech capabilities and a foundation for speech-to-text integration.

The project is designed to support the development of African-language voice technology, including Bemba, Nyanja, Tonga and Lozi, subject to the availability of suitable speech providers and models.

---

1. FEATURES

- Text-to-speech generation.
- Multiple voice selection.
- Voice and language discovery.
- Speech-rate adjustment.
- Pitch adjustment.
- MP3 audio generation.
- REST API.
- Azure Speech integration.
- Render deployment support.

---

2. TECHNOLOGY STACK

- Node.js
- Express.js
- Azure AI Speech
- JavaScript
- REST API
- Render

---

3. PROJECT STRUCTURE

bloom-tts/
│
├── server.js
├── package.json
├── render.yaml
├── .env.example
├── .gitignore
└── README.md

---

4. REQUIREMENTS

You need:

- Node.js 20 or later.
- npm.
- An Azure Speech resource.
- A GitHub repository.
- A Render account.

---

5. INSTALLATION

Clone the repository:

git clone YOUR_GITHUB_REPOSITORY

Enter the project directory:

cd bloom-tts

Install dependencies:

npm install

---

6. ENVIRONMENT CONFIGURATION

Create a .env file.

Add:

PORT=3000
NODE_ENV=development

AZURE_SPEECH_KEY=YOUR_AZURE_KEY
AZURE_SPEECH_REGION=YOUR_AZURE_REGION

ALLOWED_ORIGINS=http://localhost:3000

Never upload your real credentials to GitHub.

---

7. RUNNING LOCALLY

Start the application:

npm start

The server should run at:

http://localhost:3000

Health endpoint:

http://localhost:3000/api/health

Voice endpoint:

http://localhost:3000/api/tts/voices

---

8. API DOCUMENTATION

Health Check

GET /api/health

Returns service status.

Retrieve Voices

GET /api/tts/voices

Returns available speech voices.

Optional language filter:

GET /api/tts/voices?language=en

Generate Speech

POST /api/tts/speak

Request body:

{
"text": "Welcome to Bloom.",
"voice": "en-US-JennyNeural",
"rate": 1,
"pitch": 0
}

Response:

MP3 audio file.

---

9. DEPLOYMENT ON RENDER

1. Upload the project to GitHub.
2. Open Render.
3. Select New Web Service.
4. Connect your GitHub repository.
5. Select Node as the runtime.
6. Set the build command to:

npm install

7. Set the start command to:

npm start

8. Add the environment variables.
9. Deploy the service.

---

10. AFRICAN LANGUAGE DEVELOPMENT

Bloom aims to expand voice support for:

- Bemba
- Nyanja
- Tonga
- Lozi
- Tumbuka
- Lamba
- Chewa
- Swahili
- Zulu
- Afrikaans

Language availability depends on the speech provider.

A language must not be advertised as supported until its voice has been tested.

---

11. FUTURE DEVELOPMENT

Planned capabilities:

- Speech-to-text.
- Real-time speech recognition.
- African-language voice development.
- Custom voice selection.
- Voice streaming.
- Audio downloads.
- Browser integration.
- Bloom AI integration.
- Mobile-friendly interface.
- Additional speech providers.

---

12. SECURITY

- Keep API credentials private.
- Use HTTPS in production.
- Configure allowed frontend origins.
- Apply request limits.
- Validate user input.
- Monitor service usage.
- Avoid exposing provider credentials to browsers.

---

13. PROJECT STATUS

Project: Bloom TTS

Version: 1.0.0

Status: Initial backend development.

This release is a starting point, not a fully completed speech platform. Further integration, testing and frontend development are required.

---

BLOOM TTS

Building multilingual voice technology for Africa.
