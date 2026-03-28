package handler

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/oblasti/alarm-service/internal/cache"
)

type AlarmHandler struct {
	cache cache.AlarmCache
}

func (h *AlarmHandler) ListAll(w http.ResponseWriter, r *http.Request) {
	statuses, err := h.cache.GetAllStatuses(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "failed to get statuses")
		return
	}
	writeJSON(w, http.StatusOK, statuses)
}

func (h *AlarmHandler) GetByUID(w http.ResponseWriter, r *http.Request) {
	uid := chi.URLParam(r, "oblastUID")
	if uid == "" {
		writeError(w, http.StatusBadRequest, "INVALID_INPUT", "oblast_uid required")
		return
	}

	status, err := h.cache.GetStatus(r.Context(), uid)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "failed to get status")
		return
	}
	writeJSON(w, http.StatusOK, status)
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, status int, code, message string) {
	writeJSON(w, status, map[string]string{"code": code, "message": message})
}
