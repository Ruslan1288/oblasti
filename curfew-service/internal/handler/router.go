package handler

import (
	"crypto/subtle"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/oblasti/curfew-service/internal/curfew"
	"github.com/oblasti/curfew-service/internal/notify"
	"go.uber.org/zap"
)

func NewRouter(repo *curfew.Repository, fcm notify.FCMClient, adminKey string, log *zap.Logger) http.Handler {
	r := chi.NewRouter()
	r.Use(middleware.RequestID)
	r.Use(middleware.RealIP)
	r.Use(middleware.Recoverer)

	r.Get("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"status":"ok","service":"curfew-service"}`))
	})

	h := &CurfewHandler{repo: repo, log: log}

	r.Route("/v1", func(r chi.Router) {
		// Публічні ендпоінти
		r.Get("/curfews", h.ListActive)
		r.Get("/curfews/{id}", h.GetByID)

		// Адмін ендпоінти
		r.Group(func(r chi.Router) {
			r.Use(adminKeyMiddleware(adminKey))
			r.Post("/admin/curfews", h.Create)
			r.Put("/admin/curfews/{id}", h.Update)
			r.Delete("/admin/curfews/{id}", h.Delete)
		})
	})

	return r
}

// adminKeyMiddleware перевіряє X-Admin-Key заголовок через constant-time порівняння
func adminKeyMiddleware(adminKey string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			provided := r.Header.Get("X-Admin-Key")
			if subtle.ConstantTimeCompare([]byte(provided), []byte(adminKey)) != 1 {
				writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "invalid admin key")
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}
