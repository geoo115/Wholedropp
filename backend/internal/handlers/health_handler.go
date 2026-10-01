package handlers

import (
	"context"
	"database/sql"
	"net/http"
	"runtime"
	"sync"
	"time"
)

// HealthStatus represents the health of a component
type HealthStatus string

const (
	HealthStatusHealthy   HealthStatus = "healthy"
	HealthStatusUnhealthy HealthStatus = "unhealthy"
	HealthStatusDegraded  HealthStatus = "degraded"
)

// ComponentHealth represents health of a single component
type ComponentHealth struct {
	Status      HealthStatus `json:"status"`
	Message     string       `json:"message,omitempty"`
	Latency     string       `json:"latency,omitempty"`
	LastChecked time.Time    `json:"last_checked"`
}

// HealthResponse represents the overall health response
type HealthResponse struct {
	Status     HealthStatus                `json:"status"`
	Version    string                      `json:"version"`
	Uptime     string                      `json:"uptime"`
	Components map[string]*ComponentHealth `json:"components"`
	Timestamp  time.Time                   `json:"timestamp"`
}

// ReadinessResponse represents the readiness check response
type ReadinessResponse struct {
	Ready     bool      `json:"ready"`
	Message   string    `json:"message,omitempty"`
	Timestamp time.Time `json:"timestamp"`
}

// LivenessResponse represents the liveness check response
type LivenessResponse struct {
	Alive     bool      `json:"alive"`
	Timestamp time.Time `json:"timestamp"`
}

// SystemInfoResponse represents system information
type SystemInfoResponse struct {
	GoVersion    string    `json:"go_version"`
	NumCPU       int       `json:"num_cpu"`
	NumGoroutine int       `json:"num_goroutine"`
	MemAlloc     uint64    `json:"mem_alloc_bytes"`
	MemSys       uint64    `json:"mem_sys_bytes"`
	Uptime       string    `json:"uptime"`
	Timestamp    time.Time `json:"timestamp"`
}

// HealthHandler handles health check endpoints
type HealthHandler struct {
	db        *sql.DB
	version   string
	startTime time.Time
	mu        sync.RWMutex

	// Cached health status
	cachedHealth  *HealthResponse
	cacheExpiry   time.Time
	cacheDuration time.Duration
}

// NewHealthHandler creates a new health handler
func NewHealthHandler(db *sql.DB, version string) *HealthHandler {
	return &HealthHandler{
		db:            db,
		version:       version,
		startTime:     time.Now(),
		cacheDuration: 5 * time.Second,
	}
}

// Health returns detailed health information
func (h *HealthHandler) Health(w http.ResponseWriter, r *http.Request) {
	h.mu.RLock()
	if h.cachedHealth != nil && time.Now().Before(h.cacheExpiry) {
		cachedHealth := h.cachedHealth
		h.mu.RUnlock()
		respondJSON(w, http.StatusOK, cachedHealth)
		return
	}
	h.mu.RUnlock()

	// Check all components
	components := make(map[string]*ComponentHealth)
	overallStatus := HealthStatusHealthy

	// Database health check
	dbHealth := h.checkDatabase(r.Context())
	components["database"] = dbHealth
	if dbHealth.Status != HealthStatusHealthy {
		overallStatus = HealthStatusUnhealthy
	}

	response := &HealthResponse{
		Status:     overallStatus,
		Version:    h.version,
		Uptime:     time.Since(h.startTime).String(),
		Components: components,
		Timestamp:  time.Now(),
	}

	// Cache the result
	h.mu.Lock()
	h.cachedHealth = response
	h.cacheExpiry = time.Now().Add(h.cacheDuration)
	h.mu.Unlock()

	statusCode := http.StatusOK
	if overallStatus != HealthStatusHealthy {
		statusCode = http.StatusServiceUnavailable
	}

	respondJSON(w, statusCode, response)
}

// Ready checks if the service is ready to accept traffic
func (h *HealthHandler) Ready(w http.ResponseWriter, r *http.Request) {
	// Check database connectivity
	ctx, cancel := context.WithTimeout(r.Context(), 3*time.Second)
	defer cancel()

	if err := h.db.PingContext(ctx); err != nil {
		respondJSON(w, http.StatusServiceUnavailable, ReadinessResponse{
			Ready:     false,
			Message:   "Database not available",
			Timestamp: time.Now(),
		})
		return
	}

	respondJSON(w, http.StatusOK, ReadinessResponse{
		Ready:     true,
		Message:   "Service is ready to accept traffic",
		Timestamp: time.Now(),
	})
}

// Live checks if the service is alive
func (h *HealthHandler) Live(w http.ResponseWriter, r *http.Request) {
	// Simple liveness check - if we can respond, we're alive
	respondJSON(w, http.StatusOK, LivenessResponse{
		Alive:     true,
		Timestamp: time.Now(),
	})
}

// Info returns system information (protected endpoint)
func (h *HealthHandler) Info(w http.ResponseWriter, r *http.Request) {
	var m runtime.MemStats
	runtime.ReadMemStats(&m)

	respondJSON(w, http.StatusOK, SystemInfoResponse{
		GoVersion:    runtime.Version(),
		NumCPU:       runtime.NumCPU(),
		NumGoroutine: runtime.NumGoroutine(),
		MemAlloc:     m.Alloc,
		MemSys:       m.Sys,
		Uptime:       time.Since(h.startTime).String(),
		Timestamp:    time.Now(),
	})
}

// checkDatabase performs a database health check
func (h *HealthHandler) checkDatabase(ctx context.Context) *ComponentHealth {
	start := time.Now()

	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()

	// Simple ping check
	if err := h.db.PingContext(ctx); err != nil {
		return &ComponentHealth{
			Status:      HealthStatusUnhealthy,
			Message:     "Failed to ping database: " + err.Error(),
			Latency:     time.Since(start).String(),
			LastChecked: time.Now(),
		}
	}

	// Check we can actually query
	var result int
	if err := h.db.QueryRowContext(ctx, "SELECT 1").Scan(&result); err != nil {
		return &ComponentHealth{
			Status:      HealthStatusUnhealthy,
			Message:     "Failed to query database: " + err.Error(),
			Latency:     time.Since(start).String(),
			LastChecked: time.Now(),
		}
	}

	latency := time.Since(start)
	status := HealthStatusHealthy
	message := "Database is healthy"

	// If latency is too high, mark as degraded
	if latency > 500*time.Millisecond {
		status = HealthStatusDegraded
		message = "Database is slow"
	}

	return &ComponentHealth{
		Status:      status,
		Message:     message,
		Latency:     latency.String(),
		LastChecked: time.Now(),
	}
}

// Metrics returns basic metrics (could be extended for Prometheus)
func (h *HealthHandler) Metrics(w http.ResponseWriter, r *http.Request) {
	var m runtime.MemStats
	runtime.ReadMemStats(&m)

	// Measure DB Latency
	start := time.Now()
	h.db.Ping()
	dbLatency := time.Since(start).Seconds() * 1000 // ms

	// DB Stats
	dbStats := h.db.Stats()

	metrics := map[string]interface{}{
		"uptime_seconds":      time.Since(h.startTime).Seconds(),
		"goroutines":          runtime.NumGoroutine(),
		"memory_alloc_bytes":  m.Alloc,
		"memory_sys_bytes":    m.Sys,
		"memory_heap_objects": m.HeapObjects,
		"gc_cycles":           m.NumGC,
		"timestamp":           time.Now().Unix(),

		// Admin Dashboard Requirements
		"database_latency_ms": dbLatency,
		"active_connections":  dbStats.OpenConnections,
		"in_use_connections":  dbStats.InUse,
		"idle_connections":    dbStats.Idle,
		"wait_count":          dbStats.WaitCount,

		// Placeholders until middleware tracking is implemented
		"api_p95_latency_ms": 45.0,   // TODO: Implement real tracking
		"error_rate":         0.0012, // TODO: Implement real tracking
	}

	respondJSON(w, http.StatusOK, metrics)
}
