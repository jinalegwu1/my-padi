
package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/jinalegwu1/my-padi/backend/internal/ai"
	"github.com/jinalegwu1/my-padi/backend/internal/auth"
	"github.com/jinalegwu1/my-padi/backend/internal/memory"
	"github.com/jinalegwu1/my-padi/backend/internal/personality"
)

const (
	maxAuthBodyBytes   = 8 * 1024
	maxChatBodyBytes   = 32 * 1024
	maxChatMessages    = 20
	maxChatTextBytes   = 8 * 1024
	maxChatTotalBytes  = 24 * 1024
	chatRequestTimeout = 2*time.Minute + 30*time.Second
)

type AuthAPI interface {
	SetCountry(context.Context, string, string, bool) (string, error)
	Register(context.Context, auth.Profile, string, string) (auth.Session, error)
	Login(context.Context, string, string, string) (auth.Session, error)
	SetPassword(context.Context, string, string, string, string, string) error
	RecoverPassword(context.Context, auth.PasswordRecovery, string) error
	Authenticate(context.Context, string) (auth.User, error)
	Logout(context.Context, string) error
}

type ChatGenerator interface {
	Generate(context.Context, ai.Request) (ai.Response, error)
}

type Dependencies struct {
	Auth             AuthAPI
	Chat             ChatGenerator
	AllowedOrigins   []string
	Logger           *slog.Logger
	Memory           MemoryAPI
	ResponseFeedback ResponseFeedbackAPI
	Personality      PersonalityPreferencesAPI
	CheckIns         CheckInPreferencesAPI
	PushDevices      PushDeviceAPI
}

type authHandlers struct {
	service AuthAPI
	logger  *slog.Logger
}

func registerAuthRoutes(mux *http.ServeMux, service AuthAPI, logger *slog.Logger) {
	handlers := authHandlers{service: service, logger: logger}
	mux.HandleFunc("/v1/auth/register", handlers.register)
	mux.HandleFunc("/v1/auth/login", handlers.login)
	mux.HandleFunc("/v1/auth/password", handlers.setPassword)
	mux.HandleFunc("/v1/auth/reset-password", handlers.recoverPassword)
	mux.HandleFunc("/v1/auth/logout", handlers.logout)
}

func (handlers authHandlers) register(w http.ResponseWriter, r *http.Request) {
	if !requireMethod(w, r, http.MethodPost) {
		return
	}
	if handlers.service == nil {
		writeAPIError(w, http.StatusServiceUnavailable, "auth_unavailable", "Authentication is not configured.")
		return
	}
	var body struct {
		FullName    string `json:"full_name"`
		DateOfBirth string `json:"date_of_birth"`
		PhoneNumber string `json:"phone_number"`
		Password    string `json:"password"`
	}
	if err := decodeRequest(w, r, maxAuthBodyBytes, &body); err != nil {
		writeAPIError(w, http.StatusBadRequest, "invalid_request", "The registration details are invalid.")
		return
	}
	session, err := handlers.service.Register(r.Context(), auth.Profile{
		FullName: body.FullName, DateOfBirth: body.DateOfBirth, PhoneNumber: body.PhoneNumber,
	}, body.Password, sourceIP(r))
	if err != nil {
		writeAuthError(w, err, handlers.logger)
		return
	}
	writeJSON(w, http.StatusOK, session)
}

func (handlers authHandlers) login(w http.ResponseWriter, r *http.Request) {
	if !requireMethod(w, r, http.MethodPost) {
		return
	}
	if handlers.service == nil {
		writeAPIError(w, http.StatusServiceUnavailable, "auth_unavailable", "Authentication is not configured.")
		return
	}
	var body struct {
		PhoneNumber string `json:"phone_number"`
		Password    string `json:"password"`
	}
	if err := decodeRequest(w, r, maxAuthBodyBytes, &body); err != nil {
		writeAPIError(w, http.StatusBadRequest, "invalid_request", "The phone number is invalid.")
		return
	}
	session, err := handlers.service.Login(r.Context(), body.PhoneNumber, body.Password, sourceIP(r))
	if err != nil {
		writeAuthError(w, err, handlers.logger)
		return
	}
	writeJSON(w, http.StatusOK, session)
}

func (handlers authHandlers) setPassword(w http.ResponseWriter, r *http.Request) {
	if !requireMethod(w, r, http.MethodPost) {
		return
	}
	if handlers.service == nil {
		writeAPIError(w, http.StatusServiceUnavailable, "auth_unavailable", "Authentication is not configured.")
		return
	}
	token, ok := bearerToken(r)
	if !ok {
		writeAPIError(w, http.StatusUnauthorized, "unauthenticated", "Sign in to update your password.")
		return
	}
	user, err := handlers.service.Authenticate(r.Context(), token)
	if err != nil {
		writeAuthError(w, err, handlers.logger)
		return
	}
	var body struct {
		CurrentPassword string `json:"current_password"`
		Password        string `json:"password"`
	}
	if err := decodeRequest(w, r, maxAuthBodyBytes, &body); err != nil {
		writeAPIError(w, http.StatusBadRequest, "invalid_request", "The password details are invalid.")
		return
	}
	if err := handlers.service.SetPassword(
		r.Context(), user.ID, user.PhoneNumber, body.CurrentPassword, body.Password, sourceIP(r),
	); err != nil {
		writeAuthError(w, err, handlers.logger)
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(http.StatusNoContent)
}

func (handlers authHandlers) logout(w http.ResponseWriter, r *http.Request) {
	if !requireMethod(w, r, http.MethodPost) {
		return
	}
	if handlers.service == nil {
		writeAPIError(w, http.StatusServiceUnavailable, "auth_unavailable", "Authentication is not configured.")
		return
	}
	token, ok := bearerToken(r)
	if !ok {
		writeAPIError(w, http.StatusUnauthorized, "unauthenticated", "Sign in to continue.")
		return
	}
	if err := handlers.service.Logout(r.Context(), token); err != nil {
		writeAuthError(w, err, handlers.logger)
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(http.StatusNoContent)
}

type chatHandler struct {
	auth        AuthAPI
	chat        ChatGenerator
	logger      *slog.Logger
	memory      MemoryAPI
	personality PersonalityPreferencesAPI
	feedback    ResponseFeedbackAPI
}

func (handler chatHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if !requireMethod(w, r, http.MethodPost) {
		return
	}
	if handler.auth == nil {
		writeAPIError(w, http.StatusServiceUnavailable, "auth_unavailable", "Authentication is not configured.")
		return
	}
	token, ok := bearerToken(r)
	if !ok {
		writeAPIError(w, http.StatusUnauthorized, "unauthenticated", "Sign in to continue.")
		return
	}
	user, err := handler.auth.Authenticate(r.Context(), token)
	if err != nil {
		writeAuthError(w, err, handler.logger)
		return
	}
	if handler.chat == nil {
		writeAPIError(w, http.StatusServiceUnavailable, "ai_unavailable", "PADI chat is not configured yet.")
		return
	}

	var body struct {
		Delivery       string `json:"delivery"`
		Stream         bool   `json:"stream"`
		Greeting       bool   `json:"greeting"`
		Language       string `json:"language"`
		MemoryRevision *int64 `json:"memory_revision"`
		Messages       []struct {
			Role    string `json:"role"`
			Content string `json:"content"`
		} `json:"messages"`
	}

	if err := decodeRequest(w, r, maxChatBodyBytes, &body); err != nil {
		writeAPIError(w, http.StatusBadRequest, "invalid_request", "The chat message is invalid.")
		return
	}

	messages, err := validateChatMessages(body.Messages, body.Greeting)
	if err != nil {
		writeAPIError(w, http.StatusBadRequest, "invalid_request", err.Error())
		return
	}

	if body.Delivery != "" && body.Delivery != "text" {
		writeAPIError(w, 400, "invalid_request", "Only text delivery is supported.")
		return
	}
	if body.Language != "" && conversationLanguages[body.Language] == "" {
		writeAPIError(w, 400, "invalid_request", "Choose a supported conversation language.")
		return
	}
	if body.MemoryRevision != nil && *body.MemoryRevision < 0 {
		writeMemoryError(w, memory.ErrInvalid, handler.logger)
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), chatRequestTimeout)
	defer cancel()

	personalityPreferences := personality.DefaultPreferences()
	if handler.personality != nil {
		personalityPreferences, err = handler.personality.Get(ctx, user.ID)
		if err != nil {
			if handler.logger != nil {
				handler.logger.Warn("personality preferences unavailable", "class", "preferences_unavailable")
			}
			writeAPIError(w, http.StatusServiceUnavailable, "preferences_unavailable", "PADI could not load your conversation preferences. Please try again.")
			return
		}
	}

	var recentHumourFeedback *personality.FeedbackTrend
	if personalityPreferences.LearnFromFeedback && handler.feedback != nil {
		trend, err := handler.feedback.RecentHumourFeedback(ctx, user.ID)
		if err != nil {
			if handler.logger != nil {
				handler.logger.Warn("personality feedback trend unavailable", "class", "feedback_unavailable")
			}
			writeAPIError(w, http.StatusServiceUnavailable, "feedback_unavailable", "PADI could not load your saved conversation feedback. Please try again.")
			return
		}
		recentHumourFeedback = &trend
	}

	var memoryRevision int64
	memoryState := "unavailable"

	if handler.memory != nil {
		snapshot, err := handler.memory.Snapshot(ctx, user.ID)
		if err != nil {
			writeMemoryError(w, err, handler.logger)
			return
		}

		memoryRevision = snapshot.Revision
		memoryState = "off"
		if snapshot.Enabled {
			memoryState = "on"
		}

		clientRevision := int64(0)
		if body.MemoryRevision != nil {
			clientRevision = *body.MemoryRevision
		}

		if clientRevision != snapshot.Revision && len(messages) > 0 {
			messages = messages[len(messages)-1:]
		}

		if snapshot.Enabled && len(messages) > 0 {
			query := messages[len(messages)-1].Content
			if memoryContext := memory.Context(memory.Relevant(snapshot, query)); memoryContext != "" {
				messages = append([]ai.Message{
					{Role: ai.RoleSystem, Content: memoryContext},
				}, messages...)
			}
		}
	}

	if user.PhoneNumber != "" && len(messages) > 0 {
		if ownPhoneQuestion(messages[len(messages)-1].Content) {
			reply := "Your registered phone number is " + user.PhoneNumber + "."
			w.Header().Set("Cache-Control", "no-store")

			if body.Stream {
				w.Header().Set("Content-Type", "text/event-stream; charset=utf-8")
				_ = writeServerEvent(w, "delta", map[string]string{"text": reply})
				_ = writeServerEvent(w, "done", map[string]any{
					"reply": reply,
					"memory_revision": memoryRevision,
				})
			} else {
				writeJSON(w, http.StatusOK, map[string]any{
					"reply": reply,
					"memory_revision": memoryRevision,
				})
			}
			return
		}

		for i := range messages {
			messages[i].Content = strings.ReplaceAll(
				messages[i].Content,
				user.PhoneNumber,
				"[account phone number]",
			)
		}
	}

	if body.Greeting && body.Language != "" {
		messages = append([]ai.Message{
			{Role: ai.RoleSystem, Content: textReplyLanguage(body.Language)},
		}, messages...)
	}

	if context := accountProfileContext(user, memoryState); context != "" {
		messages = append([]ai.Message{
			{Role: ai.RoleSystem, Content: context},
		}, messages...)
	}

	chatRequest := ai.Request{
		Messages: messages,
		Task:     ai.TaskConversation,
		ConversationContext: &ai.ConversationContext{
			Preferences:          personalityPreferences,
			RecentHumourFeedback: recentHumourFeedback,
			Greeting:             body.Greeting,
		},
	}

	complexity := ai.ComplexitySimple
	if len(messages) > 0 {
		_, complexity = ai.InferTaskAndComplexity(messages)
	}
	if complexity == ai.ComplexitySimple {
		chatRequest.Complexity = ai.ComplexitySimple
		chatRequest.MaxOutputTokens = 1024
	}

	if body.Stream {
		streamer, ok := handler.chat.(interface {
			StreamText(context.Context, ai.Request, func(string) error) (ai.Response, error)
		})
		if !ok {
			writeAPIError(w, http.StatusServiceUnavailable, "text_stream_unavailable", "Text streaming is unavailable.")
			return
		}
		handler.streamChat(w, ctx, streamer.StreamText, chatRequest, memoryRevision)
		return
	}

	response, err := handler.chat.Generate(ctx, chatRequest)
	if err != nil {
		status, code, message := classifyChatError(err)
		if handler.logger != nil {
			handler.logger.Warn("AI chat request failed", "class", code)
		}
		writeAPIError(w, status, code, message)
		return
	}

	if strings.TrimSpace(response.Content) == "" {
		writeAPIError(w, http.StatusBadGateway, "empty_provider_response", "PADI could not get a response right now. Please try again.")
		return
	}

	writeJSON(w, http.StatusOK, struct {
		Reply          string `json:"reply"`
		MemoryRevision int64  `json:"memory_revision"`
	}{Reply: response.Content, MemoryRevision: memoryRevision})
}

func (handler chatHandler) streamChat(w http.ResponseWriter, ctx context.Context, stream func(context.Context, ai.Request, func(string) error) (ai.Response, error), request ai.Request, memoryRevision int64) {
	flusher, ok := w.(http.Flusher)
	if !ok {
		writeAPIError(w, http.StatusInternalServerError, "stream_unavailable", "This server cannot stream replies.")
		return
	}

	w.Header().Set("Content-Type", "text/event-stream; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Accel-Buffering", "no")
	w.WriteHeader(http.StatusOK)
	flusher.Flush()

	response, err := stream(ctx, request, func(delta string) error {
		if ctx.Err() != nil {
			return ctx.Err()
		}
		if delta == "" {
			return nil
		}
		if err := writeServerEvent(w, "delta", map[string]string{"text": delta}); err != nil {
			return err
		}
		flusher.Flush()
		return nil
	})

	if err != nil {
		_, code, message := classifyChatError(err)
		if handler.logger != nil {
			handler.logger.Warn("streaming AI chat request failed", "class", code)
		}
		_ = writeServerEvent(w, "error", map[string]string{"error": code, "message": message})
		flusher.Flush()
		return
	}

	if strings.TrimSpace(response.Content) == "" {
		_ = writeServerEvent(w, "error", map[string]string{"error": "empty_provider_response", "message": "PADI could not get a response right now. Please try again."})
		flusher.Flush()
		return
	}

	_ = writeServerEvent(w, "done", map[string]any{
		"reply": response.Content,
		"memory_revision": memoryRevision,
	})
	flusher.Flush()
}

func writeServerEvent(w io.Writer, name string, value any) error {
	encoded, err := json.Marshal(value)
	if err != nil {
		return err
	}
	_, err = fmt.Fprintf(w, "event: %s\ndata: %s\n\n", name, encoded)
	return err
}

var conversationLanguages = map[string]string{
	"en-NG":  "English with natural Nigerian English phrasing",
	"en-GB":  "English",
	"en-US":  "American English",
	"pcm-NG": "Nigerian Pidgin",
	"fr-FR":  "French", "pt-BR": "Portuguese", "es-ES": "Spanish",
	"ar-SA":  "Arabic", "sw-KE": "Swahili", "ha-NG": "Hausa",
	"yo-NG":  "Yoruba", "ig-NG": "Igbo", "am-ET": "Amharic",
	"hi-IN":  "Hindi", "zh-CN": "Mandarin Chinese",
}

func textReplyLanguage(language string) string {
	return "The selected conversation language is " + conversationLanguages[language] + ". Write the text reply in this language. Keep using it when a name, location, earlier conversation, or quoted message uses another language. Explain requested translations in the selected language and include foreign words only when the user explicitly asks for them. A language change is made through the app's language selection."
}

func validateChatMessages(input []struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}, greetingRequest ...bool) ([]ai.Message, error) {
	allowEmpty := len(greetingRequest) > 0 && greetingRequest[0]

	if len(input) > maxChatMessages {
		return nil, errors.New("Send up to 20 recent messages.")
	}

	if len(input) == 0 {
		if allowEmpty {
			return []ai.Message{}, nil
		}
		return nil, errors.New("Send a message to PADI.")
	}

	messages := make([]ai.Message, 0, len(input))
	totalBytes := 0

	for _, item := range input {
		if (item.Role != string(ai.RoleUser) && item.Role != string(ai.RoleAssistant)) ||
			!utf8.ValidString(item.Content) ||
			strings.TrimSpace(item.Content) == "" ||
			len(item.Content) > maxChatTextBytes {
			return nil, errors.New("Each message must be valid text with a supported role.")
		}

		totalBytes += len(item.Content)
		if totalBytes > maxChatTotalBytes {
			return nil, errors.New("The conversation context is too long; start a new chat.")
		}

		messages = append(messages, ai.Message{
			Role:    ai.MessageRole(item.Role),
			Content: item.Content,
		})
	}

	if !allowEmpty && messages[len(messages)-1].Role != ai.RoleUser {
		return nil, errors.New("The last message must be from you.")
	}

	return messages, nil
}

func classifyChatError(err error) (int, string, string) {
	var providerError *ai.ProviderError
	switch {
	case errors.Is(err, ai.ErrIncompleteProviderResponse):
		return http.StatusBadGateway, "incomplete_provider_response", "PADI's response was interrupted before it finished. Please try again."
	case errors.Is(err, ai.ErrUsageLimitReached):
		return http.StatusTooManyRequests, "usage_limit_reached", "PADI has reached its current AI usage limit. Please try again later."
	case errors.Is(err, ai.ErrUsageLimiterUnavailable):
		return http.StatusServiceUnavailable, "usage_unavailable", "PADI chat is temporarily unavailable."
	case errors.Is(err, context.DeadlineExceeded):
		return http.StatusGatewayTimeout, "provider_timeout", "PADI took too long to respond. Please try again."
	case errors.As(err, &providerError) && providerError.Status == http.StatusTooManyRequests:
		return http.StatusTooManyRequests, "provider_rate_limited", "PADI's AI service is temporarily rate-limited. Please try again later."
	default:
		return http.StatusBadGateway, "provider_unavailable", "PADI could not get a response right now. Please try again."
	}
}

func decodeRequest(w http.ResponseWriter, r *http.Request, maxBytes int64, destination any) error {
	if r.Body == nil {
		return errors.New("request body is required")
	}
	r.Body = http.MaxBytesReader(w, r.Body, maxBytes)
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()

	if err := decoder.Decode(destination); err != nil {
		return err
	}

	var extra any
	if err := decoder.Decode(&extra); !errors.Is(err, io.EOF) {
		return errors.New("request must contain exactly one JSON object")
	}

	return nil
}

func bearerToken(r *http.Request) (string, bool) {
	const prefix = "Bearer "
	header := r.Header.Get("Authorization")
	if !strings.HasPrefix(header, prefix) {
		return "", false
	}
	token := strings.TrimSpace(strings.TrimPrefix(header, prefix))
	return token, token != ""
}

func sourceIP(r *http.Request) string {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err == nil {
		return host
	}
	return r.RemoteAddr
}

func requireMethod(w http.ResponseWriter, r *http.Request, method string) bool {
	if r.Method == method {
		return true
	}
	w.Header().Set("Allow", method)
	writeAPIError(w, http.StatusMethodNotAllowed, "method_not_allowed", http.StatusText(http.StatusMethodNotAllowed))
	return false
}

func writeAuthError(w http.ResponseWriter, err error, logger *slog.Logger) {
	switch {
	case errors.Is(err, auth.ErrInvalidProfile), errors.Is(err, auth.ErrInvalidPassword):
		writeAPIError(w, http.StatusBadRequest, "invalid_request", err.Error())
	case errors.Is(err, auth.ErrRateLimited):
		writeAPIError(w, http.StatusTooManyRequests, "rate_limited", "Too many sign-in attempts. Please wait and try again.")
	case errors.Is(err, auth.ErrInvalidCredentials):
		writeAPIError(w, http.StatusUnauthorized, "invalid_credentials", "The phone number or password is incorrect.")
	case errors.Is(err, auth.ErrRecoveryMismatch):
		writeAPIError(w, http.StatusUnauthorized, "recovery_mismatch", "Check the phone number and date of birth you used to register.")
	case errors.Is(err, auth.ErrUnauthenticated):
		writeAPIError(w, http.StatusUnauthorized, "unauthenticated", "The session is invalid or expired. Sign in again.")
	case errors.Is(err, auth.ErrAccountExists):
		writeAPIError(w, http.StatusConflict, "account_exists", "An account already uses this phone number. Sign in instead.")
	case errors.Is(err, auth.ErrPasswordChanged):
		writeAPIError(w, http.StatusConflict, "password_changed", "The password changed during this request. Try again.")
	default:
		if logger != nil {
			logger.Error("authentication request failed", "error", err)
		}
		writeAPIError(w, http.StatusServiceUnavailable, "authentication_unavailable", "Authentication is temporarily unavailable.")
	}
}

func writeAPIError(w http.ResponseWriter, status int, code, message string) {
	writeJSON(w, status, map[string]string{"error": code, "message": message})
}

func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)

	if err := json.NewEncoder(w).Encode(value); err != nil {
		slog.Error("failed to write API response", "error", fmt.Errorf("encode response: %w", err))
	}
}

func corsMiddleware(next http.Handler, allowedOrigins []string) http.Handler {
	allowed := make(map[string]struct{}, len(allowedOrigins))
	for _, origin := range allowedOrigins {
		if origin = strings.TrimSpace(origin); origin != "" {
			allowed[origin] = struct{}{}
		}
	}

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if origin != "" {
			if _, ok := allowed[origin]; !ok {
				writeAPIError(w, http.StatusForbidden, "origin_not_allowed", "This origin is not allowed.")
				return
			}
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS")
			w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
			w.Header().Set("Access-Control-Max-Age", "600")
			w.Header().Add("Vary", "Origin")
		}

		if r.Method == http.MethodOptions && origin != "" {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		next.ServeHTTP(w, r)
	})
}
