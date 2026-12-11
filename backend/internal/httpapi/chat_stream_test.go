package httpapi

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/jinalegwu1/my-padi/backend/internal/ai"
)

func TestUnfinishedRepliesAreNeverDeliveredAsComplete(t *testing.T) {
	t.Setenv("PADI_COMPLETION_KEY", "synthetic-key")
	for _, stream := range []bool{false, true} {
		for _, reason := range []string{"length", "stop", ""} {
			t.Run(reason+"/"+map[bool]string{false: "text", true: "stream"}[stream], func(t *testing.T) {
				server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
					if stream {
						w.Header().Set("Content-Type", "text/event-stream")
						chunk, _ := json.Marshal(map[string]any{"choices": []any{map[string]any{"delta": map[string]string{"content": "That's great news—"}, "finish_reason": reason}}})
						_, _ = w.Write(append(append([]byte("data: "), chunk...), []byte("\n\ndata: [DONE]\n\n")...))
					} else {
						_ = json.NewEncoder(w).Encode(map[string]any{"choices": []any{map[string]any{"message": map[string]string{"content": "That's great news—"}, "finish_reason": reason}}})
					}
				}))
				defer server.Close()
				generator, err := ai.NewRouterWithUsageLimiter([]ai.ModelConfig{{ID: "main", Provider: ai.ProviderGroq, Model: "openai/gpt-oss-20b", Endpoint: server.URL, APIKeyEnv: "PADI_COMPLETION_KEY"}}, ai.NewProviderAdapters(server.Client()), ai.RoutingConfig{PrimaryModel: "main", FastModel: "main", ApprovedFreeModels: []string{"groq:openai/gpt-oss-20b"}}, nil, livePersonalityUsageLimiter{})
				if err != nil {
					t.Fatal(err)
				}
				handler := NewRouter(nil, Dependencies{Auth: testAuthAPI{}, Chat: generator})
				body, _ := json.Marshal(map[string]any{"delivery": "text", "stream": stream, "messages": []ai.Message{{Role: ai.RoleUser, Content: "PADI, I bought a new phone today."}}})
				request := httptest.NewRequest("POST", "/v1/chat", strings.NewReader(string(body)))
				request.Header.Set("Authorization", "Bearer test-token")
				response := httptest.NewRecorder()
				handler.ServeHTTP(response, request)
				if !strings.Contains(response.Body.String(), "incomplete_provider_response") || strings.Contains(response.Body.String(), "event: done") || strings.Contains(response.Body.String(), "\"reply\"") {
					t.Fatalf("unfinished reply marked complete: status=%d body=%s", response.Code, response.Body.String())
				}
				if !stream && response.Code != http.StatusBadGateway {
					t.Fatalf("text fragment returned success: %d", response.Code)
				}
			})
		}
	}
}

type testStreamingChat struct {
	streamCalls   int
	generateCalls int
	request       ai.Request
}

func (generator *testStreamingChat) Generate(_ context.Context, request ai.Request) (ai.Response, error) {
	generator.generateCalls++
	generator.request = request
	return ai.Response{Content: "ordinary response"}, nil
}

func (generator *testStreamingChat) StreamText(_ context.Context, request ai.Request, onDelta func(string) error) (ai.Response, error) {
	generator.streamCalls++
	generator.request = request
	for _, delta := range []string{"Hello ", "there."} {
		if err := onDelta(delta); err != nil {
			return ai.Response{}, err
		}
	}
	return ai.Response{Content: "Hello there."}, nil
}

func TestChatStreamsOnlyWhenRequested(t *testing.T) {
	generator := &testStreamingChat{}
	router := NewRouter(nil, Dependencies{Auth: testAuthAPI{}, Chat: generator})
	send := func(body string) *httptest.ResponseRecorder {
		request := httptest.NewRequest("POST", "/v1/chat", strings.NewReader(body))
		request.Header.Set("Authorization", "Bearer test-token")
		response := httptest.NewRecorder()
		router.ServeHTTP(response, request)
		return response
	}

	streamed := send(`{"delivery":"text","stream":true,"messages":[{"role":"user","content":"Hello"}]}`)
	if streamed.Code != 200 || !strings.Contains(streamed.Header().Get("Content-Type"), "text/event-stream") ||
		!strings.Contains(streamed.Body.String(), `event: delta`) || !strings.Contains(streamed.Body.String(), `event: done`) ||
		!strings.Contains(streamed.Body.String(), `"reply":"Hello there."`) {
		t.Fatalf("stream response status=%d type=%q body=%s", streamed.Code, streamed.Header().Get("Content-Type"), streamed.Body.String())
	}
	if generator.streamCalls != 1 || generator.generateCalls != 0 {
		t.Fatal("streamed request did not use the text streaming method")
	}

	text := send(`{"delivery":"text","messages":[{"role":"user","content":"Hello"}]}`)
	if text.Code != 200 || generator.generateCalls != 1 || generator.streamCalls != 1 ||
		!strings.Contains(text.Header().Get("Content-Type"), "application/json") {
		t.Fatal("ordinary text chat did not retain its non-streaming response path")
	}
}

func TestChatRejectsUnsupportedDeliveryAndUnknownFields(t *testing.T) {
	generator := &testStreamingChat{}
	router := NewRouter(nil, Dependencies{Auth: testAuthAPI{}, Chat: generator})
	for _, extra := range []string{`"delivery":"unknown"`, `"delivery":"unknown","stream":true`, `"unknown_field":{}`} {
		response := memoryRequest(router, http.MethodPost, "/v1/chat", `{`+extra+`,"messages":[{"role":"user","content":"Hello"}]}`, true)
		if response.Code != http.StatusBadRequest || generator.generateCalls != 0 || generator.streamCalls != 0 {
			t.Errorf("invalid chat payload reached generation or returned status %d", response.Code)
		}
	}
}
