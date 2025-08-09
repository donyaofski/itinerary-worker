// firestore.js
// Responsibilities:
// - Normally talks to Google Firestore, but here we disable real calls because no GCP creds.

// Dummy mode: skip Google OAuth
const GOOGLE_OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const FIRESTORE_BASE = (projectId) => `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;

// Instead of reading real envs, we provide dummy values so code doesn't crash
const SERVICE_ACCOUNT_JSON = {}; // empty object since no real Google creds
const GCP_PROJECT_ID = 'dummy-project'; // fake project ID

// Exports
export async function createFirestoreDocument(documentId, data) {
  console.warn('[Firestore disabled] createFirestoreDocument called — returning fake success');
  return { name: `projects/${GCP_PROJECT_ID}/databases/(default)/documents/itineraries/${documentId}`, fields: data };
}

export async function updateFirestoreDocument(documentId, data) {
  console.warn('[Firestore disabled] updateFirestoreDocument called — returning fake success');
  return { name: `projects/${GCP_PROJECT_ID}/databases/(default)/documents/itineraries/${documentId}`, fields: data };
}

// ----------------- Helper: JS -> Firestore "fields" -----------------
function jsToFirestoreFields(obj) {
  const fields = {};
  for (const key of Object.keys(obj)) {
    fields[key] = valueToFirestore(obj[key]);
  }
  return fields;
}

function valueToFirestore(val) {
  if (val === null) return { nullValue: null };
  if (typeof val === 'string') return { stringValue: val };
  if (typeof val === 'number' && Number.isInteger(val)) return { integerValue: String(val) };
  if (typeof val === 'number') return { doubleValue: val };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map(v => valueToFirestore(v)) } };
  }
  if (typeof val === 'object') {
    return { mapValue: { fields: jsToFirestoreFields(val) } };
  }
  return { stringValue: String(val) };
}

// ----------------- Google OAuth dummy -----------------
async function getAccessToken() {
  // No Google creds, so just return a fake token
  return 'fake-access-token';
}
