package handler

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/oblasti/alarm-service/internal/cache"
	"github.com/oblasti/alarm-service/internal/events"
	"github.com/oblasti/alarm-service/internal/history"
	"github.com/oblasti/alarm-service/internal/model"
)

type AlarmHandler struct {
	cache   cache.AlarmCache
	history *history.Store
	events  *events.Store
}

func (h *AlarmHandler) ListAll(w http.ResponseWriter, r *http.Request) {
	statuses, err := h.cache.GetAllStatuses(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "failed to get statuses")
		return
	}
	writeJSON(w, http.StatusOK, statuses)
}

func (h *AlarmHandler) ListEvents(w http.ResponseWriter, r *http.Request) {
	entries, err := h.events.GetRecent(r.Context(), 200)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "failed to get events")
		return
	}
	if entries == nil {
		entries = []model.AlarmEvent{}
	}
	writeJSON(w, http.StatusOK, entries)
}

func (h *AlarmHandler) ListHistory(w http.ResponseWriter, r *http.Request) {
	entries, err := h.history.GetRecent(r.Context(), 50)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "failed to get history")
		return
	}
	if entries == nil {
		entries = []model.HistoryEntry{}
	}
	writeJSON(w, http.StatusOK, entries)
}

func (h *AlarmHandler) ListDistricts(w http.ResponseWriter, r *http.Request) {
	districts, err := h.cache.GetAllDistricts(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "failed to get districts")
		return
	}
	writeJSON(w, http.StatusOK, districts)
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
