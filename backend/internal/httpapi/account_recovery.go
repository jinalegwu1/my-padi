package httpapi

import (
	"net/http"

	"github.com/jinalegwu1/my-padi/backend/internal/auth"
)

func (handlers authHandlers) recoverPassword(w http.ResponseWriter, r *http.Request) {
	if !requireMethod(w, r, http.MethodPost) {
		return
	}
	if handlers.service == nil {
		writeAPIError(w, http.StatusServiceUnavailable, "auth_unavailable", "Authentication is not configured.")
		return
	}
	var input auth.PasswordRecovery
	if err := decodeRequest(w, r, maxAuthBodyBytes, &input); err != nil {
		writeAPIError(w, http.StatusBadRequest, "invalid_request", "Enter your account recovery details.")
		return
	}
	if err := handlers.service.RecoverPassword(r.Context(), input, sourceIP(r)); err != nil {
		writeAuthError(w, err, handlers.logger)
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(http.StatusNoContent)
}
