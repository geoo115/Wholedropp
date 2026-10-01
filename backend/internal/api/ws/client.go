package ws

import (
	"encoding/json"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"

	"github.com/buyinggroup/platform/internal/logger"
	"github.com/gorilla/websocket"
)

const (
	// Time allowed to write a message to the peer.
	writeWait = 10 * time.Second

	// Time allowed to read the next pong message from the peer.
	pongWait = 60 * time.Second

	// Send pings to peer with this period. Must be less than pongWait.
	pingPeriod = (pongWait * 9) / 10

	// Maximum message size allowed from peer.
	// Chat messages can carry a few KB of text; larger frames are rejected.
	// 512 bytes was too small - users could only send ~350 characters
	maxMessageSize = 8192
)

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	// Browsers send cookies on cross-site WebSocket upgrades, so the Origin
	// must be checked to prevent cross-site WebSocket hijacking.
	CheckOrigin: func(r *http.Request) bool {
		origin := r.Header.Get("Origin")
		if origin == "" {
			return true
		}
		originURL, err := url.Parse(origin)
		if err == nil && originURL.Host == r.Host {
			return true
		}

		// Production origins are env-driven (WS_ALLOWED_ORIGINS,
		// comma-separated, plus FRONTEND_URL / DOMAIN). Localhost defaults
		// remain for development.
		allowedOrigins := []string{
			"http://localhost:3000",
			"http://localhost:3001",
		}
		if extra := os.Getenv("WS_ALLOWED_ORIGINS"); extra != "" {
			for _, o := range strings.Split(extra, ",") {
				if o = strings.TrimSpace(o); o != "" {
					allowedOrigins = append(allowedOrigins, o)
				}
			}
		}
		if frontend := strings.TrimSpace(os.Getenv("FRONTEND_URL")); frontend != "" {
			allowedOrigins = append(allowedOrigins, frontend)
		}
		if domain := strings.TrimSpace(os.Getenv("DOMAIN")); domain != "" && domain != "localhost:3000" {
			allowedOrigins = append(allowedOrigins, "https://"+domain, "http://"+domain)
		}
		for _, allowed := range allowedOrigins {
			if origin == allowed {
				return true
			}
		}
		return false
	},
}

// Client is a middleman between the websocket connection and the hub.
type Client struct {
	hub *Hub

	// The websocket connection.
	conn *websocket.Conn

	// Buffered channel of outbound messages.
	send chan []byte

	// User ID associated with this connection
	userID int

	// Is the user an admin?
	isAdmin bool
}

type WSEvent struct {
	Type       string                 `json:"type"` // "message", "typing", "read"
	Payload    map[string]interface{} `json:"payload"`
	ReceiverID int                    `json:"receiver_id"`
	OrderID    *int                   `json:"order_id,omitempty"`
}

// readPump pumps messages from the websocket connection to the hub.
//
// The application runs readPump in a per-connection goroutine. The application
// ensures that there is at most one reader on a connection by executing all
// reads from this goroutine.
func (c *Client) readPump() {
	defer func() {
		c.hub.unregister <- c
		c.conn.Close()
	}()
	c.conn.SetReadLimit(maxMessageSize)
	c.conn.SetReadDeadline(time.Now().Add(pongWait))
	c.conn.SetPongHandler(func(string) error { c.conn.SetReadDeadline(time.Now().Add(pongWait)); return nil })
	for {
		_, message, err := c.conn.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				logger.Get().Warn("ws: unexpected close", "error", err)
			}
			break
		}

		// Parse incoming event
		var event WSEvent
		if err := json.Unmarshal(message, &event); err != nil {
			logger.Get().Warn("ws: invalid message", "error", err)
			continue
		}

		// Inject sender ID for security
		if event.Payload == nil {
			event.Payload = make(map[string]interface{})
		}
		event.Payload["sender_id"] = c.userID

		// Handle ephemeral events (typing, read) directly
		if event.Type == "typing" || event.Type == "stop_typing" || event.Type == "read" {
			c.hub.SendToUser(event.ReceiverID, event)
		}
	}
}

// writePump pumps messages from the hub to the websocket connection.
//
// A goroutine running writePump is started for each connection. The
// application ensures that there is at most one writer to a connection by
// executing all writes from this goroutine.
func (c *Client) writePump() {
	ticker := time.NewTicker(pingPeriod)
	defer func() {
		ticker.Stop()
		c.conn.Close()
	}()
	for {
		select {
		case message, ok := <-c.send:
			c.conn.SetWriteDeadline(time.Now().Add(writeWait))
			if !ok {
				// The hub closed the channel.
				c.conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}

			w, err := c.conn.NextWriter(websocket.TextMessage)
			if err != nil {
				return
			}
			w.Write(message)

			// Add queued chat messages to the current websocket message.
			n := len(c.send)
			for i := 0; i < n; i++ {
				w.Write(<-c.send)
			}

			if err := w.Close(); err != nil {
				return
			}

		case <-ticker.C:
			c.conn.SetWriteDeadline(time.Now().Add(writeWait))
			if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}

// ServeWs handles websocket requests from the peer.
func ServeWs(hub *Hub, w http.ResponseWriter, r *http.Request, userID int, isAdmin bool) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		logger.Get().Warn("ws: upgrade failed", "error", err)
		return
	}
	client := &Client{hub: hub, conn: conn, send: make(chan []byte, 256), userID: userID, isAdmin: isAdmin}
	client.hub.register <- client

	// Allow collection of memory referenced by the caller by doing all work in
	// new goroutines.
	go client.writePump()
	go client.readPump()
}
