package ai

import (
	"context"
	"fmt"
	"os"
	"os/exec"
	"strconv"
	"strings"
	"time"
)

// WhisperClient handles speech-to-text transcription using Whisper.cpp.
// Requires the whisper.cpp binary + model (see WHISPER_BINARY_PATH and
// WHISPER_MODEL_PATH). For Docker deployments, install whisper.cpp in the
// image or run it as a sidecar — there is no in-process fallback.
type WhisperClient struct {
	BinaryPath string
	ModelPath  string
	Threads    int
	Timeout    time.Duration
}

// NewWhisperClient creates a new Whisper client from environment:
// WHISPER_BINARY_PATH (default /opt/whisper/main),
// WHISPER_MODEL_PATH (default /opt/whisper/models/ggml-base.en.bin),
// WHISPER_THREADS (default 4), WHISPER_TIMEOUT_SECONDS (default 120).
func NewWhisperClient() *WhisperClient {
	threads := 4
	if v, err := strconv.Atoi(os.Getenv("WHISPER_THREADS")); err == nil && v > 0 {
		threads = v
	}
	timeout := 120 * time.Second
	if v, err := strconv.Atoi(os.Getenv("WHISPER_TIMEOUT_SECONDS")); err == nil && v > 0 {
		timeout = time.Duration(v) * time.Second
	}
	return &WhisperClient{
		BinaryPath: envOr("WHISPER_BINARY_PATH", "/opt/whisper/main"),
		ModelPath:  envOr("WHISPER_MODEL_PATH", "/opt/whisper/models/ggml-base.en.bin"),
		Threads:    threads,
		Timeout:    timeout,
	}
}

// Transcribe converts audio file to text, bounded by the client timeout.
func (c *WhisperClient) Transcribe(ctx context.Context, audioPath string) (string, error) {
	// Check if files exist
	if _, err := os.Stat(c.BinaryPath); os.IsNotExist(err) {
		return "", fmt.Errorf("whisper binary not found at %s (set WHISPER_BINARY_PATH)", c.BinaryPath)
	}
	if _, err := os.Stat(c.ModelPath); os.IsNotExist(err) {
		return "", fmt.Errorf("whisper model not found at %s (set WHISPER_MODEL_PATH)", c.ModelPath)
	}
	if _, err := os.Stat(audioPath); os.IsNotExist(err) {
		return "", fmt.Errorf("audio file not found at %s", audioPath)
	}

	ctx, cancel := context.WithTimeout(ctx, c.Timeout)
	defer cancel()

	// Run whisper
	cmd := exec.CommandContext(
		ctx,
		c.BinaryPath,
		"-m", c.ModelPath,
		"-f", audioPath,
		"--no-timestamps",
		"--language", "en",
		"--threads", strconv.Itoa(c.Threads),
	)

	output, err := cmd.CombinedOutput()
	if ctx.Err() == context.DeadlineExceeded {
		return "", fmt.Errorf("whisper transcription timed out after %s", c.Timeout)
	}
	if err != nil {
		return "", fmt.Errorf("whisper error: %w, output: %s", err, truncate(string(output), 500))
	}

	// Parse output
	text := strings.TrimSpace(string(output))

	// Remove common whisper artifacts
	text = strings.ReplaceAll(text, "[BLANK_AUDIO]", "")
	text = strings.TrimSpace(text)

	if text == "" {
		return "", fmt.Errorf("no transcription produced")
	}

	return text, nil
}
