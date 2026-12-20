import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";

WebBrowser.maybeCompleteAuthSession();

function env(name: string): string | undefined {
  const value = process.env[name];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export const googleClientIds = {
  android: env("EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID"),
  ios: env("EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID"),
  web: env("EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID"),
};

export function googleClientIdForPlatform(platform = Platform.OS) {
  if (platform === "android") return googleClientIds.android;
  if (platform === "ios") return googleClientIds.ios;
  return googleClientIds.web;
}

export function useGoogleAuthRequest() {
  const clientId = googleClientIdForPlatform();
  const [request, response, promptAsync] = Google.useAuthRequest({
    androidClientId: googleClientIds.android ?? "not-configured",
    iosClientId: googleClientIds.ios ?? "not-configured",
    webClientId: googleClientIds.web ?? "not-configured",
    scopes: ["openid", "email", "profile"],
  });
  return {
    request,
    response,
    promptAsync,
    configured: Boolean(clientId),
  };
}
