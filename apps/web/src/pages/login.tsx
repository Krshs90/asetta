import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../lib/firebase";
import { signInWithGoogle } from "../lib/googleSignIn";
import { useAuth } from "../contexts/AuthContext";
import { useRedirectAfterAuth } from "../hooks/useRedirectAfterAuth";
import LoadingScreen from "../components/ui/LoadingScreen";
import { getAuthErrorMessage } from "../utils/authErrors";
import AuthShell from "../components/auth/AuthShell";
import AuthMessageBanner from "../components/auth/AuthMessageBanner";
import GoogleSignInButton from "../components/auth/GoogleSignInButton";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { PasswordInput } from "../components/ui/password-input";
import { Label } from "../components/ui/label";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user, loading } = useAuth();
  // A signed-in visitor skips the form, and a successful submit moves on the same way
  useRedirectAfterAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error: unknown) {
      const message = getAuthErrorMessage(
        error,
        "Something went wrong signing you in. Please try again.",
      );
      if (message) setError(message);
      setIsSubmitting(false);
    }
  };

  // During a submit the form stays up (its button shows progress) while the user doc loads
  if (!isSubmitting && (loading || user)) {
    return <LoadingScreen />;
  }

  return (
    <AuthShell
      title="Asetta - Sign In"
      description="Sign in to Asetta to see your courses, deadlines and grades."
      heading="Welcome back"
      subheading="Sign in to see what is due next."
    >
      {error && <AuthMessageBanner type="error" title="Couldn't sign you in" text={error} />}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            autoFocus
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={isSubmitting}
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link
              href="/reset-password"
              className="text-body font-medium text-primary underline-offset-4 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="Your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={isSubmitting}
            minLength={6}
          />
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="animate-spin" aria-hidden />
              Signing in...
            </>
          ) : (
            "Sign in"
          )}
        </Button>
      </form>

      <GoogleSignInButton
        onClick={() => signInWithGoogle({ setError, setIsSubmitting })}
        disabled={isSubmitting}
        label={isSubmitting ? "Signing in..." : "Continue with Google"}
      />

      <p className="mt-8 text-center text-body text-muted-foreground">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Sign up
        </Link>
      </p>
    </AuthShell>
  );
};

export default Login;
