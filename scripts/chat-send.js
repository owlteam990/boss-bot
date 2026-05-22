/**
 * BOSS直聘 chat page - open conversation and send message.
 *
 * Critical: The chat input is a [contenteditable=true] DIV, NOT a textarea.
 * Textareas on the chat page are hidden. Use kimi-webbridge's `fill` action
 * with selector "[contenteditable=true]" which handles contenteditable mode.
 *
 * The send button is: BUTTON.btn-v2.btn-sure-v2.btn-send
 * After sending, the button temporarily gets class "disabled" — that's normal.
 *
 * Usage (via kimi-webbridge):
 *   1. Navigate to https://www.zhipin.com/web/geek/chat
 *   2. evaluate this script to open the first conversation
 *   3. Use fill action on [contenteditable=true]
 *   4. evaluate to click send button
 */

/**
 * Open the first conversation in the sidebar by Vue-clicking .friend-content.
 * Returns the contact name for verification.
 */
function openFirstConversation() {
  var fc = document.querySelector(".friend-content");
  if (!fc) { return "NO_FRIEND_CONTENT"; }
  var r = fc.getBoundingClientRect();
  var cx = r.left + r.width / 2;
  var cy = r.top + r.height / 2;
  var opts = { bubbles: true, cancelable: true, view: window, clientX: cx, clientY: cy, button: 0 };
  fc.dispatchEvent(new MouseEvent("mousedown", opts));
  fc.dispatchEvent(new MouseEvent("mouseup", opts));
  fc.dispatchEvent(new MouseEvent("click", opts));
  return "OPENED: " + (fc.textContent || "").trim().substring(0, 80);
}

/**
 * Open a conversation whose .friend-content text contains `name`.
 */
function openConversationByName(name) {
  var all = document.querySelectorAll(".friend-content");
  for (var i = 0; i < all.length; i++) {
    if ((all[i].textContent || "").indexOf(name) > -1) {
      var r = all[i].getBoundingClientRect();
      var cx = r.left + r.width / 2;
      var cy = r.top + r.height / 2;
      var opts = { bubbles: true, cancelable: true, view: window, clientX: cx, clientY: cy, button: 0 };
      all[i].dispatchEvent(new MouseEvent("mousedown", opts));
      all[i].dispatchEvent(new MouseEvent("mouseup", opts));
      all[i].dispatchEvent(new MouseEvent("click", opts));
      return "OPENED: " + (all[i].textContent || "").trim().substring(0, 80);
    }
  }
  return "NOT_FOUND: " + name;
}

/**
 * Click the send button. Skips disabled buttons.
 */
function clickSendButton() {
  var all = document.querySelectorAll("*");
  for (var i = 0; i < all.length; i++) {
    var el = all[i];
    if ((el.textContent || "").trim() === "发送"
        && el.offsetParent !== null
        && el.tagName === "BUTTON"
        && el.className.indexOf("disabled") < 0) {
      el.click();
      return "SENT: " + el.className;
    }
  }
  return "SEND_BTN_NOT_FOUND";
}

/**
 * Verify the last sent message appears on the page.
 */
function getLastMessages(count) {
  count = count || 3;
  var msgs = document.querySelectorAll(".msg-text, [class*=message], [class*=chat-msg]");
  var result = [];
  var start = Math.max(0, msgs.length - count);
  for (var i = start; i < msgs.length; i++) {
    result.push((msgs[i].textContent || "").trim().substring(0, 120));
  }
  return JSON.stringify(result);
}
