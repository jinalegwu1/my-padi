package httpapi

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"testing"
	"time"

	"github.com/jinalegwu1/my-padi/backend/internal/auth"
	"github.com/jinalegwu1/my-padi/backend/internal/config"
	"github.com/jinalegwu1/my-padi/backend/internal/database"
)

func TestPersonalityBrowser(t *testing.T) {
	if os.Getenv("PADI_VERIFY_PERSONALITY_BROWSER") != "1" {
		t.Skip("explicit live personality verification disabled")
	}
	if os.Getenv("PADI_ENV") != "development" {
		t.Fatal("browser test requires development mode")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 14*time.Minute)
	defer cancel()
	db, err := database.Open(ctx, config.Load().DatabaseURL)
	if err != nil {
		t.Fatal("database unavailable")
	}
	defer db.Close()
	store, err := database.NewAuthStore(ctx, db)
	if err != nil {
		t.Fatal(err)
	}
	service, err := auth.NewService(store)
	if err != nil {
		t.Fatal(err)
	}
	seed := time.Now().UnixNano()
	phone := fmt.Sprintf("+1%010d", seed%10_000_000_000)
	session, err := service.Register(ctx, auth.Profile{FullName: "Personality Browser Verification", DateOfBirth: "1990-01-01", PhoneNumber: phone}, "synthetic test password", fmt.Sprintf("personality-browser-%d", seed))
	if err != nil {
		t.Fatal("synthetic password registration failed")
	}
	defer func() {
		cleanup, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		if _, err := db.ExecContext(cleanup, `DELETE FROM users WHERE id=$1`, session.User.ID); err != nil {
			t.Error("synthetic account cleanup failed")
		}
	}()
	file, err := os.CreateTemp("", "padi-browser-session-*.json")
	if err != nil {
		t.Fatal(err)
	}
	defer os.Remove(file.Name())
	if err := json.NewEncoder(file).Encode(session); err != nil {
		t.Fatal(err)
	}
	file.Close()
	command := exec.CommandContext(ctx, "node", os.Getenv("PADI_PERSONALITY_BROWSER_SCRIPT"), file.Name())
	command.Env = []string{"PATH=" + os.Getenv("PATH")}
	// The browser receives public test settings and its synthetic session only.
	for _, name := range []string{"PADI_API_URL", "PADI_FRONTEND_URL", "PADI_BROWSER_EXECUTABLE", "SystemRoot", "WINDIR", "TMP", "TEMP"} {
		if value := os.Getenv(name); value != "" {
			command.Env = append(command.Env, name+"="+value)
		}
	}
	output, err := command.CombinedOutput()
	if err != nil {
		t.Fatalf("browser verification failed: %s", output)
	}
	t.Log(string(output))
}
