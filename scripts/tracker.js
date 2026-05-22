/**
 * Applied jobs tracker — prevent duplicate applications.
 *
 * On each "立即沟通" click + send, record the job href so future
 * runs skip it.  The tracking file lives at ../applied-jobs.json
 * relative to this script's location.
 *
 * Usage via kimi-webbridge evaluate:
 *   tracker.js + "; isApplied('/job_detail/xxx.html');"
 *   tracker.js + "; markApplied('职位名', '/job_detail/xxx.html', '公司名');"
 */

/**
 * Read the tracking file from disk.  The path is resolved relative to
 * the SKILL_DIR.  Caller must set SKILL_DIR before invoking these
 * functions (see SKILL.md).
 */
function loadTrackingData() {
  // When running in kimi-webbridge evaluate, we can't access the file
  // system.  Instead, SKILL.md instructs Claude to read applied-jobs.json
  // via the Read tool and pass the data to these functions.
  return [];
}

/**
 * Check whether a job (by href) has already been applied to.
 * `existingData` is the parsed applied-jobs.json array.
 */
function isApplied(href, existingData) {
  var data = existingData || [];
  for (var i = 0; i < data.length; i++) {
    if (data[i].href === href) {
      return JSON.stringify({ found: true, entry: data[i] });
    }
  }
  return JSON.stringify({ found: false });
}

/**
 * Build the JS snippet that would mark a job as applied.
 * Returns a JSON representation of the updated tracking array.
 * `existingData` is the parsed applied-jobs.json array.
 */
function markAppliedEntry(jobName, href, company, existingData) {
  var data = existingData ? JSON.parse(JSON.stringify(existingData)) : [];
  var now = new Date().toISOString();
  data.push({
    name: jobName,
    href: href,
    company: company || "",
    appliedAt: now
  });
  return JSON.stringify(data, null, 2);
}

/**
 * Build the dedup filter for a list of jobs.
 * Given listDevJobs() output and existingData, return only new jobs.
 */
function filterNewJobs(jobsJson, existingData) {
  var jobs = typeof jobsJson === "string" ? JSON.parse(jobsJson) : jobsJson;
  var data = existingData || [];
  var seen = {};
  for (var i = 0; i < data.length; i++) {
    seen[data[i].href] = true;
  }
  var filtered = [];
  for (var j = 0; j < jobs.length; j++) {
    if (!seen[jobs[j].href]) {
      filtered.push(jobs[j]);
    }
  }
  return JSON.stringify(filtered);
}

/**
 * Pretty-print summary of already-applied jobs for the current search.
 */
function appliedSummary(jobsJson, existingData) {
  var jobs = typeof jobsJson === "string" ? JSON.parse(jobsJson) : jobsJson;
  var data = existingData || [];
  var seen = {};
  for (var i = 0; i < data.length; i++) {
    seen[data[i].href] = true;
  }
  var skipped = 0;
  for (var j = 0; j < jobs.length; j++) {
    if (seen[jobs[j].href]) { skipped++; }
  }
  return JSON.stringify({
    total: jobs.length,
    alreadyApplied: skipped,
    new: jobs.length - skipped
  });
}
