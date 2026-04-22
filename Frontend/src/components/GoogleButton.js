import { FcGoogle } from "react-icons/fc";

export default function GoogleButton({ label = "Continue with Google", testId = "google-signin-button" }) {
  const onClick = () => {
    const redirectUrl = window.location.origin + "/dashboard";
    window.location.href = `https://auth.emergentagent.com/?app=facefind&name=facefind&redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      className="w-full flex items-center justify-center gap-3 h-12 rounded-full bg-surface-highest text-white font-body text-sm font-medium hover:bg-[#1f2b4d] transition-colors"
    >
      <FcGoogle className="h-5 w-5" />
      {label}
    </button>
  );
}
