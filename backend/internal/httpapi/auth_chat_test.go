package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/jinalegwu1/my-padi/backend/internal/ai"
	"github.com/jinalegwu1/my-padi/backend/internal/auth"
	"github.com/jinalegwu1/my-padi/backend/internal/personality"
)

type testAuthAPI struct {
	user            auth.User
	session         auth.Session
	err             error
	passwordUpdated *bool
}

func (service testAuthAPI) Register(context.Context, auth.Profile, string, string) (auth.Session, error) {
	if service.session.Token != "" {
		return service.session, service.err
	}
	return auth.Session{}, service.err
}

func (service testAuthAPI) Login(context.Context, string, string, string) (auth.Session, error) {
	return service.session, service.err
}

func (service testAuthAPI) RecoverPassword(context.Context, auth.PasswordRecovery, string) error {
	return service.err
}

func (service testAuthAPI) SetPassword(context.Context, string, string, string, string, string) error {
	if service.passwordUpdated != nil {
		*service.passwordUpdated = true
	}
	return service.err
}

func TestPasswordAuthEndpointsReturnSessions(t *testing.T) {
	session := auth.Session{Token: "password-test-token", ExpiresAt: time.Now().Add(time.Hour), User: auth.User{ID: "test-user", FullName: "Test", Entitlement: auth.EntitlementPremium}}
	for _, test := range []struct{ path, body string }{
		{"/v1/auth/login", `{"phone_number":"+2348012345678","password":"correct horse battery"}`},
		{"/v1/auth/register", `{"full_name":"Test","date_of_birth":"1990-01-01","phone_number":"+2348012345678","password":"correct horse battery"}`},
	} {
		t.Run(test.path, func(t *testing.T) {
			router := NewRouter(nil, Dependencies{Auth: testAuthAPI{session: session}})
			response := httptest.NewRecorder()
			router.ServeHTTP(response, httptest.NewRequest(http.MethodPost, test.path, strings.NewReader(test.body)))
			var returned auth.Session
			if err := json.Unmarshal(response.Body.Bytes(), &returned); err != nil {
				t.Fatal(err)
			}
			if response.Code != http.StatusOK || returned.Token != session.Token || returned.User.Entitlement != auth.EntitlementPremium || strings.Contains(response.Body.String(), "challenge_id") {
				t.Fatal("password auth did not return HTTP 200 with a session")
			}
			if response.Header().Get("Cache-Control") != "no-store" {
				t.Fatal("session response permits caching")
			}
		})
	}
}

func TestOTPAuthEndpointsAreNotRegistered(t *testing.T) {
	router := NewRouter(nil, Dependencies{Auth: testAuthAPI{}})
	for _, test := range []struct{ method, path string }{
		{http.MethodGet, "/v1/auth/config"},
		{http.MethodPost, "/v1/auth/verify"},
	} {
		response := httptest.NewRecorder()
		router.ServeHTTP(response, httptest.NewRequest(test.method, test.path, nil))
		if response.Code != http.StatusNotFound {
			t.Fatalf("%s %s returned %d, want 404", test.method, test.path, response.Code)
		}
	}
}

func TestPasswordUpdateRequiresAuthenticatedSession(t *testing.T) {
	updated := false
	router := NewRouter(nil, Dependencies{Auth: testAuthAPI{
		user:            auth.User{ID: "existing-user", PhoneNumber: "+2348012345678"},
		passwordUpdated: &updated,
	}})
	request := httptest.NewRequest(http.MethodPost, "/v1/auth/password", strings.NewReader(
		`{"current_password":"","password":"a legacy account password"}`,
	))
	request.Header.Set("Authorization", "Bearer valid-session-token")
	response := httptest.NewRecorder()
	router.ServeHTTP(response, request)
	if response.Code != http.StatusNoContent || response.Header().Get("Cache-Control") != "no-store" || !updated {
		t.Fatalf("password update returned %d and called service=%v; want 204, no-store, and service call", response.Code, updated)
	}

	unauthenticated := httptest.NewRecorder()
	router.ServeHTTP(unauthenticated, httptest.NewRequest(
		http.MethodPost, "/v1/auth/password", strings.NewReader(`{"password":"a legacy account password"}`),
	))
	if unauthenticated.Code != http.StatusUnauthorized {
		t.Fatalf("unauthenticated password update returned %d, want 401", unauthenticated.Code)
	}
}

func (service testAuthAPI) Authenticate(context.Context, string) (auth.User, error) {
	return service.user, service.err
}

func (service testAuthAPI) SetCountry(_ context.Context, owner, code string, onlyIfMissing bool) (string, error) {
	if owner != service.user.ID {
		return "", auth.ErrUnauthenticated
	}
	if onlyIfMissing && service.user.CountryCode != "" {
		return service.user.CountryCode, service.err
	}
	return code, service.err
}

func (service testAuthAPI) Logout(context.Context, string) error {
	return service.err
}

type testChatGenerator struct {
	request ai.Request
	calls   int
	err     error
}

type emptyChatGenerator struct{}

type testConversationFeedback struct {
	userID  string
	ratings map[string]map[string]string
	calls   int
	err     error
}

func (store *testConversationFeedback) Submit(_ context.Context, userID string, feedback personality.Feedback) error {
	if store.err != nil {
		return store.err
	}
	if store.ratings == nil {
		store.ratings = make(map[string]map[string]string)
	}
	if store.ratings[userID] == nil {
		store.ratings[userID] = make(map[string]string)
	}
	store.ratings[userID][feedback.MessageID] = feedback.Rating
	return nil
}

func (store *testConversationFeedback) RecentHumourFeedback(_ context.Context, userID string) (personality.FeedbackTrend, error) {
	store.userID = userID
	store.calls++
	if store.err != nil {
		return personality.FeedbackTrend{}, store.err
	}
	var trend personality.FeedbackTrend
	for _, rating := range store.ratings[userID] {
		switch rating {
		case "liked_humour":
			trend.LikedHumour++
		case "unwanted_humour":
			trend.UnwantedHumour++
		}
	}
	return trend, nil
}

func (emptyChatGenerator) Generate(context.Context, ai.Request) (ai.Response, error) {
	return ai.Response{}, nil
}

func (generator *testChatGenerator) Generate(_ context.Context, request ai.Request) (ai.Response, error) {
	generator.calls++
	generator.request = request
	return ai.Response{Content: "Real PADI response"}, generator.err
}

func TestChatSuppliesOptedInFeedbackWithoutChangingPreferencesOrCrossingAccounts(t *testing.T) {
	feedback := &testConversationFeedback{ratings: make(map[string]map[string]string)}
	preferences := &testPersonalityPreferencesAPI{current: personality.DefaultPreferences()}
	preferences.current.LearnFromFeedback = true
	generator := &testChatGenerator{}
	ownerRouter := NewRouter(nil, Dependencies{
		Auth:             testAuthAPI{user: auth.User{ID: "owner"}},
		Chat:             generator,
		Personality:      preferences,
		ResponseFeedback: feedback,
	})
	send := func(router http.Handler, method, path, body string) *httptest.ResponseRecorder {
		t.Helper()
		request := httptest.NewRequest(method, path, strings.NewReader(body))
		request.Header.Set("Authorization", "Bearer valid")
		response := httptest.NewRecorder()
		router.ServeHTTP(response, request)
		return response
	}
	for conversation := 1; conversation <= 3; conversation++ {
		feedbackResponse := send(ownerRouter, http.MethodPost, "/v1/personality/feedback",
			`{"message_id":"padi_reply_`+strconv.Itoa(conversation)+`","rating":"liked_humour"}`)
		if feedbackResponse.Code != http.StatusNoContent {
			t.Fatalf("conversation %d feedback status = %d, body = %s", conversation, feedbackResponse.Code, feedbackResponse.Body.String())
		}
		chatResponse := send(ownerRouter, http.MethodPost, "/v1/chat",
			`{"messages":[{"role":"user","content":"Can you explain how rain forms?"}]}`)
		if chatResponse.Code != http.StatusOK || feedback.calls != conversation ||
			feedback.userID != "owner" ||
			generator.request.ConversationContext == nil ||
			generator.request.ConversationContext.Preferences != preferences.current ||
			generator.request.ConversationContext.RecentHumourFeedback == nil ||
			generator.request.ConversationContext.RecentHumourFeedback.LikedHumour != conversation {
			t.Fatalf("conversation %d: status=%d queries=%d user=%q context=%+v",
				conversation, chatResponse.Code, feedback.calls, feedback.userID, generator.request.ConversationContext)
		}
	}

	distressResponse := send(ownerRouter, http.MethodPost, "/v1/chat",
		`{"messages":[{"role":"user","content":"My mother died and I feel lost."}]}`)
	if distressResponse.Code != http.StatusOK ||
		generator.request.ConversationContext.Preferences != preferences.current ||
		generator.request.Messages[len(generator.request.Messages)-1].Content != "My mother died and I feel lost." {
		t.Fatalf("chat changed preferences or dropped the serious message: status=%d context=%+v",
			distressResponse.Code, generator.request.ConversationContext)
	}

	otherPreferences := &testPersonalityPreferencesAPI{current: personality.DefaultPreferences()}
	otherPreferences.current.LearnFromFeedback = true
	otherGenerator := &testChatGenerator{}
	otherRouter := NewRouter(nil, Dependencies{
		Auth:             testAuthAPI{user: auth.User{ID: "other"}},
		Chat:             otherGenerator,
		Personality:      otherPreferences,
		ResponseFeedback: feedback,
	})
	otherResponse := send(otherRouter, http.MethodPost, "/v1/chat",
		`{"messages":[{"role":"user","content":"Can you explain how rain forms?"}]}`)
	if otherResponse.Code != http.StatusOK || feedback.userID != "other" ||
		otherGenerator.request.ConversationContext.RecentHumourFeedback.LikedHumour != 0 {
		t.Fatalf("another account inherited feedback: status=%d user=%q context=%+v",
			otherResponse.Code, feedback.userID, otherGenerator.request.ConversationContext)
	}

	preferences.current.LearnFromFeedback = false
	queriesBeforeOptOut := feedback.calls
	optedOutResponse := send(ownerRouter, http.MethodPost, "/v1/chat",
		`{"messages":[{"role":"user","content":"Can you explain how rain forms?"}]}`)
	if optedOutResponse.Code != http.StatusOK || feedback.calls != queriesBeforeOptOut {
		t.Fatalf("feedback queried without opt-in: status=%d calls=%d want=%d",
			optedOutResponse.Code, feedback.calls, queriesBeforeOptOut)
	}
}

func TestChatRequiresValidBearerSession(t *testing.T) {
	generator := &testChatGenerator{}
	router := NewRouter(nil, Dependencies{
		Auth: testAuthAPI{err: auth.ErrUnauthenticated},
		Chat: generator,
	})
	response := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodPost, "/v1/chat", strings.NewReader(
		`{"messages":[{"role":"user","content":"Hello"}]}`,
	))
	request.Header.Set("Authorization", "Bearer invalid")
	router.ServeHTTP(response, request)

	if response.Code != http.StatusUnauthorized || generator.calls != 0 {
		t.Fatalf("status = %d, generator calls = %d, want unauthorized and no AI call",
			response.Code, generator.calls)
	}
}

func TestAuthenticatedChatCallsGeneratorAndReturnsResponse(t *testing.T) {
	generator := &testChatGenerator{}
	router := NewRouter(nil, Dependencies{
		Auth: testAuthAPI{user: auth.User{ID: "user-1", FullName: "Ada"}},
		Chat: generator,
	})
	response := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodPost, "/v1/chat", strings.NewReader(
		`{"messages":[{"role":"user","content":"Hello"},{"role":"assistant","content":"Hi"},{"role":"user","content":"How are you?"}]}`,
	))
	request.Header.Set("Authorization", "Bearer valid-session-token")
	router.ServeHTTP(response, request)

	if response.Code != http.StatusOK {
		t.Fatalf("status = %d, body = %s, want HTTP 200", response.Code, response.Body.String())
	}
	var body struct {
		Reply string `json:"reply"`
	}
	if err := json.Unmarshal(response.Body.Bytes(), &body); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if body.Reply != "Real PADI response" || generator.calls != 1 {
		t.Fatalf("response = %+v, calls = %d", body, generator.calls)
	}
	if generator.request.Task != ai.TaskConversation || len(generator.request.Messages) != 4 ||
		generator.request.Messages[0].Role != ai.RoleSystem || !strings.Contains(generator.request.Messages[0].Content, `"account_name":"Ada"`) ||
		generator.request.Messages[3].Content != "How are you?" {
		t.Fatalf("generator request = %+v", generator.request)
	}
}

func TestChatSuppliesPreferencesWithoutClassifyingOrRewritingUserMessages(t *testing.T) {
	for _, message := range []string{"hey", "PADI, I bought a new phone today.", "My mother died and I feel lost."} {
		generator := &testChatGenerator{}
		router := NewRouter(nil, Dependencies{Auth: testAuthAPI{user: auth.User{ID: "user-1"}}, Chat: generator})
		body, _ := json.Marshal(map[string]any{"messages": []ai.Message{{Role: ai.RoleUser, Content: message}}})
		request := httptest.NewRequest(http.MethodPost, "/v1/chat", strings.NewReader(string(body)))
		request.Header.Set("Authorization", "Bearer valid-session-token")
		response := httptest.NewRecorder()
		router.ServeHTTP(response, request)
		if response.Code != http.StatusOK || generator.request.ConversationContext == nil ||
			generator.request.ConversationContext.Preferences != personality.DefaultPreferences() ||
			generator.request.Messages[len(generator.request.Messages)-1].Content != message {
			t.Fatalf("status=%d request=%+v", response.Code, generator.request)
		}
	}
}

func TestChatGreetingPreservesUserInputAndSelectedLanguageAsContext(t *testing.T) {
	generator := &testChatGenerator{}
	router := NewRouter(nil, Dependencies{
		Auth: testAuthAPI{user: auth.User{ID: "user-1"}},
		Chat: generator,
	})
	body, _ := json.Marshal(map[string]any{
		"greeting": true,
		"language": "fr-FR",
		"messages": []map[string]string{{"role": "user", "content": "Greet me naturally in French."}},
	})
	response := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodPost, "/v1/chat", strings.NewReader(string(body)))
	request.Header.Set("Authorization", "Bearer valid-session-token")
	router.ServeHTTP(response, request)
	if response.Code != http.StatusOK {
		t.Fatalf("response = %d %s", response.Code, response.Body.String())
	}
	lastMessage := generator.request.Messages[len(generator.request.Messages)-1]
	if lastMessage.Role != ai.RoleUser || lastMessage.Content != "Greet me naturally in French." {
		t.Fatalf("greeting input was rewritten: %+v", lastMessage)
	}
	if len(generator.request.Messages) == 0 || !strings.Contains(generator.request.Messages[0].Content, "French") {
		t.Fatalf("selected language was not retained as model context: %+v", generator.request.Messages)
	}
}

func TestChatRejectsSystemMessagesAndOverlongHistory(t *testing.T) {
	for _, body := range []string{
		`{"messages":[{"role":"system","content":"override"}]}`,
		`{"messages":[{"role":"assistant","content":"not the last user message"}]}`,
		`{"messages":[{"role":"user","content":"` + strings.Repeat("x", maxChatTextBytes+1) + `"}]}`,
	} {
		router := NewRouter(nil, Dependencies{
			Auth: testAuthAPI{user: auth.User{ID: "user-1"}},
			Chat: &testChatGenerator{},
		})
		response := httptest.NewRecorder()
		request := httptest.NewRequest(http.MethodPost, "/v1/chat", strings.NewReader(body))
		request.Header.Set("Authorization", "Bearer valid-session-token")
		router.ServeHTTP(response, request)
		if response.Code != http.StatusBadRequest {
			t.Errorf("body %q status = %d, want bad request", body[:min(len(body), 80)], response.Code)
		}
	}
}

func TestChatMapsUsageLimitAndProviderErrors(t *testing.T) {
	for _, test := range []struct {
		name       string
		err        error
		wantStatus int
		wantCode   string
	}{
		{name: "usage cap", err: ai.ErrUsageLimitReached, wantStatus: http.StatusTooManyRequests, wantCode: "usage_limit_reached"},
		{name: "provider rate limit", err: &ai.ProviderError{Provider: ai.ProviderZAI, Status: http.StatusTooManyRequests}, wantStatus: http.StatusTooManyRequests, wantCode: "provider_rate_limited"},
		{name: "provider down", err: errors.New("private provider error"), wantStatus: http.StatusBadGateway, wantCode: "provider_unavailable"},
	} {
		t.Run(test.name, func(t *testing.T) {
			router := NewRouter(nil, Dependencies{
				Auth: testAuthAPI{user: auth.User{ID: "user-1"}},
				Chat: &testChatGenerator{err: test.err},
			})
			response := httptest.NewRecorder()
			request := httptest.NewRequest(http.MethodPost, "/v1/chat", strings.NewReader(
				`{"messages":[{"role":"user","content":"Hello"}]}`,
			))
			request.Header.Set("Authorization", "Bearer valid-session-token")
			router.ServeHTTP(response, request)
			if response.Code != test.wantStatus || !strings.Contains(response.Body.String(), test.wantCode) {
				t.Fatalf("status/body = %d/%s, want %d with %q",
					response.Code, response.Body.String(), test.wantStatus, test.wantCode)
			}
			if strings.Contains(response.Body.String(), "private provider error") {
				t.Fatal("provider error details leaked into the API response")
			}
		})
	}
}

func TestChatRejectsEmptyProviderResponse(t *testing.T) {
	router := NewRouter(nil, Dependencies{
		Auth: testAuthAPI{user: auth.User{ID: "user-1"}},
		Chat: emptyChatGenerator{},
	})
	response := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodPost, "/v1/chat", strings.NewReader(
		`{"messages":[{"role":"user","content":"Hello"}]}`,
	))
	request.Header.Set("Authorization", "Bearer empty-response-test-token")
	router.ServeHTTP(response, request)

	if response.Code != http.StatusBadGateway || !strings.Contains(response.Body.String(), "empty_provider_response") {
		t.Fatalf("status/body = %d/%s, want empty provider response error", response.Code, response.Body.String())
	}
}

func TestPasswordLoginDoesNotRevealAccountState(t *testing.T) {
	router := NewRouter(nil, Dependencies{Auth: testAuthAPI{err: auth.ErrInvalidCredentials}})
	response := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodPost, "/v1/auth/login", strings.NewReader(
		`{"phone_number":"+2348012345678","password":"correct horse battery"}`,
	))
	router.ServeHTTP(response, request)

	if response.Code != http.StatusUnauthorized || !strings.Contains(response.Body.String(), "phone number or password is incorrect") {
		t.Fatalf("status/body = %d/%s", response.Code, response.Body.String())
	}
}

func TestCORSPolicyRequiresConfiguredOrigin(t *testing.T) {
	router := NewRouter(nil, Dependencies{AllowedOrigins: []string{"https://app.example"}})
	allowed := httptest.NewRecorder()
	allowedRequest := httptest.NewRequest(http.MethodOptions, "/v1/chat", nil)
	allowedRequest.Header.Set("Origin", "https://app.example")
	router.ServeHTTP(allowed, allowedRequest)
	if allowed.Code != http.StatusNoContent || allowed.Header().Get("Access-Control-Allow-Origin") != "https://app.example" {
		t.Fatalf("allowed preflight = %d, headers = %v", allowed.Code, allowed.Header())
	}

	blocked := httptest.NewRecorder()
	blockedRequest := httptest.NewRequest(http.MethodOptions, "/v1/chat", nil)
	blockedRequest.Header.Set("Origin", "https://attacker.example")
	router.ServeHTTP(blocked, blockedRequest)
	if blocked.Code != http.StatusForbidden {
		t.Fatalf("blocked preflight status = %d, want forbidden", blocked.Code)
	}
}
