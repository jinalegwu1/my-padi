package httpapi

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/jinalegwu1/my-padi/backend/internal/auth"
)

func TestAccountEntitlementEndpoint(t *testing.T) {
	router := NewRouter(nil, Dependencies{Auth: testAuthAPI{
		user: auth.User{ID: "premium-user", Entitlement: auth.EntitlementPremium},
	}})

	unauthenticated := httptest.NewRecorder()
	router.ServeHTTP(unauthenticated, httptest.NewRequest(http.MethodGet, "/v1/account/entitlement", nil))
	if unauthenticated.Code != http.StatusUnauthorized {
		t.Fatalf("unauthenticated entitlement request returned %d, want 401", unauthenticated.Code)
	}

	request := httptest.NewRequest(http.MethodGet, "/v1/account/entitlement", nil)
	request.Header.Set("Authorization", "Bearer valid-session-token")
	response := httptest.NewRecorder()
	router.ServeHTTP(response, request)
	if response.Code != http.StatusOK || response.Header().Get("Cache-Control") != "no-store" {
		t.Fatalf("entitlement response = %d, cache = %q; want 200 and no-store", response.Code, response.Header().Get("Cache-Control"))
	}
	var body map[string]string
	if err := json.Unmarshal(response.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if body["entitlement"] != auth.EntitlementPremium {
		t.Fatalf("entitlement = %q, want premium", body["entitlement"])
	}

	standardRouter := NewRouter(nil, Dependencies{Auth: testAuthAPI{
		user: auth.User{ID: "standard-user", Entitlement: auth.EntitlementStandard},
	}})
	standardRequest := httptest.NewRequest(http.MethodGet, "/v1/account/entitlement", nil)
	standardRequest.Header.Set("Authorization", "Bearer valid-session-token")
	standardResponse := httptest.NewRecorder()
	standardRouter.ServeHTTP(standardResponse, standardRequest)
	body = nil
	if err := json.Unmarshal(standardResponse.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if standardResponse.Code != http.StatusOK || body["entitlement"] != auth.EntitlementStandard {
		t.Fatalf("standard entitlement = %d / %q, want 200 / standard", standardResponse.Code, body["entitlement"])
	}
}
