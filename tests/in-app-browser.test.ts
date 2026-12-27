import { describe, expect, it } from "vitest";
import { inAppBrowser } from "../lib/inAppBrowser";

const ios = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";
const android = "Mozilla/5.0 (Linux; Android 15; SM-S921B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36";

describe("inAppBrowser", () => {
  it("recognises TikTok, Instagram and Facebook", () => {
    expect(inAppBrowser(`${ios} musical_ly_41.0.0 JsSdk/2.0 NetType/WIFI Channel/App Store ByteLocale/hu Region/HU BytedanceWebview/d8a21c6`)).toBe("tiktok");
    expect(inAppBrowser(`${android} trill_410003 AppName/musical_ly`)).toBe("tiktok");
    expect(inAppBrowser(`${ios} Instagram 400.0.0.0 (iPhone15,2; iOS 26_3)`)).toBe("instagram");
    expect(inAppBrowser(`${ios} [FBAN/FBIOS;FBAV/500.0.0.0;FBDV/iPhone15,2]`)).toBe("facebook");
  });
  it("leaves ordinary browsers and the Berripop app alone", () => {
    expect(inAppBrowser(`${ios} Version/26.3 Safari/604.1`)).toBeNull();
    expect(inAppBrowser(`${ios} CriOS/140.0.0.0 Safari/604.1`)).toBeNull();
    expect(inAppBrowser(`${ios} BerripopApp/1`)).toBeNull();
    expect(inAppBrowser(null)).toBeNull();
  });
});
