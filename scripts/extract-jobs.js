/**
 * Extract job listings from BOSS直聘 search results page.
 * The job list items are links (A tags) containing job names.
 * When a job is clicked, the detail panel appears with class .job-detail-body.
 *
 * Usage: evaluate this script on the search results page to get structured job data.
 */

/**
 * Extract all visible job links from the search results list.
 * Returns array of {index, name, url} for matching jobs.
 */
function listDevJobs() {
  var all = document.querySelectorAll("a");
  var jobs = [];
  var seen = {};
  for (var i = 0; i < all.length; i++) {
    var el = all[i];
    var text = (el.textContent || "").trim();
    var cls = el.className || "";
    var href = el.getAttribute("href") || "";

    // Only count job-name links that are visible
    if (cls.indexOf("job-name") < 0 || el.offsetParent === null) { continue; }
    if (text.length < 4 || text.length > 80) { continue; }
    if (seen[text]) { continue; }
    seen[text] = true;

    jobs.push({
      index: jobs.length,
      name: text,
      href: href
    });
  }
  return JSON.stringify(jobs);
}

/**
 * Extract the full job description from the currently visible detail panel.
 * Call this AFTER clicking a job in the list.
 */
function getJobDetail() {
  var body = document.querySelector(".job-detail-body");
  if (!body) { return "NO_DETAIL_BODY"; }
  return body.textContent.trim().substring(0, 8000);
}

/**
 * Extract key job metadata from the detail panel header.
 */
function getJobMeta() {
  var header = document.querySelector(".job-detail-header");
  var info = document.querySelector(".job-detail-info");
  var result = {
    header: header ? header.textContent.trim().substring(0, 200) : "NONE",
    info: info ? info.textContent.trim().substring(0, 200) : "NONE"
  };

  // Try to extract company/contact name from the detail
  var bossName = document.querySelector(".boss-name");
  if (bossName) {
    result.boss = bossName.textContent.trim();
  }
  return JSON.stringify(result);
}

/**
 * Find and return the ref/selector for a job by its name (partial match).
 */
function findJobLink(namePart) {
  var all = document.querySelectorAll("a");
  var results = [];
  for (var i = 0; i < all.length; i++) {
    var text = (all[i].textContent || "").trim();
    if (text.indexOf(namePart) > -1 && all[i].offsetParent !== null && text.length < 80) {
      results.push({
        text: text,
        href: all[i].getAttribute("href") || "",
        className: (all[i].className || "").substring(0, 60)
      });
    }
  }
  return JSON.stringify(results);
}

/**
 * Click a job in the list by its exact name, using Vue-safe clicking.
 */
function clickJobByName(name) {
  var all = document.querySelectorAll("a");
  for (var i = 0; i < all.length; i++) {
    var text = (all[i].textContent || "").trim();
    if (text === name && all[i].offsetParent !== null) {
      var r = all[i].getBoundingClientRect();
      var cx = r.left + r.width / 2;
      var cy = r.top + r.height / 2;
      var opts = { bubbles: true, cancelable: true, view: window, clientX: cx, clientY: cy, button: 0 };
      all[i].dispatchEvent(new MouseEvent("mousedown", opts));
      all[i].dispatchEvent(new MouseEvent("mouseup", opts));
      all[i].dispatchEvent(new MouseEvent("click", opts));
      return "CLICKED: " + text;
    }
  }
  return "NOT_FOUND: " + name;
}

/**
 * Check if the "立即沟通" button is present and visible on the detail panel.
 */
function findChatButton() {
  var all = document.querySelectorAll(".op-btn-chat, [class*=op-btn]");
  var results = [];
  for (var i = 0; i < Math.min(all.length, 5); i++) {
    results.push({
      tag: all[i].tagName,
      text: (all[i].textContent || "").trim().substring(0, 40),
      visible: all[i].offsetParent !== null,
      className: (all[i].className || "").substring(0, 60)
    });
  }
  return JSON.stringify(results);
}
