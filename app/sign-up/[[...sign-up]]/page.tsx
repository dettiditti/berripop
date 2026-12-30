import { SignUp } from "@clerk/nextjs";
import AuthPage from "@/components/AuthPage";
import AuthSkeleton from "@/components/auth/AuthSkeleton";
import MiniTestNote from "@/components/auth/MiniTestNote";
import NativeSignIn from "@/components/auth/NativeSignIn";
import SignUpTracker from "@/components/auth/SignUpTracker";
import { authContext } from "@/lib/server/authContext";

export default async function SignUpPage() {
  const { inApp, browser, appearance, auth } = await authContext();
  return (
    <AuthPage browser={browser}>
      <MiniTestNote />
      <SignUpTracker context={inApp ? "app" : browser ?? undefined}>
        <SignUp appearance={appearance} fallback={<AuthSkeleton title={auth.signUpTitle} subtitle={auth.signUpSubtitle} loading={auth.loadingForm} social={!inApp && !browser} />} />
      </SignUpTracker>
      {inApp && <NativeSignIn />}
    </AuthPage>
  );
}
