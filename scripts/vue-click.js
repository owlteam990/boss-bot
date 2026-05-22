/**
 * BOSS直聘 Vue-safe click utility.
 * BOSS直聘 uses Vue.js with custom event delegation. Simple .click() does NOT
 * trigger Vue's event handlers. You MUST dispatch a full mouse event sequence
 * (mousedown → mouseup → click) with coordinates for Vue to respond.
 *
 * Usage via kimi-webbridge evaluate:
 *   curl ... -d '{"action":"evaluate","args":{"code":"<this script>; vueClick(document.querySelector(\".op-btn-chat\"));"}}'
 */

function vueClick(el) {
  if (!el) { return "ERROR: element is null"; }
  var r = el.getBoundingClientRect();
  var cx = r.left + r.width / 2;
  var cy = r.top + r.height / 2;
  var opts = { bubbles: true, cancelable: true, view: window, clientX: cx, clientY: cy, button: 0 };
  el.dispatchEvent(new MouseEvent("mousedown", opts));
  el.dispatchEvent(new MouseEvent("mouseup", opts));
  el.dispatchEvent(new MouseEvent("click", opts));
  return "clicked " + (el.textContent || "").trim().substring(0, 40);
}

/**
 * Find an element whose trimmed textContent equals `text`, then Vue-click it.
 * Only considers elements with offsetParent !== null (visible).
 * Optionally filter by tagName.
 */
function vueClickByText(text, tagName) {
  var all = document.querySelectorAll("*");
  for (var i = 0; i < all.length; i++) {
    var el = all[i];
    if ((el.textContent || "").trim() === text && el.offsetParent !== null) {
      if (tagName && el.tagName !== tagName) { continue; }
      return vueClick(el);
    }
  }
  return "NOT_FOUND: " + text;
}

/**
 * Find all elements whose textContent contains `substr`, return info.
 */
function findText(substr, maxResults) {
  maxResults = maxResults || 10;
  var all = document.querySelectorAll("*");
  var results = [];
  for (var i = 0; i < all.length && results.length < maxResults; i++) {
    var el = all[i];
    if ((el.textContent || "").indexOf(substr) > -1 && el.offsetParent !== null) {
      results.push({
        tag: el.tagName,
        className: (el.className || "").substring(0, 60),
        text: (el.textContent || "").trim().substring(0, 80)
      });
    }
  }
  return JSON.stringify(results);
}
