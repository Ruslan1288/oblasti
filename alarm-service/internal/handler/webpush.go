package handler

import (
	"encoding/json"
	"net/http"

	"github.com/oblasti/alarm-service/internal/webpush"
)

type WebPushHandler struct {
	store      *webpush.Store
	vapidPublic string
}

type subscribeRequest struct {
	Subscription webpush.Subscription `json:"subscription"`
	OblastName   string               `json:"oblast_name"`
}

func (h *WebPushHandler) Subscribe(w http.ResponseWriter, r *http.Request) {
	var req subscribeRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_INPUT", "invalid JSON")
		return
	}
	if req.Subscription.Endpoint == "" {
		writeError(w, http.StatusBadRequest, "INVALID_INPUT", "endpoint required")
		return
	}

	if err := h.store.Register(r.Context(), req.Subscription, req.OblastName); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "failed to register subscription")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func (h *WebPushHandler) Unsubscribe(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Endpoint string `json:"endpoint"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.Endpoint == "" {
		writeError(w, http.StatusBadRequest, "INVALID_INPUT", "endpoint required")
		return
	}
	if err := h.store.Unregister(r.Context(), req.Endpoint); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "failed to unregister")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func (h *WebPushHandler) VAPIDPublicKey(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{"key": h.vapidPublic})
}
