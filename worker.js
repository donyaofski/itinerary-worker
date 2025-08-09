// Donya's worker.js
// Entry: POST / -> returns { jobId } 202, and kicks off background generation.

import { createFirestoreDocument, updateFirestoreDocument } from './firestore.js';
import { callLLMForItinerary } from './itineraryPrompt.js';

addEventListener('fetch', event => {
  event.respondWith(handleRequest(event));
});

async function handleRequest(event) {
  const req = event.request;
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Only POST allowed' }), { status: 405 });
  }

  let body;
  try {
    body = await req.json();
  } catch (err) {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), { status: 400 });
  }

  const { destination, durationDays } = body;

  if (!destination || !Number.isInteger(durationDays) || durationDays <= 0) {
    return new Response(JSON.stringify({ error: 'destination (string) and durationDays (positive integer) required' }), { status: 400 });
  }

  // small helper to make a UUID-like id (good enough for test)
  const jobId = generateJobId();

  // create a "processing" document in Firestore immediately
  try {
    const doc = {
      status: 'processing',
      destination,
      durationDays,
      createdAt: new Date().toISOString(),
      completedAt: null,
      itinerary: null,
      error: null
    };

    // Create doc with jobId as document ID
    await createFirestoreDocument(jobId, doc);
  } catch (err) {
    // If Firestore create failed, return error (we must fail fast)
    console.error('Failed to create Firestore doc', err);
    return new Response(JSON.stringify({ error: 'Failed to create job' }), { status: 500 });
  }

  // Kick off background generation — do not block response
  // event.waitUntil ensures Cloudflare keeps worker running to finish the async task
  event.waitUntil(backgroundGenerate(jobId, destination, durationDays));

  // immediate response
  return new Response(JSON.stringify({ jobId }), {
    status: 202,
    headers: { 'Content-Type': 'application/json' }
  });
}

async function backgroundGenerate(jobId, destination, durationDays) {
  try {
    // call the LLM and get a structured itinerary object (or throw)
    const itinerary = await callLLMForItinerary({ destination, durationDays, jobId });

    // update Firestore doc to completed
    const completedAt = new Date().toISOString();
    await updateFirestoreDocument(jobId, {
      status: 'completed',
      itinerary,
      completedAt,
      error: null
    });

    console.log(`[${jobId}] Completed successfully.`);
  } catch (err) {
    console.error(`[${jobId}] Generation failed:`, err);
    // set status to failed with error message
    const message = (err && err.message) ? err.message : String(err);
    await updateFirestoreDocument(jobId, {
      status: 'failed',
      itinerary: null,
      completedAt: new Date().toISOString(),
      error: message
    });
  }
}

function generateJobId() {
  // small readable UUID (not crypto strong, but OK for take-home)
  const s4 = () => Math.floor((1 + Math.random()) * 0x10000).toString(16).substring(1);
  return `job-${s4()}-${s4()}-${s4()}`;
}
