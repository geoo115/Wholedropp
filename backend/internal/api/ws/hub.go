package ws

import (
	"encoding/json"
	"sync"

	"github.com/buyinggroup/platform/internal/logger"
)

// Hub maintains the set of active clients and broadcasts messages to the
// clients.
type Hub struct {
	// Registered clients.
	clients map[*Client]bool

	// Map of user ID to their active clients (for targeted messaging)
	userClients map[int]map[*Client]bool

	// Inbound messages from the clients.
	broadcast chan []byte

	// Register requests from the clients.
	register chan *Client

	// Unregister requests from clients.
	unregister chan *Client

	// Mutex to protect map access
	mu sync.RWMutex
}

func NewHub() *Hub {
	return &Hub{
		broadcast:   make(chan []byte),
		register:    make(chan *Client),
		unregister:  make(chan *Client),
		clients:     make(map[*Client]bool),
		userClients: make(map[int]map[*Client]bool),
	}
}

func (h *Hub) Run() {
	for {
		select {
		case client := <-h.register:
			h.mu.Lock()
			h.clients[client] = true
			if _, ok := h.userClients[client.userID]; !ok {
				h.userClients[client.userID] = make(map[*Client]bool)
			}
			h.userClients[client.userID][client] = true
			h.mu.Unlock()

		case client := <-h.unregister:
			h.mu.Lock()
			if _, ok := h.clients[client]; ok {
				delete(h.clients, client)
				close(client.send)

				if userMap, ok := h.userClients[client.userID]; ok {
					delete(userMap, client)
					if len(userMap) == 0 {
						delete(h.userClients, client.userID)
					}
				}
			}
			h.mu.Unlock()

		case message := <-h.broadcast:
			// Collect clients whose buffers are full under the read lock and
			// unregister them afterwards under the write lock.
			h.mu.RLock()
			var deadClients []*Client
			for client := range h.clients {
				select {
				case client.send <- message:
				default:
					deadClients = append(deadClients, client)
				}
			}
			h.mu.RUnlock()

			// Remove dead clients under Write Lock
			if len(deadClients) > 0 {
				h.mu.Lock()
				for _, client := range deadClients {
					if _, ok := h.clients[client]; ok {
						delete(h.clients, client)
						close(client.send)
						if userMap, ok := h.userClients[client.userID]; ok {
							delete(userMap, client)
							if len(userMap) == 0 {
								delete(h.userClients, client.userID)
							}
						}
					}
				}
				h.mu.Unlock()
			}
		}
	}
}

// SendToUser sends a message to a specific user's connected clients
func (h *Hub) SendToUser(userID int, message interface{}) {
	msgBytes, err := json.Marshal(message)
	if err != nil {
		logger.Get().Error("ws: marshal message", "error", err)
		return
	}

	// 1. Read Lock: collect dead clients without blocking
	h.mu.RLock()
	userMap, ok := h.userClients[userID]
	if !ok {
		h.mu.RUnlock()
		return
	}

	var deadClients []*Client
	for client := range userMap {
		select {
		case client.send <- msgBytes:
		default:
			deadClients = append(deadClients, client)
		}
	}
	h.mu.RUnlock()

	// 2. Write Lock: clean up dead clients if any found
	if len(deadClients) > 0 {
		h.mu.Lock()
		defer h.mu.Unlock()

		// Re-check existence in case they changed since RUnlock
		for _, client := range deadClients {
			if _, ok := h.clients[client]; ok {
				delete(h.clients, client)
				close(client.send)
				if uMap, ok := h.userClients[client.userID]; ok {
					delete(uMap, client)
					if len(uMap) == 0 {
						delete(h.userClients, client.userID)
					}
				}
			}
		}
	}
}

// BroadcastEvent sends a structured event to all connected clients (for testing or system-wide alerts)
func (h *Hub) BroadcastEvent(event interface{}) {
	msgBytes, err := json.Marshal(event)
	if err != nil {
		logger.Get().Error("ws: marshal broadcast", "error", err)
		return
	}
	h.broadcast <- msgBytes
}

// BroadcastToAdmins sends a message to all connected admin clients
func (h *Hub) BroadcastToAdmins(event interface{}) {
	msgBytes, err := json.Marshal(event)
	if err != nil {
		logger.Get().Error("ws: marshal admin broadcast", "error", err)
		return
	}

	// 1. Read Lock: send to admins, collect dead ones
	h.mu.RLock()
	var deadClients []*Client
	for client := range h.clients {
		if client.isAdmin {
			select {
			case client.send <- msgBytes:
			default:
				deadClients = append(deadClients, client)
			}
		}
	}
	h.mu.RUnlock()

	// 2. Write Lock: clean up dead clients
	if len(deadClients) > 0 {
		h.mu.Lock()
		defer h.mu.Unlock()

		for _, client := range deadClients {
			if _, ok := h.clients[client]; ok {
				delete(h.clients, client)
				close(client.send)
				if userMap, ok := h.userClients[client.userID]; ok {
					delete(userMap, client)
					if len(userMap) == 0 {
						delete(h.userClients, client.userID)
					}
				}
			}
		}
	}
}
