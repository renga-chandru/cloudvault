const axios = require('axios');

async function runTests() {
  const API_URL = 'http://localhost:3000/api';

  // 1. Create two users
  const ownerRes = await axios.post(`${API_URL}/auth/register`, { name: 'Owner', email: 'owner29379@test.com', password: 'password123' });
  const ownerToken = ownerRes.data.token;
  
  const recipientRes = await axios.post(`${API_URL}/auth/register`, { name: 'Recipient', email: 'recipient26314@test.com', password: 'password123' });
  const recipientToken = recipientRes.data.token;

  console.log('Users created successfully.');

  const ownerAxios = axios.create({ baseURL: API_URL, headers: { Authorization: `Bearer ${ownerToken}` } });
  const recAxios = axios.create({ baseURL: API_URL, headers: { Authorization: `Bearer ${recipientToken}` } });

  // 2. Owner creates a folder
  const folderRes = await ownerAxios.post('/folders', { name: 'SharedFolder' });
  const folderId = folderRes.data._id;
  
  // 3. Owner shares folder with Viewer permission
  await ownerAxios.post('/shares', { resourceType: 'folder', resourceId: folderId, email: 'recipient26314@test.com', permission: 'viewer' });
  
  console.log('Folder shared as viewer.');

  // 4. Recipient tries to rename folder (should fail)
  try {
    await recAxios.patch(`/folders/${folderId}`, { name: 'HackedFolder' });
    console.error('FAIL: Recipient renamed viewer folder');
  } catch (e) {
    if (e.response.status === 403) console.log('PASS: Viewer cannot rename folder');
    else console.error('FAIL:', e.response.data);
  }

  // 5. Owner updates permission to Editor
  const shares = await ownerAxios.get(`/shares/resource/folder/${folderId}`);
  const shareId = shares.data[0]._id;
  await ownerAxios.patch(`/shares/${shareId}`, { permission: 'editor' });

  console.log('Permission updated to editor.');

  // 6. Recipient renames folder (should succeed)
  try {
    await recAxios.patch(`/folders/${folderId}`, { name: 'RenamedSharedFolder' });
    console.log('PASS: Editor renamed folder');
  } catch (e) {
    console.error('FAIL:', e.response?.data || e.message);
  }

  // 7. Recipient tries to permanently delete folder (should fail)
  try {
    await recAxios.delete(`/folders/${folderId}/permanent`);
    console.error('FAIL: Recipient permanently deleted owner folder');
  } catch (e) {
    if (e.response.status === 403) console.log('PASS: Editor cannot permanently delete owner folder');
    else console.error('FAIL:', e.response.data);
  }

  // 8. Recipient fetches "Shared with me"
  const sharedRes = await recAxios.get('/shares/shared-with-me');
  if (sharedRes.data.folders.length === 1 && sharedRes.data.folders[0].name === 'RenamedSharedFolder') {
    console.log('PASS: Shared with me returns the folder');
  } else {
    console.error('FAIL: Shared with me missing folder');
  }

  console.log('Testing completed.');
}

runTests().catch(console.error);
