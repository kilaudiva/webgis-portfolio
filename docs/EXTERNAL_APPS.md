# Adding web apps by link (Google Earth Engine, ArcGIS, any URL)

Admin > **+ Web app link**. Paste the app's public address, fill in the title,
category and thumbnail like any project, and choose how visitors see it:

- **Inside my site**: the app runs in a frame on your project page, with an
  "Open in new page" button for full screen.
- **Open in a new page only**: the gallery card opens the app's own address in a new tab.

## Google Earth Engine apps
1. In the Code Editor, open **Apps > New App** and publish your script.
2. In the publish dialog, allow **anyone** to access the app, otherwise visitors
   will be asked to sign in and it will not work on your site.
3. Copy the published address (it ends up on earthengine.app) and paste it here.

## Will it embed?
Many sites forbid being shown inside other sites. Press
**Check if it can be embedded**: it reads the site's headers and tells you.
Then press **Preview** to see it for real. If it is blocked, pick
"Open in a new page only" (the form does this automatically when it detects a block).

Notes
- The link must be **https** to be embedded inside your https site.
- The check reads headers only. A few sites block framing with page scripts instead,
  which cannot be detected, so always look at the Preview.
- Apps built for desktop screens can be hard to use inside a phone-sized frame.
  For those, "new page only" is often the better choice.
