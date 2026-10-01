package handlers

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"time"

	"github.com/buyinggroup/platform/internal/ai"
	"github.com/buyinggroup/platform/internal/core"
	"github.com/buyinggroup/platform/internal/logger"
	"github.com/go-chi/chi/v5"
)

type VoiceOrderHandler struct {
	db            *sql.DB
	whisperClient *ai.WhisperClient
	gptClient     *ai.GPTClient
	bg            core.Background
}

func NewVoiceOrderHandler(db *sql.DB, bg core.Background) *VoiceOrderHandler {
	return &VoiceOrderHandler{
		db:            db,
		whisperClient: ai.NewWhisperClient(),
		gptClient:     ai.NewGPTClient(),
		bg:            bg,
	}
}

// UploadVoiceOrder handles audio file upload
func (h *VoiceOrderHandler) UploadVoiceOrder(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r)

	// Parse multipart form (10MB max)
	if err := r.ParseMultipartForm(10 << 20); err != nil {
		respondError(w, http.StatusBadRequest, "File too large (max 10MB)")
		return
	}

	file, header, err := r.FormFile("audio")
	if err != nil {
		respondError(w, http.StatusBadRequest, "No audio file provided")
		return
	}
	defer file.Close()

	// Create uploads directory if not exists
	uploadsDir := "/tmp/voice_orders"
	os.MkdirAll(uploadsDir, 0755)

	// Save audio file (filepath.Base blocks path traversal via crafted filenames)
	timestamp := time.Now().Unix()
	safeName := filepath.Base(header.Filename)
	audioPath := filepath.Join(uploadsDir, fmt.Sprintf("voice_%d_%d_%s", userID, timestamp, safeName))

	dst, err := os.Create(audioPath)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to save audio")
		return
	}
	defer dst.Close()

	if _, err := io.Copy(dst, file); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to save audio")
		return
	}

	// Create voice order record
	var voiceOrderID int
	err = h.db.QueryRow(`
		INSERT INTO voice_orders (user_id, audio_url, status, created_at)
		VALUES ($1, $2, 'processing', NOW())
		RETURNING id
	`, userID, audioPath).Scan(&voiceOrderID)

	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to create voice order")
		return
	}

	// Transcription + parsing take seconds; the client polls GET /orders/voice/{id}.
	h.bg.Go("voice-order", func(ctx context.Context) error {
		h.processVoiceOrder(ctx, voiceOrderID, audioPath)
		return nil
	})

	respondJSON(w, http.StatusCreated, map[string]interface{}{
		"voice_order_id": voiceOrderID,
		"status":         "processing",
		"estimated_time": 5,
	})
}

// processVoiceOrder handles async processing
func (h *VoiceOrderHandler) processVoiceOrder(ctx context.Context, voiceOrderID int, audioPath string) {
	defer os.Remove(audioPath) // the audio is not kept, whatever the outcome
	defer func() {
		if r := recover(); r != nil {
			logger.Get().Error("voice order processing panicked", "panic", r)
			h.updateVoiceOrderError(voiceOrderID, "Internal processing error")
		}
	}()

	// MOCK MODE: explicit opt-in for demos (VOICE_MOCK=true). Never silently
	// fake orders in production — without it, missing keys/binaries surface
	// as real errors on the voice order.
	if os.Getenv("VOICE_MOCK") == "true" {
		time.Sleep(2 * time.Second) // Simulate processing time

		mockTranscription := "I need 3 cases of oat milk and 2 bags of coffee beans."
		mockIntent := map[string]interface{}{
			"items": []map[string]interface{}{
				{"product": "Oat Milk", "quantity": 3, "unit": "cases", "confidence": 0.98},
				{"product": "Coffee Beans", "quantity": 2, "unit": "bags", "confidence": 0.95},
			},
			"total_items": 2,
			"ambiguous":   false,
		}

		intentJSON, _ := json.Marshal(mockIntent)

		h.db.Exec(`
			UPDATE voice_orders
			SET transcription = $1,
				parsed_intent = $2,
				status = 'ready',
				processed_at = NOW()
			WHERE id = $3
		`, mockTranscription, intentJSON, voiceOrderID)

		os.Remove(audioPath)
		return
	}

	// Step 1: Transcribe audio
	transcription, err := h.whisperClient.Transcribe(ctx, audioPath)
	if err != nil {
		h.updateVoiceOrderError(voiceOrderID, fmt.Sprintf("Transcription failed: %v", err))
		return
	}

	// Step 2: Parse intent with LLM (OpenAI cloud or local Ollama)
	intent, err := h.gptClient.ParseOrderIntent(ctx, transcription)
	if err != nil {
		h.updateVoiceOrderError(voiceOrderID, fmt.Sprintf("Parsing failed: %v", err))
		return
	}

	// Step 3: Save results
	intentJSON, err := json.Marshal(intent)
	if err != nil {
		h.updateVoiceOrderError(voiceOrderID, fmt.Sprintf("Serialization failed: %v", err))
		return
	}
	_, err = h.db.ExecContext(ctx, `
		UPDATE voice_orders
		SET transcription = $1,
			parsed_intent = $2,
			status = 'ready',
			processed_at = NOW()
		WHERE id = $3
	`, transcription, intentJSON, voiceOrderID)

	if err != nil {
		h.updateVoiceOrderError(voiceOrderID, fmt.Sprintf("Save failed: %v", err))
	}
}

func (h *VoiceOrderHandler) updateVoiceOrderError(voiceOrderID int, errorMsg string) {
	h.db.Exec(`
		UPDATE voice_orders
		SET status = 'failed',
			error_message = $1,
			processed_at = NOW()
		WHERE id = $2
	`, errorMsg, voiceOrderID)
}

// GetVoiceOrder returns the voice order details
func (h *VoiceOrderHandler) GetVoiceOrder(w http.ResponseWriter, r *http.Request) {
	voiceOrderID, _ := strconv.Atoi(chi.URLParam(r, "id"))
	userID := GetUserID(r)
	var vo struct {
		ID            int             `json:"id"`
		Transcription string          `json:"transcription"`
		ParsedIntent  json.RawMessage `json:"parsed_intent"`
		Status        string          `json:"status"`
		ErrorMessage  *string         `json:"error_message"`
		CreatedAt     time.Time       `json:"created_at"`
	}

	err := h.db.QueryRow(`
		SELECT id, COALESCE(transcription, ''), COALESCE(parsed_intent, '{}'), status, error_message, created_at
		FROM voice_orders
		WHERE id = $1 AND user_id = $2
	`, voiceOrderID, userID).Scan(
		&vo.ID, &vo.Transcription, &vo.ParsedIntent, &vo.Status, &vo.ErrorMessage, &vo.CreatedAt,
	)

	if err != nil {
		respondError(w, http.StatusNotFound, "Voice order not found")
		return
	}

	respondJSON(w, http.StatusOK, vo)
}

// ConfirmVoiceOrder marks the buyer's parsed voice order as reviewed.
// It does not place orders: the parsed lines are free-text product names,
// and the client adds the matching catalogue products to the cart.
func (h *VoiceOrderHandler) ConfirmVoiceOrder(w http.ResponseWriter, r *http.Request) {
	voiceOrderID, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid voice order ID")
		return
	}

	res, err := h.db.ExecContext(r.Context(), `
		UPDATE voice_orders SET status = 'confirmed'
		WHERE id = $1 AND user_id = $2 AND status <> 'confirmed'
	`, voiceOrderID, GetUserID(r))
	if err != nil {
		logger.FromContext(r.Context()).Error("confirm voice order failed", "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to confirm voice order")
		return
	}
	if n, _ := res.RowsAffected(); n == 0 {
		respondError(w, http.StatusNotFound, "Voice order not found or already confirmed")
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"message": "Voice order confirmed. Add the matched items to your cart to check out.",
	})
}
