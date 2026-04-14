package handler

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/oblasti/alarm-service/internal/tokens"
)

type TokenHandler struct {
	store *tokens.Store
}

type registerTokenRequest struct {
	Token          string   `json:"token"`
	Platform       string   `json:"platform"`
	WatchedOblasts []string `json:"watched_oblasts"` // порожній = всі регіони
}

func (h *TokenHandler) Register(w http.ResponseWriter, r *http.Request) {
	var req registerTokenRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_INPUT", "invalid JSON")
		return
	}

	if req.Token == "" {
		writeError(w, http.StatusBadRequest, "INVALID_INPUT", "token is required")
		return
	}
	if req.Platform != "ios" && req.Platform != "android" {
		writeError(w, http.StatusBadRequest, "INVALID_INPUT", "platform must be ios or android")
		return
	}
	if req.WatchedOblasts == nil {
		req.WatchedOblasts = []string{}
	}

	if err := h.store.Register(r.Context(), req.Token, req.Platform, req.WatchedOblasts); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "failed to register token")
		return
	}

	w.WriteHeader(http.StatusCreated)
}

func (h *TokenHandler) Unregister(w http.ResponseWriter, r *http.Request) {
	token := chi.URLParam(r, "token")
	if token == "" {
		writeError(w, http.StatusBadRequest, "INVALID_INPUT", "token required")
		return
	}

	if err := h.store.Unregister(r.Context(), token); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "failed to unregister token")
		return
	}

	w.WriteHeader(http.StatusNoContent)
}
