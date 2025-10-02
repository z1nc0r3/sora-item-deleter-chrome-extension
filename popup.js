const tokenInput = document.getElementById('token');
const saveBtn = document.getElementById('save');
const statusArea = document.getElementById('status');

function showStatus(message, isError = false) {
  statusArea.textContent = message;
  statusArea.classList.toggle('error', isError);
}

chrome.storage.local.get(['bearerToken'], (result) => {
  if (chrome.runtime.lastError) {
    showStatus('Could not load token', true);
    return;
  }
  tokenInput.value = result.bearerToken || '';
});

saveBtn.addEventListener('click', () => {
  const token = tokenInput.value.trim();
  chrome.storage.local.set({ bearerToken: token }, () => {
    if (chrome.runtime.lastError) {
      showStatus('Save failed', true);
      return;
    }
    showStatus('Saved');
    setTimeout(() => {
      showStatus('');
    }, 2000);
  });
});
