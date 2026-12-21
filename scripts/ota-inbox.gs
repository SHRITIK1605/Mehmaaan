/**
 * Mehmaaan OTA inbox (Google Apps Script)
 *
 * Runs inside the Mehmaaan Gmail inbox (hellomehmaaan@gmail.com) that hosts forward
 * their OTA booking emails to. Every 5 minutes it sends each new email to
 * https://mehmaaan.in/api/inbound-email, then labels it and cleans up.
 *
 * Setup (once):
 *  1. Sign in to the Mehmaaan Gmail account, open https://script.google.com, New project,
 *     paste this file.
 *  2. Project Settings > Script properties: add
 *       ENDPOINT = https://mehmaaan.in/api/inbound-email   (or a preview URL)
 *       SECRET   = same value as INBOUND_EMAIL_SECRET in Vercel
 *  3. Run setup() once and accept the Gmail permission prompt.
 *
 * Privacy: emails that are not from an OTA are moved to Trash right away.
 * Processed OTA emails are kept KEEP_DAYS days (to re-check a parse) and then trashed.
 */

var KEEP_DAYS = 7;
var DONE = "mehmaaan/done";
var REVIEW = "mehmaaan/needs-review";
var FAILED = "mehmaaan/failed";

function setup() {
  [DONE, REVIEW, FAILED].forEach(function (n) { GmailApp.getUserLabelByName(n) || GmailApp.createLabel(n); });
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("processInbox").timeBased().everyMinutes(5).create();
  ScriptApp.newTrigger("purgeOld").timeBased().everyDays(1).atHour(3).create();
}

function processInbox() {
  var props = PropertiesService.getScriptProperties();
  var endpoint = props.getProperty("ENDPOINT");
  var secret = props.getProperty("SECRET");
  var labels = {
    done: GmailApp.getUserLabelByName(DONE),
    review: GmailApp.getUserLabelByName(REVIEW),
    failed: GmailApp.getUserLabelByName(FAILED),
  };
  var threads = GmailApp.search("in:inbox -label:" + DONE.replace("/", "-") + " -label:" + FAILED.replace("/", "-") + " newer_than:3d", 0, 50);
  threads.forEach(function (thread) {
    var ok = true;
    var review = false;
    var keep = false;
    thread.getMessages().forEach(function (msg) {
      var res = UrlFetchApp.fetch(endpoint, {
        method: "post",
        contentType: "application/json",
        headers: { "x-mehmaaan-secret": secret },
        payload: JSON.stringify({ raw: msg.getRawContent() }),
        muteHttpExceptions: true,
      });
      if (res.getResponseCode() !== 200) { ok = false; return; }
      var out = JSON.parse(res.getContentText());
      if (out.status === "needs_review") review = true;
      if (out.status !== "ignored") keep = true;
    });
    if (!ok) { thread.addLabel(labels.failed); return; }
    if (!keep) { thread.moveToTrash(); return; } // not an OTA booking email: don't keep it
    thread.addLabel(labels.done);
    if (review) thread.addLabel(labels.review);
    thread.moveToArchive();
  });
}

function purgeOld() {
  GmailApp.search("label:" + DONE.replace("/", "-") + " older_than:" + KEEP_DAYS + "d", 0, 200)
    .forEach(function (t) { t.moveToTrash(); });
}
