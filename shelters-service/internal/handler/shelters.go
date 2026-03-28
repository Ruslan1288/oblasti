package handler

import (
	"bytes"
	"compress/gzip"
	"encoding/json"
	"net/http"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/oblasti/shelters-service/internal/complaint"
	"github.com/oblasti/shelters-service/internal/geojson"
	"github.com/oblasti/shelters-service/internal/shelter"
	"go.uber.org/zap"
)

type ShelterHandler struct {
	repo *shelter.Repository
	log  *zap.Logger
}

func (h *ShelterHandler) GetByID(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		writeError(w, 400, "INVALID_INPUT", "invalid id")
		return
	}

	s, err := h.repo.GetByID(r.Context(), id)
	if err != nil {
		h.log.Error("get shelter", zap.Error(err))
		writeError(w, 404, "NOT_FOUND", "shelter not found")
		return
	}
	writeJSON(w, 200, s)
}

func (h *ShelterHandler) Nearby(w http.ResponseWriter, r *http.Request) {
	lon, err1 := strconv.ParseFloat(r.URL.Query().Get("lon"), 64)
	lat, err2 := strconv.ParseFloat(r.URL.Query().Get("lat"), 64)
	if err1 != nil || err2 != nil {
		writeError(w, 400, "INVALID_INPUT", "lat and lon are required")
		return
	}

	radius := 1000
	if v := r.URL.Query().Get("radius"); v != "" {
		if n, err := strconv.Atoi(v); err == nil {
			radius = n
		}
	}
	limit := 20
	if v := r.URL.Query().Get("limit"); v != "" {
		if n, err := strconv.Atoi(v); err == nil {
			limit = n
		}
	}

	results, err := h.repo.GetNearby(r.Context(), shelter.NearbyQuery{
		Longitude:    lon,
		Latitude:     lat,
		RadiusMeters: radius,
		Limit:        limit,
	})
	if err != nil {
		h.log.Error("get nearby", zap.Error(err))
		writeError(w, 500, "INTERNAL_ERROR", "failed to get nearby shelters")
		return
	}
	writeJSON(w, 200, results)
}

func (h *ShelterHandler) List(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	var accessible *bool
	if v := q.Get("accessible"); v == "true" {
		t := true
		accessible = &t
	} else if v == "false" {
		f := false
		accessible = &f
	}

	limit := 50
	offset := 0
	if v, err := strconv.Atoi(q.Get("limit")); err == nil {
		limit = v
	}
	if v, err := strconv.Atoi(q.Get("offset")); err == nil {
		offset = v
	}

	shelters, err := h.repo.List(r.Context(), shelter.ListQuery{
		Type:       q.Get("type"),
		Accessible: accessible,
		Limit:      limit,
		Offset:     offset,
	})
	if err != nil {
		h.log.Error("list shelters", zap.Error(err))
		writeError(w, 500, "INTERNAL_ERROR", "failed to list shelters")
		return
	}
	writeJSON(w, 200, shelters)
}

// GeoJSONHandler

type GeoJSONHandler struct {
	cache *geojson.Cache
}

func (h *GeoJSONHandler) Download(w http.ResponseWriter, r *http.Request) {
	bundle, err := h.cache.Get(r.Context())
	if err != nil {
		writeError(w, 500, "INTERNAL_ERROR", "failed to build geojson")
		return
	}

	// ETag кешування
	if r.Header.Get("If-None-Match") == bundle.ETag {
		w.WriteHeader(http.StatusNotModified)
		return
	}

	w.Header().Set("Content-Type", "application/geo+json")
	w.Header().Set("ETag", bundle.ETag)
	w.Header().Set("Cache-Control", "public, max-age=3600")

	// Gzip якщо клієнт підтримує
	if acceptsGzip(r) {
		var buf bytes.Buffer
		gz := gzip.NewWriter(&buf)
		gz.Write(bundle.Data)
		gz.Close()

		w.Header().Set("Content-Encoding", "gzip")
		w.Write(buf.Bytes())
		return
	}
	w.Write(bundle.Data)
}

// ComplaintHandler

type ComplaintHandler struct {
	repo *complaint.Repository
	log  *zap.Logger
}

type createComplaintRequest struct {
	Type    string `json:"type"`
	Comment string `json:"comment"`
}

func (h *ComplaintHandler) Create(w http.ResponseWriter, r *http.Request) {
	shelterID, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		writeError(w, 400, "INVALID_INPUT", "invalid shelter id")
		return
	}

	var req createComplaintRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, 400, "INVALID_INPUT", "invalid JSON")
		return
	}

	c, err := h.repo.Create(r.Context(), complaint.CreateRequest{
		ShelterID: shelterID,
		Type:      req.Type,
		Comment:   req.Comment,
	})
	if err != nil {
		h.log.Error("create complaint", zap.Error(err))
		writeError(w, 400, "INVALID_INPUT", err.Error())
		return
	}
	writeJSON(w, 201, c)
}

func (h *ComplaintHandler) List(w http.ResponseWriter, r *http.Request) {
	shelterID, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		writeError(w, 400, "INVALID_INPUT", "invalid shelter id")
		return
	}

	complaints, err := h.repo.ListByShelter(r.Context(), shelterID, 20)
	if err != nil {
		h.log.Error("list complaints", zap.Error(err))
		writeError(w, 500, "INTERNAL_ERROR", "failed to list complaints")
		return
	}
	writeJSON(w, 200, complaints)
}

// helpers

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, status int, code, message string) {
	writeJSON(w, status, map[string]string{"code": code, "message": message})
}

func acceptsGzip(r *http.Request) bool {
	ae := r.Header.Get("Accept-Encoding")
	for _, s := range splitHeader(ae) {
		if s == "gzip" {
			return true
		}
	}
	return false
}

func splitHeader(h string) []string {
	var parts []string
	start := 0
	for i := 0; i <= len(h); i++ {
		if i == len(h) || h[i] == ',' {
			p := strings.TrimSpace(h[start:i])
			if p != "" {
				parts = append(parts, p)
			}
			start = i + 1
		}
	}
	return parts
}
