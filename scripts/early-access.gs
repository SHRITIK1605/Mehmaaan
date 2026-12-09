var SHEET_NAME = "Early access";

function doPost(e) {
  var body = {};
  try {
    body = JSON.parse(e.postData.contents);
  } catch (error) {
    body = e.parameter || {};
  }
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = SpreadsheetApp.getActiveSpreadsheet().insertSheet(SHEET_NAME);
    sheet.appendRow(["Submitted at", "Name", "Contact", "Company name", "Property name / link", "Message"]);
  }
  sheet.appendRow([
    body.submittedAt || new Date().toISOString(),
    body.name || "",
    body.contact || "",
    body.company || "",
    body.property || "",
    body.message || "",
  ]);
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}
