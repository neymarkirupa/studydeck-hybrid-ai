# StudyDeck

**Make your notes stick.** StudyDeck turns user-provided study notes into exactly five flashcards and three practice questions. Every item must include a verbatim source quote found in the notes; the app rejects missing, incorrectly counted, malformed, or unanchored output. Check those quotes and answers yourself: a matching quote does not prove that the model interpreted it correctly. This is a study aid, not an authoritative source.

## Privacy and inference

- StudyDeck does not save notes, outputs, or history to local storage, cookies, or a server. They live in page memory until you clear them, refresh, or close the tab. Clear does not erase anything previously copied to your clipboard.
- The default is **on-device only**. If cloud fallback remains off, the app requests on-device inference only and does not intentionally send the study notes to the cloud. This requires a supported desktop Chrome version and an available on-device model.
- The separate **Allow cloud fallback** switch is off by default. When turned on, Firebase AI Logic prefers on-device inference and may send the notes to Google-hosted Gemini if needed. The result shows the inference source reported by Firebase (`ON DEVICE`, `CLOUD FALLBACK`, or `SOURCE UNKNOWN`).
- Only paste material you are allowed to share. Avoid personal, confidential, or sensitive information. Firebase configuration is not a secret boundary, and App Check is not a guarantee of privacy.
- The UI displays no generated kit until it has exactly five flashcards, three questions, and a source quote for every item that exactly appears in the supplied notes. This checks quote presence and shape, not whether the answer is semantically correct; always verify the material yourself.

## Run locally

Requirements: Node.js 20.19+ or 22.12+, npm, a Firebase project with Firebase AI Logic enabled, and a reCAPTCHA v3 site key registered for your development origin.

1. Copy `.env.example` to `.env.local` and fill in the Firebase web app values from Firebase Console.
2. Enable Firebase AI Logic in the project and configure App Check enforcement for Firebase AI Logic.
3. For local development only, set `VITE_FIREBASE_APPCHECK_DEBUG=true`. Start the app, copy the debug token printed in the browser console, and register it in Firebase App Check. Never commit or publish the token.
4. Install and start:

   ```sh
   npm install
   npm run dev
   ```

On-device inference requires a compatible desktop Chrome with the Prompt API and Gemini Nano available. Model availability and browser support may vary, and the initial model download may take time. If the device model is unavailable, the request fails while cloud fallback is off; it does not silently switch to cloud.

## Firebase AI Logic and App Check

StudyDeck uses the modular Firebase JavaScript SDK (`firebase/ai`) with `InferenceMode.ONLY_ON_DEVICE` while cloud fallback is off and `InferenceMode.PREFER_ON_DEVICE` only after the user enables fallback. Firebase's reported `response.inferenceSource` is used for the result label. On-device model initialization is started only after a study-kit submission.

Required Vite variables:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_APPCHECK_SITE_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN` (optional)

For production, register the web app with a production App Check provider and enforce App Check for Firebase AI Logic. Add the deployed domain to the reCAPTCHA v3 key's allowed domains. The debug provider is development-only; never deploy debug tokens or debug builds. Firebase web configuration identifies the project but is not an authorization boundary. Do not put Gemini API keys, debug tokens, or service-account credentials in this repository.

The GitHub Pages workflow reads public Firebase configuration from Actions repository variables named `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_APP_ID`, and `FIREBASE_APPCHECK_SITE_KEY`. Configure them before deploying. Without Firebase project settings, the app intentionally stays in its configuration-missing state. Inference and its reported source cannot be verified in this build until configured against your Firebase project and a supported device.

## Test and build

```sh
npm test
npm run build
```
