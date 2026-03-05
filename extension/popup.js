document.addEventListener('DOMContentLoaded', async () => {
  const statusEl = document.getElementById('status');
  const pullBtn = document.getElementById('pull-btn');
  const previewEl = document.getElementById('preview');
  const jobTitleEl = document.getElementById('job-title');
  const companyEl = document.getElementById('company');
  const locationEl = document.getElementById('location');

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab.url.includes('linkedin.com/jobs/view') && !tab.url.includes('linkedin.com/jobs/collections')) {
    statusEl.innerHTML = '<span class="error">Not a LinkedIn job page!</span>';
    return;
  }

  statusEl.innerText = 'Extracting data...';

  // Extract data from content script
  chrome.tabs.sendMessage(tab.id, { action: "extract" }, (response) => {
    if (chrome.runtime.lastError || !response || !response.data) {
      statusEl.innerHTML = '<span class="error">Failed to extract job data. Try refreshing LinkedIn.</span>';
      return;
    }

    const { data } = response;
    
    // Show preview
    previewEl.style.display = 'block';
    jobTitleEl.innerText = data.title;
    companyEl.innerText = data.company;
    locationEl.innerText = data.location || 'Location unknown';
    
    statusEl.innerText = 'Job found! Ready to pull.';
    pullBtn.disabled = false;

    pullBtn.onclick = () => {
      // Direct data to localhost dashboard via URL
      const dashboardUrl = "http://localhost:5173/";
      const jobDataString = encodeURIComponent(JSON.stringify(data));
      const targetUrl = `${dashboardUrl}?newJob=${jobDataString}`;
      
      // Open dashboard in new tab or update existing one
      window.open(targetUrl, '_blank');
      
      statusEl.innerText = 'Pushed to dashboard!';
      pullBtn.innerText = 'Sent!';
      pullBtn.disabled = true;
    };
  });
});
