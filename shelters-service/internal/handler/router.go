package handler

import (
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/oblasti/shelters-service/internal/complaint"
	"github.com/oblasti/shelters-service/internal/geojson"
	"github.com/oblasti/shelters-service/internal/shelter"
	"go.uber.org/zap"
)

func NewRouter(
	shelterRepo *shelter.Repository,
	complaintRepo *complaint.Repository,
	geoCache *geojson.Cache,
	log *zap.Logger,
) http.Handler {
	r := chi.NewRouter()
	r.Use(middleware.RequestID)
	r.Use(middleware.RealIP)
	r.Use(middleware.Recoverer)

	r.Get("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"status":"ok","service":"shelters-service"}`))
	})

	r.Route("/v1", func(r chi.Router) {
		sh := &ShelterHandler{repo: shelterRepo, log: log}
		r.Get("/shelters", sh.List)
		r.Get("/shelters/nearby", sh.Nearby)
		r.Get("/shelters/{id}", sh.GetByID)

		gh := &GeoJSONHandler{cache: geoCache}
		r.Get("/shelters/geojson/kyiv-oblast.json", gh.Download)

		ch := &ComplaintHandler{repo: complaintRepo, log: log}
		r.Post("/shelters/{id}/complaints", ch.Create)
		r.Get("/shelters/{id}/complaints", ch.List)
	})

	return r
}
