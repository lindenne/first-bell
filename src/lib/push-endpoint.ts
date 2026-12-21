const PUSH_SERVICE_HOSTS = [
  "fcm.googleapis.com",
  "push.services.mozilla.com",
  "notify.windows.com",
  "push.apple.com",
];

/** The server posts to this address, so only real browser push services count. */
export function isPushServiceUrl(endpoint: string): boolean {
  if (!URL.canParse(endpoint)) {
    return false;
  }

  const { protocol, hostname, port } = new URL(endpoint);

  return (
    protocol === "https:" &&
    port === "" &&
    PUSH_SERVICE_HOSTS.some(
      (serviceHost) =>
        hostname === serviceHost || hostname.endsWith(`.${serviceHost}`),
    )
  );
}
