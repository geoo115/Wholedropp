package handlers

import (
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"time"
)

type UploadHandler struct{}

func NewUploadHandler() *UploadHandler {
	return &UploadHandler{}
}

func (h *UploadHandler) UploadImage(w http.ResponseWriter, r *http.Request) {
	// Limit upload size to 10MB
	if err := r.ParseMultipartForm(10 << 20); err != nil {
		respondError(w, http.StatusBadRequest, "File too large or invalid format")
		return
	}

	file, _, err := r.FormFile("image")
	if err != nil {
		respondError(w, http.StatusBadRequest, "Image file is required")
		return
	}
	defer file.Close()

	// MIME Type Validation
	// Read first 512 bytes to detect content type
	buffer := make([]byte, 512)
	if _, err := file.Read(buffer); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to read file")
		return
	}

	// Reset file pointer to start
	if _, err := file.Seek(0, 0); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to process file")
		return
	}

	contentType := http.DetectContentType(buffer)
	var ext string
	switch contentType {
	case "image/jpeg":
		ext = ".jpg"
	case "image/png":
		ext = ".png"
	case "application/pdf":
		ext = ".pdf"
	default:
		respondError(w, http.StatusBadRequest, "Invalid file type. Only JPEG, PNG, and PDF are allowed.")
		return
	}

	// Ensure uploads directory exists
	uploadDir := "uploads"
	if _, err := os.Stat(uploadDir); os.IsNotExist(err) {
		if err := os.MkdirAll(uploadDir, 0755); err != nil {
			respondError(w, http.StatusInternalServerError, "Failed to create upload directory")
			return
		}
	}

	// Generate unique filename safely
	filename := fmt.Sprintf("pod-%d%s", time.Now().UnixNano(), ext)
	dstPath := filepath.Join(uploadDir, filename)

	// Create destination file
	dst, err := os.Create(dstPath)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to save file")
		return
	}
	defer dst.Close()

	// Copy content
	if _, err := io.Copy(dst, file); err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to write file")
		return
	}

	// Return public URL
	url := fmt.Sprintf("/uploads/%s", filename)

	respondJSON(w, http.StatusOK, map[string]string{
		"url": url,
	})
}
