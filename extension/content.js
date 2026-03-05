// Extract job information from LinkedIn page
function extractJobData() {
  try {
    const title = document.querySelector('.job-details-jobs-unified-top-card__job-title, h1.t-24')?.innerText?.trim();
    const company = document.querySelector('.job-details-jobs-unified-top-card__company-name')?.innerText?.trim();
    const location = document.querySelector('.job-details-jobs-unified-top-card__job-insight:first-child span')?.innerText?.trim();
    const description = document.querySelector('#job-details')?.innerText?.trim();
    const url = window.location.href;

    if (!title || !company) {
      console.log('Could not find job details. Make sure you are on a LinkedIn job page.');
      return null;
    }

    return {
      title,
      company,
      location,
      description,
      url,
      id: Date.now()
    };
  } catch (error) {
    console.error('Error extracting job data:', error);
    return null;
  }
}

// Message listener from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "extract") {
    const data = extractJobData();
    sendResponse({ data });
  }
});
