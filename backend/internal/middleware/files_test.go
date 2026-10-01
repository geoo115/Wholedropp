package middleware

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
)

func TestFilesOnly_NoDirectoryListing(t *testing.T) {
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, "a1b2c3.jpg"), []byte("img"), 0o644); err != nil {
		t.Fatal(err)
	}
	srv := http.StripPrefix("/uploads", http.FileServer(FilesOnly(http.Dir(dir))))

	for path, want := range map[string]int{
		"/uploads/":           http.StatusNotFound,
		"/uploads/a1b2c3.jpg": http.StatusOK,
	} {
		rec := httptest.NewRecorder()
		srv.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, path, nil))
		if rec.Code != want {
			t.Errorf("GET %s = %d, want %d", path, rec.Code, want)
		}
	}
}
