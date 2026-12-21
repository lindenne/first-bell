self.addEventListener("push", (event) => {
  if (!event.data) {
    return;
  }

  let payload = {
    title: "First Bell",
    body: "",
    href: "/",
  };

  try {
    const parsed = event.data.json();
    payload = {
      title: parsed.title || "First Bell",
      body: parsed.body || "",
      href: parsed.href || "/",
    };
  } catch {
    payload.body = event.data.text();
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/icon.svg",
      badge: "/icon.svg",
      data: { href: payload.href },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.href) || "/";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const windowClient of clientList) {
        if ("focus" in windowClient) {
          windowClient.focus();
          if ("navigate" in windowClient) {
            return windowClient.navigate(targetUrl);
          }

          return windowClient;
        }
      }

      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    }),
  );
});
