import { SignIn } from "@clerk/nextjs";
import AuthPage from "@/components/AuthPage";
import AuthSkeleton from "@/components/auth/AuthSkeleton";
import NativeSignIn from "@/components/auth/NativeSignIn";
import { authContext } from "@/lib/server/authContext";

export default async function SignInPage() {
  const { inApp, browser, appearance, auth } = await authContext();
  return (
    <AuthPage browser={browser}>
      <SignIn appearance={appearance} fallback={<AuthSkeleton title={auth.signInTitle} subtitle={auth.signInSubtitle} loading={auth.loadingForm} social={!inApp && !browser} />} />
      {inApp && <NativeSignIn />}
    </AuthPage>
  );
}
