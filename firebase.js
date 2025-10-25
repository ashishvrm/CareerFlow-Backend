const admin = require("firebase-admin");
const path = require("path");

let app;
let db;

try {
  app = admin.app();
} catch {
  try {
    // Initialize with service account
    const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || "./careerflowSerKey.json";
    const serviceAccount = require(path.resolve(serviceAccountPath));
    
    app = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: serviceAccount.project_id
    });
  } catch (error) {
    console.warn("Firebase initialization failed, running in offline mode:", error.message);
    app = null;
  }
}

// Create a mock database if Firebase fails
if (app) {
  try {
    db = admin.firestore();
  } catch (error) {
    console.warn("Firestore initialization failed, using mock database");
    db = createMockDb();
  }
} else {
  db = createMockDb();
}

// In-memory storage for profiles when Firebase is unavailable
const profileStorage = new Map();

function createMockDb() {
  const mockData = new Map();
  
  const mockDb = {
    collection: (name) => ({
      doc: (id) => {
        const docRef = {
          _path: `${name}/${id}`, 
          set: async (data, options) => {
            const key = `${name}/${id}`;
            if (options?.merge && mockData.has(key)) {
              mockData.set(key, { ...mockData.get(key), ...data });
            } else {
              mockData.set(key, data);
            }
            
            // Handling for profiles - store in separate storage
            if (name === 'profiles') {
              profileStorage.set(id, data);
              console.log(`✅ Profile saved for user ${id}:`, { isComplete: data.isComplete, fullName: data.fullName });
            } else {
              console.log(`Mock DB: Set ${key}`, data);
            }
          },
          get: async () => {
            const key = `${name}/${id}`;
            let data = null;
            let exists = false;
            
            if (name === 'profiles' && profileStorage.has(id)) {
              data = profileStorage.get(id);
              exists = true;
              console.log(`✅ Profile loaded for user ${id}:`, { isComplete: data.isComplete, fullName: data.fullName });
            } else if (mockData.has(key)) {
              data = mockData.get(key);
              exists = true;
            }
            
            return {
              exists,
              data: () => data
            };
          }
        };
        return docRef;
      },
      where: (field, operator, value) => ({
        where: (field2, operator2, value2) => ({
          orderBy: () => ({
            limit: (n) => ({
              get: async () => {
                // Return applications from mock data that match both where conditions
                const apps = [];
                for (const [key, data] of mockData.entries()) {
                  if (key.startsWith(`${name}/`)) {
                    if (data[field] === value && data[field2] === value2) {
                      apps.push({
                        id: key.split('/')[1],
                        data: () => data
                      });
                    }
                  }
                }
                return {
                  docs: apps.slice(0, n),
                  empty: apps.length === 0
                };
              }
            })
          }),
          limit: (n) => ({
            get: async () => {
              const apps = [];
              for (const [key, data] of mockData.entries()) {
                if (key.startsWith(`${name}/`)) {
                  if (data[field] === value && data[field2] === value2) {
                    apps.push({
                      id: key.split('/')[1],
                      data: () => data
                    });
                  }
                }
              }
              return {
                docs: apps.slice(0, n),
                empty: apps.length === 0
              };
            }
          })
        }),
        orderBy: (orderField, direction = 'asc') => ({
          limit: (n) => ({
            get: async () => {
              const results = [];
              for (const [key, data] of mockData.entries()) {
                if (key.startsWith(`${name}/`)) {
                  if (data[field] === value) {
                    results.push({
                      id: key.split('/')[1],
                      data: () => data
                    });
                  }
                }
              }
              return {
                docs: results.slice(0, n),
                empty: results.length === 0
              };
            }
          })
        }),
        limit: (n) => ({
          get: async () => {
            const results = [];
            for (const [key, data] of mockData.entries()) {
              if (key.startsWith(`${name}/`)) {
                if (data[field] === value) {
                  results.push({
                    id: key.split('/')[1],
                    data: () => data
                  });
                }
              }
            }
            return {
              docs: results.slice(0, n),
              empty: results.length === 0
            };
          }
        })
      })
    }),
    runTransaction: async (callback) => {
      // Mock transaction object
      const mockTx = {
        get: async (ref) => {
          const data = mockData.get(ref._path) || {};
          return {
            exists: !!Object.keys(data).length,
            data: () => data
          };
        },
        set: (ref, data, options) => {
          if (options?.merge && mockData.has(ref._path)) {
            mockData.set(ref._path, { ...mockData.get(ref._path), ...data });
          } else {
            mockData.set(ref._path, data);
          }
          console.log(`Mock Transaction: Set ${ref._path}`, data);
        }
      };
      
      await callback(mockTx);
    }
  };
  
  return mockDb;
}

async function verifyIdTokenMaybe(req) {
  const requireAuth = (process.env.FIREBASE_AUTH_REQUIRED || "false").toLowerCase() === "true";
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!requireAuth) return { uid: "demo-user", email: "demo@example.com" }; 

  if (!token) {
    const err = new Error("Missing Authorization: Bearer <idToken>");
    err.status = 401;
    throw err;
  }
  
  if (!app) {
    // Return a demo user in FB is not available - for testing fallbacks
    return { uid: "demo-user", email: "demo@example.com" };
  }
  
  try {
    const decoded = await admin.auth().verifyIdToken(token);
    return decoded; 
  } catch (e) {
    console.warn("Auth verification failed, using demo user:", e.message);
    return { uid: "demo-user", email: "demo@example.com" };
  }
}

module.exports = { db, verifyIdTokenMaybe };