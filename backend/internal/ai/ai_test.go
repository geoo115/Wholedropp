package ai

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"testing"
)

func TestParseIntentJSON_Plain(t *testing.T) {
	intent, err := parseIntentJSON(`{"items":[{"product":"Oat Milk","quantity":3,"unit":"cases","confidence":0.98}],"total_items":1,"ambiguous":false}`)
	if err != nil {
		t.Fatalf("parse: %v", err)
	}
	if len(intent.Items) != 1 || intent.Items[0].Product != "Oat Milk" || intent.Items[0].Quantity != 3 {
		t.Fatalf("unexpected intent: %+v", intent)
	}
}

func TestParseIntentJSON_Fenced(t *testing.T) {
	raw := "```json\n{\"items\":[],\"total_items\":0,\"ambiguous\":true}\n```"
	intent, err := parseIntentJSON(raw)
	if err != nil {
		t.Fatalf("fenced parse: %v", err)
	}
	if !intent.Ambiguous {
		t.Fatalf("expected ambiguous=true: %+v", intent)
	}
}

func TestParseIntentJSON_Invalid(t *testing.T) {
	if _, err := parseIntentJSON("not json"); err == nil {
		t.Fatalf("expected error for invalid JSON")
	}
}

// The client speaks plain OpenAI-compatible chat completions, so a local
// Ollama server works with only env changes. This test pins that contract.
func TestParseOrderIntent_OllamaCompatibleServer(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/v1/chat/completions" {
			t.Errorf("unexpected path: %s", r.URL.Path)
		}
		if ct := r.Header.Get("Content-Type"); ct != "application/json" {
			t.Errorf("unexpected content type: %s", ct)
		}
		w.Header().Set("Content-Type", "application/json")
		fence := "```"
		inner := `{"items":[{"product":"Coffee","quantity":2,"unit":"bags","confidence":0.9}],"total_items":1,"ambiguous":false}`
		content := fence + "json\n" + inner + "\n" + fence
		body := `{"choices":[{"message":{"content":` + strconv.Quote(content) + `}}]}`
		w.Write([]byte(body))
	}))
	defer srv.Close()

	c := NewGPTClient()
	c.BaseURL = srv.URL + "/v1" // trailing-slash tolerant
	c.APIKey = ""               // local servers need no key

	intent, err := c.ParseOrderIntent(context.Background(), "two bags of coffee")
	if err != nil {
		t.Fatalf("ParseOrderIntent: %v", err)
	}
	if len(intent.Items) != 1 || intent.Items[0].Product != "Coffee" {
		t.Fatalf("unexpected intent: %+v", intent)
	}
}

func TestParseOrderIntent_RequiresKeyForCloud(t *testing.T) {
	c := NewGPTClient()
	c.BaseURL = DefaultBaseURL
	c.APIKey = ""
	if _, err := c.ParseOrderIntent(context.Background(), "milk"); err == nil ||
		!strings.Contains(err.Error(), "OPENAI_API_KEY") {
		t.Fatalf("expected missing-key error, got: %v", err)
	}
}
