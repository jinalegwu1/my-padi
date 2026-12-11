package ai

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestStreamTextKeepsTextRoutingAndNeverRetriesAfterPublication(t *testing.T) {
	partial := &completionProvider{emitPartial: true}
	complete := &fakeProvider{response: Response{Content: "Take your time."}}
	router := testRouter(t, []ModelConfig{
		{ID: "fast", Provider: ProviderGroq, Model: "fast", Retries: 1},
		{ID: "primary", Provider: ProviderGemini, Model: "primary"},
	}, map[string]Provider{ProviderGroq: partial, ProviderGemini: complete},
		RoutingConfig{PrimaryModel: "fast", BackupModel: "primary"}, nil)
	request := Request{Task: TaskConversation, Complexity: ComplexitySimple, Messages: []Message{{Role: RoleUser, Content: "Hello there."}}}
	var text strings.Builder
	emit := func(s string) error { _, err := text.WriteString(s); return err }
	_, err := router.StreamText(context.Background(), request, emit)
	if err == nil || partial.calls != 1 || complete.calls != 0 || text.Len() == 0 {
		t.Fatal("partial typed reply must stop on its ordinary text model")
	}
	router.routing.PrimaryModel = "primary"
	request.Complexity = ComplexityComplex
	text.Reset()
	result, err := router.StreamText(context.Background(), request, emit)
	if err != nil || result.Content != "Take your time." || text.String() != result.Content {
		t.Fatal("a complete-response text model must retain its ordinary route and deliver its verified reply once")
	}
}

func TestStreamCancellationDoesNotFallback(t *testing.T) {
	provider := &cancelStreamProvider{}
	router := testRouter(t, []ModelConfig{{ID: "one", Provider: ProviderGemini, Model: "gemini-3.1-flash-lite"}, {ID: "two", Provider: ProviderGroq, Model: "openai/gpt-oss-20b"}}, map[string]Provider{ProviderGemini: provider, ProviderGroq: provider}, RoutingConfig{PrimaryModel: "one", FastModel: "two"}, nil)
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	_, err := router.StreamText(ctx, Request{Messages: []Message{{Role: RoleUser, Content: "Hello"}}}, nil)
	if !errors.Is(err, context.Canceled) || provider.calls > 1 {
		t.Fatalf("cancelled stream retried: calls=%d err=%v", provider.calls, err)
	}
}

func TestGeminiTextStreamRejectsBinaryDataAndDoesNotExposeThoughtParts(t *testing.T) {
	for _, binaryPart := range []bool{false, true} {
		t.Run(map[bool]string{false: "thinking stays private", true: "binary data refused"}[binaryPart], func(t *testing.T) {
			t.Setenv("PADI_TEST_STREAM_KEY", "synthetic-key")
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
				w.Header().Set("Content-Type", "text/event-stream")
				if binaryPart {
					_, _ = w.Write([]byte("data: {\"candidates\":[{\"finishReason\":\"STOP\",\"content\":{\"parts\":[{\"inlineData\":{\"mimeType\":\"application/octet-stream\",\"data\":\"AAAA\"}}]}}]}\n\n"))
					return
				}
				_, _ = w.Write([]byte("data: {\"candidates\":[{\"finishReason\":\"STOP\",\"content\":{\"parts\":[{\"text\":\"private reasoning\",\"thought\":true},{\"text\":\"Hello there.\"}]}}]}\n\n"))
			}))
			defer server.Close()
			var delivered strings.Builder
			result, err := (geminiProvider{client: server.Client()}).Stream(context.Background(), ModelConfig{Provider: ProviderGemini, Model: "gemini-3.1-flash-lite", Endpoint: server.URL, APIKeyEnv: "PADI_TEST_STREAM_KEY"}, Request{}, func(delta string) error { delivered.WriteString(delta); return nil })
			if binaryPart {
				if err == nil || delivered.Len() != 0 {
					t.Fatal("unexpected binary data reached the text stream")
				}
			} else if err != nil || result.Content != "Hello there." || delivered.String() != "Hello there." {
				t.Fatalf("private thought leaked or text lost: %+v %v", result, err)
			}
		})
	}
}

type cancelStreamProvider struct{ calls int }

func (p *cancelStreamProvider) Generate(ctx context.Context, _ ModelConfig, _ Request) (Response, error) {
	return Response{}, ctx.Err()
}
func (p *cancelStreamProvider) Stream(ctx context.Context, _ ModelConfig, _ Request, _ func(string) error) (Response, error) {
	p.calls++
	return Response{}, ctx.Err()
}
