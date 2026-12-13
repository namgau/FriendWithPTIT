// The extension only opens the first-party web app; it never handles passwords,
// reads page content or injects code into other sites.
const APP_URL = 'https://app.thangtechno.id.vn/app/';
let opening = false;
chrome.action.onClicked.addListener(async () => {
  if (opening) return;
  opening = true;
  try {
    const { fwpWindowId } = await chrome.storage.session.get('fwpWindowId');
    if (Number.isInteger(fwpWindowId)) {
      try {
        await chrome.windows.get(fwpWindowId);
        await chrome.windows.update(fwpWindowId, { focused: true });
        return;
      } catch { /* The previous app window has been closed. */ }
    }
    const window = await chrome.windows.create({url: APP_URL, type:'popup', width:540, height:860, focused:true});
    if (window?.id !== undefined) await chrome.storage.session.set({fwpWindowId:window.id});
  } catch (error) {
    console.error('Unable to open FriendWithPTIT:', error.message);
  } finally {
    opening = false;
  }
});
