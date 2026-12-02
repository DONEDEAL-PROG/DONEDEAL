# PWA preview checklist
- Open the Cloudflare Pages branch preview over HTTPS; verify manifest and service worker in browser developer tools.
- Install from Chrome/Edge and from Safari Share > Add to Home Screen on iPhone. The install button is shown in the footer when the browser offers installation or on iOS.
- Verify home, shop, brand pages, wishlist, account, cart, checkout and admin workflows online.
- Go offline and navigate to home/shop: only the generic offline page should appear. API, payment and account requests are not cached or intercepted.
- Reconnect and check live inventory and checkout. Never submit a real payment during preview testing.
- The icon uses the official silver-and-pink Done Deal emblem, centered on a square dark background. Browser-managed splash screens vary.
- Updates follow normal service-worker lifecycle; close installed app tabs to activate a waiting worker. No forced reload.
- No push notifications or offline ordering in this change.
