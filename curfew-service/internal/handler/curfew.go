package handler

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/oblasti/curfew-service/internal/curfew"
	"go.uber.org/zap"
)

type CurfewHandler struct {
	repo *curfew.Repository
	log  *zap.Logger
}

func (h *CurfewHandler) ListActive(w http.ResponseWriter, r *http.Request) {
	list, err := h.repo.ListActive(r.Context())
	if err != nil {
		h.log.Error("list active curfews", zap.Error(err))
		writeError(w, 500, "INTERNAL_ERROR", "failed to list curfews")
		return
	}
	writeJSON(w, 200, list)
}

func (h *CurfewHandler) GetByID(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		writeError(w, 400, "INVALID_INPUT", "invalid id")
		return
	}
	c, err := h.repo.GetByID(r.Context(), id)
	if err != nil {
		writeError(w, 500, "INTERNAL_ERROR", "failed to get curfew")
		return
	}
	if c == nil {
		writeError(w, 404, "NOT_FOUND", "curfew not found")
		return
	}
	writeJSON(w, 200, c)
}

func (h *CurfewHandler) Create(w http.ResponseWriter, r *http.Request) {
	var req curfew.CreateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, 400, "INVALID_INPUT", "invalid JSON")
		return
	}
	if err := req.Validate(); err != nil {
		writeError(w, 400, "INVALID_INPUT", err.Error())
		return
	}

	c, err := h.repo.Create(r.Context(), req, "admin")
	if err != nil {
		h.log.Error("create curfew", zap.Error(err))
		writeError(w, 500, "INTERNAL_ERROR", "failed to create curfew")
		return
	}
	writeJSON(w, 201, c)
}

func (h *CurfewHandler) Update(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		writeError(w, 400, "INVALID_INPUT", "invalid id")
		return
	}

	var req curfew.CreateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, 400, "INVALID_INPUT", "invalid JSON")
		return
	}
	if err := req.Validate(); err != nil {
		writeError(w, 400, "INVALID_INPUT", err.Error())
		return
	}

	c, err := h.repo.Update(r.Context(), id, req)
	if err != nil {
		h.log.Error("update curfew", zap.Error(err))
		writeError(w, 500, "INTERNAL_ERROR", "failed to update curfew")
		return
	}
	writeJSON(w, 200, c)
}

func (h *CurfewHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		writeError(w, 400, "INVALID_INPUT", "invalid id")
		return
	}
	if err := h.repo.Delete(r.Context(), id); err != nil {
		h.log.Error("delete curfew", zap.Error(err))
		writeError(w, 500, "INTERNAL_ERROR", "failed to delete curfew")
		return
	}
	w.WriteHeader(204)
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, status int, code, message string) {
	writeJSON(w, status, map[string]string{"code": code, "message": message})
}
