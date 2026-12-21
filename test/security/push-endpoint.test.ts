import { describe, expect, it } from "vitest";
import { isPushServiceUrl } from "@/lib/push-endpoint";

describe("push notification addresses", () => {
  it("accepts the push services browsers really use", () => {
    expect(isPushServiceUrl("https://fcm.googleapis.com/fcm/send/abc")).toBe(true);
    expect(isPushServiceUrl("https://web.push.apple.com/abc")).toBe(true);
    expect(
      isPushServiceUrl("https://updates.push.services.mozilla.com/wpush/v2/abc"),
    ).toBe(true);
    expect(isPushServiceUrl("https://wns2-pn1p.notify.windows.com/w/?token=abc")).toBe(
      true,
    );
  });

  it("refuses anything else the server could be tricked into calling", () => {
    expect(isPushServiceUrl("https://localhost/admin")).toBe(false);
    expect(isPushServiceUrl("https://10.0.0.1/")).toBe(false);
    expect(isPushServiceUrl("http://fcm.googleapis.com/abc")).toBe(false);
    expect(isPushServiceUrl("https://fcm.googleapis.com:8443/abc")).toBe(false);
    expect(isPushServiceUrl("https://fcm.googleapis.com.evil.test/abc")).toBe(false);
    expect(isPushServiceUrl("https://evilpush.apple.com.test/")).toBe(false);
    expect(isPushServiceUrl("https://user@evil.test/?fcm.googleapis.com")).toBe(false);
    expect(isPushServiceUrl("not a url")).toBe(false);
  });
});
