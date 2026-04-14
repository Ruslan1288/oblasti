package handler

import (
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/oblasti/alarm-service/internal/cache"
	"github.com/oblasti/alarm-service/internal/events"
	"github.com/oblasti/alarm-service/internal/history"
	"github.com/oblasti/alarm-service/internal/tokens"
	"go.uber.org/zap"
)

func NewRouter(alarmCache cache.AlarmCache, historyStore *history.Store, eventsStore *events.Store, tokenStore *tokens.Store, log *zap.Logger) http.Handler {
	r := chi.NewRouter()

	r.Use(middleware.RequestID)
	r.Use(middleware.RealIP)
	r.Use(zapMiddleware(log))
	r.Use(middleware.Recoverer)

	r.Get("/health", healthHandler)

	r.Route("/v1", func(r chi.Router) {
		ah := &AlarmHandler{cache: alarmCache, history: historyStore, events: eventsStore}
		r.Get("/alarms", ah.ListAll)
		r.Get("/alarms/districts", ah.ListDistricts)
		r.Get("/alarms/events", ah.ListEvents)
		r.Get("/alarms/history", ah.ListHistory)
		r.Get("/alarms/{oblastUID}", ah.GetByUID)

		th := &TokenHandler{store: tokenStore}
		r.Post("/tokens", th.Register)
		r.Delete("/tokens/{token}", th.Unregister)
	})

	return r
}

func healthHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Write([]byte(`{"status":"ok","service":"alarm-service"}`))
}

func zapMiddleware(log *zap.Logger) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			log.Info("request",
				zap.String("method", r.Method),
				zap.String("path", r.URL.Path),
				zap.String("remote", r.RemoteAddr),
			)
			next.ServeHTTP(w, r)
		})
	}
}
