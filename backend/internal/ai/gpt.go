package ai

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"
)

// GPTClient handles NLP via an OpenAI-compatible chat completions API.
// Point BaseURL at Ollama (http://ollama:11434/v1) to run fully local LLMs
// such as llama3.1 or qwen2.5 with no code changes.
type GPTClient struct {
	APIKey     string
	BaseURL    string
	Model      string
	MaxTokens  int
	HTTPClient *http.Client
}

// DefaultBaseURL is the OpenAI cloud endpoint.
const DefaultBaseURL = "https://api.openai.com/v1"

// OrderIntent represents parsed order from voice
type OrderIntent struct {
	Items      []OrderItem `json:"items"`
	TotalItems int         `json:"total_items"`
	Ambiguous  bool        `json:"ambiguous"`
}

// OrderItem represents a single item in the order
type OrderItem struct {
	Product    string  `json:"product"`
	Quantity   int     `json:"quantity"`
	Unit       string  `json:"unit"`
	Vendor     *string `json:"vendor"`
	Confidence float64 `json:"confidence"`
}

// NewGPTClient creates a new GPT client from environment:
// OPENAI_BASE_URL (default https://api.openai.com/v1 — use
// http://ollama:11434/v1 for local LLMs), OPENAI_API_KEY (required for
// OpenAI cloud, optional for Ollama), OPENAI_MODEL (default gpt-4o-mini;
// e.g. llama3.1 or qwen2.5:8b on Ollama), OPENAI_MAX_TOKENS (default 1000),
// OPENAI_TIMEOUT_SECONDS (default 30).
func NewGPTClient() *GPTClient {
	maxTokens := 1000
	if v, err := strconv.Atoi(os.Getenv("OPENAI_MAX_TOKENS")); err == nil && v > 0 {
		maxTokens = v
	}
	timeout := 30 * time.Second
	if v, err := strconv.Atoi(os.Getenv("OPENAI_TIMEOUT_SECONDS")); err == nil && v > 0 {
		timeout = time.Duration(v) * time.Second
	}
	baseURL := strings.TrimSuffix(envOr("OPENAI_BASE_URL", DefaultBaseURL), "/")
	return &GPTClient{
		APIKey:     os.Getenv("OPENAI_API_KEY"),
		BaseURL:    baseURL,
		Model:      envOr("OPENAI_MODEL", "gpt-4o-mini"),
		MaxTokens:  maxTokens,
		HTTPClient: &http.Client{Timeout: timeout},
	}
}

func envOr(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

// ParseOrderIntent extracts order items from transcription.
func (c *GPTClient) ParseOrderIntent(ctx context.Context, transcription string) (*OrderIntent, error) {
	if c.APIKey == "" && c.BaseURL == DefaultBaseURL {
		return nil, fmt.Errorf("OPENAI_API_KEY not set (not required when OPENAI_BASE_URL points at a local server like Ollama)")
	}
	if strings.TrimSpace(transcription) == "" {
		return nil, fmt.Errorf("empty transcription")
	}

	prompt := fmt.Sprintf(`Extract order items from this voice transcription. Return ONLY valid JSON with this exact structure:
{
  "items": [
    {
      "product": "product name",
      "quantity": 3,
      "unit": "cases",
      "vendor": "vendor name or null",
      "confidence": 0.95
    }
  ],
  "total_items": 1,
  "ambiguous": false
}

Rules:
- Extract all products mentioned
- Infer quantities (default to 1 if not specified)
- Infer units (cases, bags, bottles, kg, etc.)
- Extract vendor names if mentioned
- Set confidence based on clarity (0.0-1.0)
- Set ambiguous=true if unclear

Transcription: %s`, transcription)

	reqBody := map[string]interface{}{
		"model": c.Model,
		"messages": []map[string]string{
			{"role": "system", "content": "You are an order parsing assistant. Return only valid JSON."},
			{"role": "user", "content": prompt},
		},
		"temperature":     0.3,
		"max_tokens":      c.MaxTokens,
		"response_format": map[string]string{"type": "json_object"},
	}

	jsonData, err := json.Marshal(reqBody)
	if err != nil {
		return nil, err
	}

	req, err := http.NewRequestWithContext(ctx, "POST", c.BaseURL+"/chat/completions", bytes.NewBuffer(jsonData))
	if err != nil {
		return nil, err
	}

	if c.APIKey != "" {
		req.Header.Set("Authorization", "Bearer "+c.APIKey)
	}
	req.Header.Set("Content-Type", "application/json")

	client := c.HTTPClient
	if client == nil {
		client = &http.Client{Timeout: 30 * time.Second}
	}
	resp, err := client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("GPT request failed: %w", err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(io.LimitReader(resp.Body, 64<<10))
	if err != nil {
		return nil, err
	}
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("GPT API error: status %d: %s", resp.StatusCode, truncate(string(body), 500))
	}

	var result struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}

	if err := json.Unmarshal(body, &result); err != nil {
		return nil, fmt.Errorf("failed to decode GPT envelope: %w", err)
	}

	if len(result.Choices) == 0 {
		return nil, fmt.Errorf("no response from GPT")
	}

	return parseIntentJSON(result.Choices[0].Message.Content)
}

// parseIntentJSON decodes model output, tolerating ```json fences.
func parseIntentJSON(content string) (*OrderIntent, error) {
	content = strings.TrimSpace(content)
	if strings.HasPrefix(content, "```") {
		content = strings.TrimPrefix(content, "```")
		content = strings.TrimPrefix(strings.TrimSpace(content), "json")
		if i := strings.LastIndex(content, "```"); i >= 0 {
			content = content[:i]
		}
		content = strings.TrimSpace(content)
	}
	var intent OrderIntent
	if err := json.Unmarshal([]byte(content), &intent); err != nil {
		return nil, fmt.Errorf("failed to parse GPT response: %w", err)
	}
	return &intent, nil
}

func truncate(s string, n int) string {
	if len(s) <= n {
		return s
	}
	return s[:n] + "…"
}
