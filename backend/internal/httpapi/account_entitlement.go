package httpapi

import (
	"log/slog"
	"net/http"
)

func accountEntitlementHandler(service AuthAPI, logger *slog.Logger) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			w.Header().Set("Allow", "GET")
			writeAPIError(w, http.StatusMethodNotAllowed, "method_not_allowed", "Use GET.")
			return
		}
		if service == nil {
			writeAPIError(w, http.StatusServiceUnavailable, "auth_unavailable", "Sign-in is unavailable.")
			return
		}
		token, ok := bearerToken(r)
		if !ok {
			writeAPIError(w, http.StatusUnauthorized, "unauthenticated", "Sign in to view your PADI plan.")
			return
		}
		user, err := service.Authenticate(r.Context(), token)
		if err != nil {
			writeAuthError(w, err, logger)
			return
		}
		entitlement := user.Entitlement
		if entitlement != "premium" {
			entitlement = "standard"
		}
		w.Header().Set("Cache-Control", "no-store")
		writeJSON(w, http.StatusOK, map[string]string{"entitlement": entitlement})
	}
}
