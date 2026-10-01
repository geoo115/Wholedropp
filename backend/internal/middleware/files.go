package middleware

import (
	"io/fs"
	"net/http"
)

// FilesOnly wraps a FileSystem so directories cannot be opened, which
// turns off http.FileServer's directory listings (they answer 404).
func FilesOnly(root http.FileSystem) http.FileSystem {
	return filesOnly{root}
}

type filesOnly struct{ root http.FileSystem }

func (f filesOnly) Open(name string) (http.File, error) {
	file, err := f.root.Open(name)
	if err != nil {
		return nil, err
	}
	info, err := file.Stat()
	if err != nil {
		file.Close()
		return nil, err
	}
	if info.IsDir() {
		file.Close()
		return nil, fs.ErrNotExist
	}
	return file, nil
}
