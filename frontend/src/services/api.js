import axios from 'axios';

const api = axios.create({
  baseURL: '/api'  // Proxied by Vite to http://localhost:8000
});

// Search
export const searchLegal = async (query, language = "en", filters = null, page = 0, search_type = "hybrid") => {
  const { data } = await api.post('/search', { query, language, filters, page, search_type });
  return data;
};

export const getSearchHistory = async () => {
  const { data } = await api.get('/search-history');
  return data;
};

// Saved Cases
export const getSavedCases = async () => {
  const { data } = await api.get('/saved-cases');
  return data;
};

export const deleteSavedCase = async (id) => {
  const { data } = await api.delete(`/saved-cases/${id}`);
  return data;
};

// Documents
export const listDocuments = async () => {
  const { data } = await api.get('/documents');
  return data;
};

export const getDocument = async (id) => {
  const { data } = await api.get(`/documents/${id}`);
  return data;
};

export const deleteDocument = async (id) => {
  const { data } = await api.delete(`/documents/${id}`);
  return data;
};

// Upload.jsx passes: uploadDocument(file, language, onProgressCallback)
export const uploadDocument = async (file, language = "en", onUploadProgress) => {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post(`/documents/upload?language=${language}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: onUploadProgress || undefined
  });
  return data;
};

export const summarizeDocument = async (document_id, format_type = "full", language = "en") => {
  const { data } = await api.post('/summarize', { document_id, format_type, language });
  return data;
};

export const getDeadlines = async (document_id) => {
  const { data } = await api.get(`/deadlines/${document_id}`);
  return data;
};

// Chat
export const sendChatMessage = async (message, session_id, language = "en", document_id = null) => {
  const { data } = await api.post('/chat', { message, session_id, language, document_id });
  return data;
};

export const listChatSessions = async () => {
  const { data } = await api.get('/chat/sessions/list');
  return data;
};

export const getChatHistory = async (session_id) => {
  const { data } = await api.get(`/chat/${session_id}/history`);
  return data;
};

// Analytics & Dashboard
export const checkHealth = async () => {
  const { data } = await api.get('/health');
  return data;
};

export const getStats = async () => {
  const { data } = await api.get('/stats');
  return data;
};

export const predictOutcome = async (case_details, language = "en") => {
  const { data } = await api.post('/predict-outcome', { case_details, language });
  return data;
};

export const detectContradictions = async (document_id_1, document_id_2) => {
  const { data } = await api.post('/detect-contradictions', { document_id_1, document_id_2 });
  return data;
};
