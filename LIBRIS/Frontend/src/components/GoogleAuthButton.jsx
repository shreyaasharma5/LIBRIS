import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

const GOOGLE_CLIENT_ID =
  "337471658485-st48dnbbvjlcm72p7poj4173vgcibghm.apps.googleusercontent.com";

function GoogleAuthButton({ mode = "login", onError }) {
  const googleButtonRef = useRef(null);
  const navigate = useNavigate();

  const [isReady, setIsReady] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleCredentialResponse = async (response) => {
    if (!response?.credential) {
      onError?.("Google authentication did not return a credential.");
      return;
    }

    try {
      setIsLoading(true);
      onError?.("");

      const result = await api.post("/api/auth/google", {
        credential: response.credential,
      });

      const data = result.data;

      if (!data?.token) {
        throw new Error("LIBRIS did not return an authentication token.");
      }

      localStorage.setItem("token", data.token);

      localStorage.setItem(
        "userRole",
        data.role || "student"
      );

      localStorage.setItem(
        "username",
        data.name || ""
      );

      if (data.assignedLibrary) {
        localStorage.setItem(
          "assignedLibrary",
          data.assignedLibrary
        );
      } else {
        localStorage.removeItem("assignedLibrary");
      }

      if (data.role === "admin") {
        navigate("/admin-dashboard");
        return;
      }

      if (data.role === "librarian") {
        navigate("/library-dashboard");
        return;
      }

      if (data.role === "student") {
        navigate(
          data.onboardingCompleted
            ? "/home"
            : "/onboarding"
        );
        return;
      }

      onError?.(
        "Invalid account role. Please contact support."
      );
    } catch (error) {
      console.error(
        "LIBRIS Google authentication error:",
        error
      );

      onError?.(
        error.response?.data?.message ||
          "Google sign-in failed. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let attempts = 0;
    let interval = null;
    let resizeObserver = null;

    const initializeGoogle = () => {
      if (!window.google?.accounts?.id) {
        return false;
      }

      if (!googleButtonRef.current) {
        return false;
      }

      try {
        const container = googleButtonRef.current;

        const renderGoogleButton = () => {
          if (!container) return;

          const width = Math.max(
            320,
            Math.floor(container.getBoundingClientRect().width)
          );

          container.innerHTML = "";

          window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: handleCredentialResponse,
            auto_select: false,
            cancel_on_tap_outside: true,
          });

          window.google.accounts.id.renderButton(
            container,
            {
              type: "standard",
              theme: "outline",
              size: "large",
              text:
                mode === "signup"
                  ? "signup_with"
                  : "signin_with",
              shape: "rectangular",
              logo_alignment: "left",
              width,
            }
          );

          setIsReady(true);
        };

        renderGoogleButton();

        resizeObserver = new ResizeObserver(() => {
          renderGoogleButton();
        });

        resizeObserver.observe(container);

        return true;
      } catch (error) {
        console.error(
          "Google Identity Services initialization error:",
          error
        );

        onError?.(
          "Unable to initialize Google sign-in. Please refresh the page."
        );

        return false;
      }
    };

    if (!initializeGoogle()) {
      interval = setInterval(() => {
        attempts += 1;

        if (initializeGoogle() || attempts >= 20) {
          clearInterval(interval);
        }
      }, 250);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }

      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    };
  }, [mode]);

  return (
    <div className="relative flex w-full justify-center">
      {!isReady && (
        <div className="absolute inset-0 z-10 flex h-14 items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-800" />
        </div>
      )}

      {isLoading && (
        <div className="absolute inset-0 z-20 flex h-14 items-center justify-center rounded-2xl bg-white/80 backdrop-blur-[1px]">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-800" />
        </div>
      )}

      <div
        ref={googleButtonRef}
        className="flex min-h-14 w-full justify-center overflow-hidden rounded-2xl outline-none focus:outline-none"
        style={{
          WebkitTapHighlightColor: "transparent",
        }}
      />
    </div>
  );
}

export default GoogleAuthButton;