README.md
# Itinerary Generator Worker

Hi! I’m Donya, and I want to share a quick guide for this project regarding API keys and usage.

## Quick Summary  
This Cloudflare Worker accepts POST requests with a JSON payload like:  
```json
{ "destination": "Tokyo, Japan", "durationDays": 5 }

It immediately returns a response with a jobId, for example:
{ "jobId": "job-..." }

and status 202 Accepted. The itinerary generation runs asynchronously in the background, and the final result is saved in Firestore inside the itineraries collection under the document ID matching the jobId.

Required Secrets (Cloudflare Workers)
Make sure to set these secrets in your Cloudflare Worker environment, either via wrangler secret put or the Cloudflare dashboard:

* OPENAI_API_KEY: Your OpenAI API key (or equivalent if using a different LLM provider)

* FIREBASE_SERVICE_ACCOUNT_JSON: The entire service account JSON, pasted as a string. This is used to authenticate and call Firestore’s REST API.

* PROJECT_ID: Your Google Cloud project ID.

How to Call the API
Example using fetch in JavaScript:
const res = await fetch('https://<your-worker>.workers.dev/', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ destination: 'Tokyo, Japan', durationDays: 5 })
});
const data = await res.json();
console.log('jobId', data.jobId);

Firestore Structure
Generated itinerary documents are saved at:
projects/<projectId>/databases/(default)/documents/itineraries/<jobId>
Each document matches the schema described in the technical task.

Thanks for checking this out!
— Donya
