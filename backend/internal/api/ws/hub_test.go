package ws

import (
	"encoding/json"
	"testing"
	"time"

	"github.com/stretchr/testify/require"
)

func TestSendToUser_DeliversAndCleansDeadClients(t *testing.T) {
	h := NewHub()

	// Live client with space in send channel
	live := &Client{send: make(chan []byte, 1), userID: 42}
	// Dead client: buffer full to simulate unblockable client
	dead := &Client{send: make(chan []byte, 1), userID: 42}
	// Fill dead channel so a non-blocking send will fail (default case)
	dead.send <- []byte("blocked")

	// Register both clients into hub maps
	h.mu.Lock()
	h.clients[live] = true
	h.clients[dead] = true
	if _, ok := h.userClients[42]; !ok {
		h.userClients[42] = make(map[*Client]bool)
	}
	h.userClients[42][live] = true
	h.userClients[42][dead] = true
	h.mu.Unlock()

	// Send a message to user 42
	payload := map[string]string{"type": "message", "content": "hello"}
	h.SendToUser(42, payload)

	// live client should receive message
	select {
	case b := <-live.send:
		var m map[string]string
		err := json.Unmarshal(b, &m)
		require.NoError(t, err)
		require.Equal(t, "hello", m["content"])
	case <-time.After(500 * time.Millisecond):
		t.Fatal("expected live client to receive message")
	}

	// Wait a moment for cleanup to happen
	time.Sleep(50 * time.Millisecond)

	// dead client should have been removed from hub (cleanup)
	h.mu.RLock()
	// The user's map may be removed entirely once no clients remain.
	if um, ok := h.userClients[42]; ok {
		_, deadPresent := um[dead]
		require.False(t, deadPresent, "dead client must be removed from userClients")
	}
	_, livePresent := h.clients[live]
	_, deadPresentTop := h.clients[dead]
	h.mu.RUnlock()
	require.True(t, livePresent, "live client should still be registered in hub.clients")
	require.False(t, deadPresentTop, "dead client should be removed from hub.clients")
}
