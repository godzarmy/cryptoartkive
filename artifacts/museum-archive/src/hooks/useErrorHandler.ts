import { useToast } from "../contexts/toast-context";

export function useErrorHandler() {
  const { showToast } = useToast();

  const handleError = (error: unknown, fallbackMessage = "Something went wrong") => {
    let message = fallbackMessage;

    if (error instanceof Error) {
      message = error.message;
    } else if (typeof error === "string") {
      message = error;
    } else if (typeof error === "object" && error !== null && "message" in error) {
      message = (error as any).message;
    }

    showToast(message, "error");
  };

  const handleSuccess = (message = "Success!") => {
    showToast(message, "success");
  };

  return { handleError, handleSuccess };
}
